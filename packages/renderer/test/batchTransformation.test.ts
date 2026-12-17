import { describe, expect, it } from 'vitest';
import { transformDocumentJson } from '../src/components/editor/transformationResult';

const original = JSON.stringify({ blocks: ['original'] });
const transformed = JSON.stringify({ blocks: ['transformed'] });

describe('document transformation result handling', () => {
  it('replaces the input document by default', () => {
    expect(transformDocumentJson(original, transformed, 'replace')).toBe(
      transformed,
    );
  });

  it('appends transformed blocks when requested', () => {
    expect(
      JSON.parse(transformDocumentJson(original, transformed, 'append')),
    ).toEqual({ blocks: ['original', 'transformed'] });
  });

  it('prepends transformed blocks when requested', () => {
    expect(
      JSON.parse(transformDocumentJson(original, transformed, 'prepend')),
    ).toEqual({ blocks: ['transformed', 'original'] });
  });

  it('reports transformation results without document blocks', () => {
    expect(() =>
      transformDocumentJson(
        original,
        JSON.stringify({}),
        'append',
        'invalid result',
      ),
    ).toThrow('invalid result');
  });
});
