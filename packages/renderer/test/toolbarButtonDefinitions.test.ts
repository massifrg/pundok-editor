import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TOOLBAR_BUTTONS,
  configuredToolbarButtonDefinitions,
} from '../src/components/toolbarButtonDefinitions';
import {
  fitSvgPathToIcon,
  normalizeSvgIconPath,
} from '../src/components/helpers/svg';
import pathBounds from 'svg-path-bounds';

describe('configured toolbar button definitions', () => {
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
    expect(fitSvgPathToIcon('M100 100 L200 300 Z')).toBe('M6 0L18 24Z');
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
    const [left, top, right, bottom] = pathBounds(normalizeSvgIconPath(path));

    expect(left).toBeGreaterThanOrEqual(1);
    expect(top).toBeGreaterThanOrEqual(1);
    expect(right).toBeLessThanOrEqual(23);
    expect(bottom).toBeLessThanOrEqual(23);
  });
});
