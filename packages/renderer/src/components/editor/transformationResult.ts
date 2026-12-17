import type { WhatToDoWithResult } from '../../common';

type TransformationResultMode = Exclude<WhatToDoWithResult, 'insert'>;

export function transformDocumentJson(
  original: string,
  transformed: string,
  whatToDo: TransformationResultMode,
  invalidResultMessage = 'The transformation result is not a valid Pandoc document.',
): string {
  if (whatToDo === 'replace') return transformed;

  const originalDocument = JSON.parse(original) as Record<string, unknown>;
  const transformedDocument = JSON.parse(transformed) as Record<
    string,
    unknown
  >;
  const originalBlocks = originalDocument.blocks;
  const transformedBlocks = transformedDocument.blocks;
  if (!Array.isArray(originalBlocks) || !Array.isArray(transformedBlocks))
    throw new Error(invalidResultMessage);

  originalDocument.blocks =
    whatToDo === 'append'
      ? [...originalBlocks, ...transformedBlocks]
      : [...transformedBlocks, ...originalBlocks];
  return JSON.stringify(originalDocument);
}
