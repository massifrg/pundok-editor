import { describe, expect, it } from 'vitest';
import { documentFormatForFilename } from '../../common/src/documentFormat';

describe('documentFormatForFilename', () => {
  it('uses the working format when its extension matches the filename', () => {
    const configuration = {
      name: 'custom',
      workingFormat: 'markdown',
    };

    expect(documentFormatForFilename('template.md', configuration)).toEqual(
      expect.objectContaining({ name: 'markdown', ftype: 'format' }),
    );
  });

  it('guesses a format from the filename when the working format does not match', () => {
    const configuration = {
      name: 'custom',
      workingFormat: 'markdown',
    };

    expect(documentFormatForFilename('template.html', configuration)).toEqual(
      expect.objectContaining({
        ftype: 'format',
        extensions: expect.arrayContaining(['html']),
      }),
    );
  });

  it('returns no format for an unknown extension', () => {
    expect(documentFormatForFilename('template.unknown')).toBeUndefined();
  });
});
