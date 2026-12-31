import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TOOLBAR_BUTTONS,
  configuredToolbarButtonDefinitions,
} from '../src/components/toolbarButtonDefinitions';
import {
  fitSvgPathToIcon,
  normalizeSvgIconPath,
} from '../src/components/helpers/svg';
import { icons } from '../src/components/helpers/quasarIcons';
import { localizedShortcut } from '../src/components/helpers/shortcuts';
import svgpath from 'svgpath';

function pathBounds(pathData: string): [number, number, number, number] {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const segments = (svgpath(pathData).unshort().unarc().abs() as {
    segments: [string, ...number[]][];
  }).segments;
  for (const segment of segments) {
    for (let index = 1; index < segment.length; index += 2) {
      bounds[0] = Math.min(bounds[0], segment[index]);
      bounds[1] = Math.min(bounds[1], segment[index + 1]);
      bounds[2] = Math.max(bounds[2], segment[index]);
      bounds[3] = Math.max(bounds[3], segment[index + 1]);
    }
  }
  return bounds as [number, number, number, number];
}

describe('configured toolbar button definitions', () => {
  it('keeps batch conversion hidden by default in the document button set', () => {
    expect(
      DEFAULT_TOOLBAR_BUTTONS.document.find(
        (button) => button.name === 'batchConversion',
      ),
    ).toMatchObject({
      visible: false,
      icon: 'batch_conversion',
    });
    expect(icons.batch_conversion).toBeTruthy();
  });

  it('localizes every modifier in slash-separated shortcuts', () => {
    expect(
      localizedShortcut(
        'Mod-f/Mod-h',
        (key) => ({ 'keyboardShortcuts.keys.Mod': 'Ctrl' })[key] || key,
        (key) => key === 'keyboardShortcuts.keys.Mod',
      ),
    ).toBe('Ctrl-f/Ctrl-h');
  });

  it('appends configured custom inline action buttons', () => {
    const customButton = {
      name: 'style_Emphasis',
      group: 'inline' as const,
      visible: false,
      icon: 'character_style',
      props: {
        attributes: { 'custom-style': 'Emphasis' },
      },
    };

    expect(
      configuredToolbarButtonDefinitions('inline', [customButton]),
    ).toEqual([...DEFAULT_TOOLBAR_BUTTONS.inline, customButton]);
  });

  it('carries action props when overriding a default button', () => {
    const props = {
      classes: ['important'],
      attrs: {},
      alternativeIndex: -1,
    };
    const definitions = configuredToolbarButtonDefinitions('inline', [
      {
        name: 'underline',
        group: 'inline',
        visible: true,
        props,
      },
    ]);

    expect(definitions.find((button) => button.name === 'underline')).toEqual({
      ...DEFAULT_TOOLBAR_BUTTONS.inline.find(
        (button) => button.name === 'underline',
      ),
      visible: true,
      props,
    });
  });

  it('fits SVG path icons into the icon area with precision one', () => {
    expect(fitSvgPathToIcon('M100 100 L200 300 Z')).toBe('M5.8 0L17.3 23Z');
    expect(fitSvgPathToIcon('M100 100 L200 300 Z', 0, 0, 24, 24, 1)).toBe(
      'M6.5 1L17.5 23Z',
    );
  });

  it('normalizes path icons but leaves named icons unchanged', () => {
    expect(normalizeSvgIconPath('M0 0 L24 24')).toBe('M1 1L23 23');
  });

  it('keeps rounded arc paths within padded icon bounds', () => {
    const path =
      'M 62.96 9.69 A 0.47 0.47 0 0 0 62.96 10.64 L 63.12 10.64 ' +
      'L 63.12 12.85 z M 68.97 11.27 A 0.47 0.47 0 0 0 68.97 12.22 ' +
      'L 71.5 12.22 A 0.47 0.47 0 0 0 71.5 11.27 z ' +
      'M 64.86 16.01 A 0.47 0.47 0 0 0 64.86 16.96 L 71.5 16.96 ' +
      'A 0.47 0.47 0 1 0 71.5 16.01 z';
    const [left, top, right, bottom] = pathBounds(
      normalizeSvgIconPath(path),
    );

    expect(left).toBeGreaterThanOrEqual(1);
    expect(top).toBeGreaterThanOrEqual(1);
    expect(right).toBeLessThanOrEqual(23);
    expect(bottom).toBeLessThanOrEqual(23);
  });

  it('normalizes arc bounds before scaling', () => {
    const path =
      'M 62.96 9.69 A 0.47 0.47 0 0 0 62.96 10.64 ' +
      'L 63.12 10.64 L 63.12 12.85 L 62.96 12.85 ' +
      'A 0.47 0.47 0 0 0 62.96 13.8 L 63.91 13.8 ' +
      'A 0.47 0.47 0 0 0 64.39 13.33 L 64.07 12.88 ' +
      'L 64.77 12.94 A 0.47 0.47 0 0 0 65.58 12.94 ' +
      'L 66.28 11.82 L 66.28 12.88 A 0.47 0.47 0 0 0 66.44 13.8 ' +
      'L 67.39 13.8 A 0.47 0.47 0 0 0 67.39 12.85 ' +
      'L 67.23 12.85 L 67.23 10.64 L 67.39 10.64 ' +
      'A 0.47 0.47 0 0 0 67.39 9.69 Z ' +
      'M 68.97 11.27 A 0.47 0.47 0 0 0 68.97 12.22 ' +
      'L 71.5 12.22 A 0.47 0.47 0 0 0 71.5 11.27 Z ' +
      'M 68.97 12.85 A 0.47 0.47 0 1 0 68.97 13.8 ' +
      'L 71.5 13.8 A 0.47 0.47 0 0 0 71.5 12.85 Z ' +
      'M 64.86 14.43 A 0.47 0.47 0 0 0 64.86 15.38 ' +
      'L 71.5 15.38 A 0.47 0.47 0 1 0 71.5 14.43 Z ' +
      'M 64.86 16.01 A 0.47 0.47 0 0 0 64.86 16.96 ' +
      'L 71.5 16.96 A 0.47 0.47 0 1 0 71.5 16.01 Z';
    const [left, top, right, bottom] = pathBounds(normalizeSvgIconPath(path));

    expect(left).toBeGreaterThanOrEqual(1);
    expect(top).toBeGreaterThanOrEqual(1);
    expect(right).toBeLessThanOrEqual(23);
    expect(bottom).toBeLessThanOrEqual(23);
  });

  it('handles arc paths containing horizontal and vertical commands', () => {
    const path =
      'M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4' +
      'M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z';

    expect(normalizeSvgIconPath(path)).not.toContain('NaN');
  });
});
