import { extname, isAbsolute, parse } from 'node:path';
import {
  isCustomInputFormat,
  isCustomOutputFormat,
  type CxDocument,
  type PandocFilterTransform,
} from '../../../common/src';
import {
  pandocFilterName,
  pandocFilterToCliOptions,
  pandocParametersToCliOptions,
  pandocOptionsToCliOptions,
  migratePandocParameters,
} from '../../../common/src';
import {
  findResourceFile,
  isReadableFile,
  pandocResourcePath,
  pandocResourceTypes,
  type BackendDirectories,
} from '../resourceManager';
import { runPandocProgram } from '../runExternal';
import { transformationProcessKey } from '../renderingProcess';
import { progressFeedback, type FeedbackSink } from '../feedback';
import { isEmpty } from 'lodash';
import { expandCommandArgs } from '../expandCommandArgs';

export async function transformJsonHandler(
  directories: BackendDirectories,
  jsonDocument: string,
  jsonTransform: string,
  feedback?: FeedbackSink,
): Promise<string> {
  let document: Partial<CxDocument>;
  let transform: PandocFilterTransform;
  try {
    document = JSON.parse(jsonDocument) as Partial<CxDocument>;
    transform = JSON.parse(jsonTransform) as PandocFilterTransform;
  } catch (error) {
    throw new Error(`Transform input must be valid JSON: ${error}`);
  }
  return transformWithPandoc(
    directories,
    document,
    transform,
    transformationProcessKey(document.editorKey),
    feedback,
  );
}

export async function transformWithPandoc(
  directories: BackendDirectories,
  document: Partial<CxDocument>,
  transform: PandocFilterTransform,
  processKey = transformationProcessKey(document.editorKey),
  feedback?: FeedbackSink,
): Promise<string> {
  const { configurationName, project, content } = document;
  const { sources } = transform;
  const filters = (transform.filters || []).map((filter) =>
    typeof filter === 'string'
      ? filter
      : {
          ...filter,
          ...migratePandocParameters(filter),
        },
  );
  if (!content && isEmpty(sources))
    throw new Error('transformWithPandoc: no content or sources provided');

  const fromFormat = transform.fromFormat || 'json';
  const toFormat = transform.toFormat || 'json';
  console.log(JSON.stringify(transform, undefined, 2));
  const sourceArgs = expandCommandArgs(transform.sources || ['-'], {
    path: document.path,
    project,
  });
  const otherArgs = expandCommandArgs(
    pandocOptionsToCliOptions(transform.pandocOptions || []),
    {
      path: sources && sources.length > 0 ? sourceArgs[0] : undefined,
      project,
    },
  );
  const args = ['-f', fromFormat, '-t', toFormat, ...otherArgs];
  console.log(args);
  if (!filters.length && fromFormat === toFormat && !sources?.length)
    throw new Error(
      'You must provide Pandoc filters to transform a document without changing its format',
    );

  const context = { configurationName, project };
  const documentPath = sourceArgs[0] === '-' ? undefined : sourceArgs[0];
  const resourceBasePaths = documentPath ? [parse(documentPath).dir] : [];
  if (isCustomInputFormat(fromFormat)) {
    const reader = findResourceFile(directories, fromFormat, {
      ...context,
      kind: 'reader',
      baseResourcePaths: resourceBasePaths,
    });
    if (reader) args[1] = reader;
  }
  if (isCustomOutputFormat(toFormat)) {
    const writer = findResourceFile(directories, toFormat, {
      ...context,
      kind: 'writer',
      baseResourcePaths: resourceBasePaths,
    });
    if (writer) args[3] = writer;
  }
  const cwd =
    project?.path || (documentPath && parse(documentPath).dir) || process.cwd();
  args.push(
    `--resource-path=${pandocResourcePath(
      directories,
      cwd,
      documentPath,
      project,
      configurationName,
      [],
      false,
      pandocResourceTypes(
        [...otherArgs, ...(filters.length ? ['-L'] : [])],
        fromFormat,
        toFormat,
      ),
    )}`,
  );
  if (project?.path) args.push(`--data-dir=${project.path}`);

  args.push(
    ...pandocParametersToCliOptions(migratePandocParameters(transform), false),
  );

  for (const filter of filters) {
    const filterName = pandocFilterName(filter);
    const extension = extname(filterName).toLowerCase();
    const filename = extension ? filterName : `${filterName}.lua`;
    const filterFile = findResourceFile(directories, filename, {
      ...context,
      kind: 'filter',
    });
    if (!filterFile)
      throw new Error(`Transformation filter "${filterName}" not found`);
    args.push(...pandocFilterToCliOptions(filter, filterFile, false, false));
  }

  for (const source of sourceArgs) {
    if (source === '-') {
      args.push(source);
      continue;
    }
    const sourceFile =
      (isAbsolute(source) && isReadableFile(source) && source) ||
      findResourceFile(directories, source, { ...context, kind: 'document' });
    if (!sourceFile)
      throw new Error(
        `Source "${source}" not found (it is needed for the transformation)`,
      );
    args.push(sourceFile);
  }
  console.log(args);

  const { result } = await runPandocProgram(
    args,
    { cwd },
    (source, chunk) => {
      if (feedback && source === 'err')
        progressFeedback(
          feedback,
          source,
          chunk.toString(),
          document.editorKey,
        );
    },
    content,
    { key: processKey },
  );
  const output = await result;
  if (output.exitCode !== 0)
    throw new Error(
      `Transformation with command "pandoc ${args.join(' ')}" exited with code ${output.exitCode}: ${output.error}`,
    );
  return output.output;
}
