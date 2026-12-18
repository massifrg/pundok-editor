import { isBoolean, isString } from 'lodash';
import type { NamedAndDescribed } from './types';

export type PandocFeatureName =
  'input-formats' | 'output-formats' | 'extensions';

export interface PandocFeatureOptions {
  format?: string;
}

export type ParameterTree =
  string | number | boolean | null | ParameterTreeArray | ParameterTreeObject;

export interface ParameterTreeArray extends Array<ParameterTree> {
  [index: number]: ParameterTree;
}

export interface ParameterTreeObject {
  [key: string]: ParameterTree;
}

export type ParameterType = ParameterTree;

export type PandocParameterType = 'boolean' | 'string' | 'json';

export type PandocParameterAsk = 'always' | 'once';

export type PandocParameter =
  | (NamedAndDescribed & {
      type: PandocParameterType;
      ask?: PandocParameterAsk;
      value?: undefined;
    })
  | (NamedAndDescribed & {
      type?: PandocParameterType;
      ask?: PandocParameterAsk;
      value: ParameterType;
    });

/** Parameters to be passed to filters and custom writers */
export interface PandocParameters {
  metadata?: PandocParameter[];
  variables?: PandocParameter[];
}

/** A pandoc filter with its specific parameters */
export interface PandocFilter extends NamedAndDescribed, PandocParameters {}

/** A pandoc custom writer with its specific parameters */
export interface PandocCustomWriter
  extends NamedAndDescribed, PandocParameters {}

export function isParameterType(value: unknown): value is ParameterType {
  return (
    value === null ||
    isString(value) ||
    (typeof value === 'number' && Number.isFinite(value)) ||
    typeof value === 'boolean' ||
    (Array.isArray(value) && value.every(isParameterType)) ||
    isParameterObject(value)
  );
}

export function isParameterObject(
  value: unknown,
): value is Record<string, ParameterTree> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every(isParameterType)
  );
}

export function pandocParameterType(
  parameter: Pick<PandocParameter, 'type' | 'value'>,
): PandocParameterType {
  return (
    parameter.type ??
    (typeof parameter.value === 'boolean'
      ? 'boolean'
      : typeof parameter.value === 'string'
        ? 'string'
        : 'json')
  );
}

/**
 * Convert a parameter list or the legacy parameter map to the current format.
 */
export function migratePandocParameterList(
  parameters: unknown,
): PandocParameter[] | undefined {
  if (parameters === undefined) return undefined;
  if (Array.isArray(parameters)) {
    return parameters.map((parameter) => {
      if (
        !parameter ||
        typeof parameter !== 'object' ||
        typeof (parameter as { name?: unknown }).name !== 'string'
      )
        throw new Error('Pandoc parameters must have a name');
      const { name, description, type, ask, value } = parameter as {
        name: string;
        description?: unknown;
        type?: unknown;
        ask?: unknown;
        value?: unknown;
      };
      if (description !== undefined && !isString(description))
        throw new Error(
          `Pandoc parameter "${name}" has an invalid description`,
        );
      if (
        type !== undefined &&
        !['boolean', 'string', 'json'].includes(String(type))
      )
        throw new Error(`Pandoc parameter "${name}" has an invalid type`);
      if (ask !== undefined && !['always', 'once'].includes(String(ask)))
        throw new Error(`Pandoc parameter "${name}" has an invalid ask value`);
      if (
        type !== undefined &&
        value !== undefined &&
        ((type === 'boolean' && typeof value !== 'boolean') ||
          (type === 'string' && !isString(value)) ||
          (type === 'json' && !isParameterType(value)))
      )
        throw new Error(
          `Pandoc parameter "${name}" has a value incompatible with its type`,
        );
      if (value !== undefined && !isParameterType(value))
        throw new Error(`Pandoc parameter "${name}" has an invalid value`);
      const normalizedType =
        type === undefined ? undefined : (type as PandocParameterType);
      if (value === undefined) {
        return {
          name,
          ...(description !== undefined && { description }),
          ...(ask !== undefined && { ask }),
          type: normalizedType ?? 'string',
        } as PandocParameter;
      }
      return {
        name,
        ...(description !== undefined && { description }),
        ...(ask !== undefined && { ask }),
        ...(normalizedType !== undefined && { type: normalizedType }),
        value,
      } as PandocParameter;
    });
  }
  if (typeof parameters !== 'object' || parameters === null)
    throw new Error('Pandoc parameters must be an array or object');
  return Object.entries(parameters).map(([name, value]) => {
    if (!isParameterType(value))
      throw new Error(`Pandoc parameter "${name}" has an invalid value`);
    return { name, value };
  });
}

export function migratePandocParameters(
  parameters: Partial<Record<'metadata' | 'variables', unknown>>,
): PandocParameters {
  const metadata = migratePandocParameterList(parameters.metadata);
  const variables = migratePandocParameterList(parameters.variables);
  return {
    ...(metadata !== undefined && { metadata }),
    ...(variables !== undefined && { variables }),
  };
}

export function mergePandocParameters(
  base: PandocParameter[] | undefined,
  override: PandocParameter[] | undefined,
): PandocParameter[] | undefined {
  if (!base && !override) return undefined;
  const merged = [...(base || [])];
  for (const parameter of override || []) {
    const index = merged.findIndex(({ name }) => name === parameter.name);
    if (index >= 0) merged[index] = parameter;
    else merged.push(parameter);
  }
  return merged;
}

function filterOrWriterName(
  fow: string | PandocFilter | PandocCustomWriter,
): string {
  return isString(fow) ? fow : fow.name;
}

export const pandocFilterName: (filter: string | PandocFilter) => string =
  filterOrWriterName;
export const pandocCustomWriterName: (
  writer: string | PandocCustomWriter,
) => string = filterOrWriterName;

function paramsToOptions(
  option: 'M' | 'V',
  params?: PandocParameter[],
  encodeStringValues = true,
) {
  let opts: string[] = [];
  for (const parameter of params || []) {
    const { name, value } = parameter;
    if (value === undefined || (isBoolean(value) && !value)) continue;
    opts.push(`-${option}`);
    if (pandocParameterType(parameter) === 'boolean') opts.push(name);
    else {
      const serializedValue =
        !encodeStringValues &&
        typeof value === 'string' &&
        pandocParameterType(parameter) === 'string'
          ? value
          : JSON.stringify(value);
      opts.push(`${name}=${serializedValue}`);
    }
  }
  return opts;
}

/**
 * String values are JSON-encoded by default for shell-based callers; direct
 * argv callers can pass them through unchanged.
 */
export const pandocParametersToCliOptions: (
  params: PandocParameters,
  encodeStringValues?: boolean,
) => string[] = (params, encodeStringValues = true) =>
  ([] as string[])
    .concat(paramsToOptions('M', params?.metadata, encodeStringValues))
    .concat(paramsToOptions('V', params?.variables, encodeStringValues));

/**
 * Compute the pandoc command line options for a filter.
 * @param filter The pandoc filter.
 * @param filterPath Optional complete filter path (path + filename).
 * @returns
 */
export function pandocFilterToCliOptions(
  filter: string | PandocFilter,
  filterPath?: string,
  quotePath = true,
  encodeStringValues = true,
): string[] {
  const opts: string[] = isString(filter)
    ? []
    : pandocParametersToCliOptions(
        migratePandocParameters(filter),
        encodeStringValues,
      );
  const filepath = filterPath || pandocFilterName(filter);
  const cliPath = quotePath ? JSON.stringify(filepath) : filepath;
  opts.push(
    `${filepath.endsWith('.lua') ? '--lua-filter' : '--filter'}=${cliPath}`,
  );
  return opts;
}

/**
 * Compute the pandoc command line options for a custom writer.
 * @param writer The pandoc custom writer.
 * @param writerPath Optional complete writer path (path + filename).
 * @returns
 */
export function pandocCustomWriterToCliOptions(
  writer: string | PandocCustomWriter,
  writerPath?: string,
): string[] {
  const opts: string[] = isString(writer)
    ? []
    : pandocParametersToCliOptions(migratePandocParameters(writer));
  opts.push('-t');
  opts.push(JSON.stringify(writerPath || pandocCustomWriterName(writer)));
  return opts;
}
