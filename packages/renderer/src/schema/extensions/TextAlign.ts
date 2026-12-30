// adapted from https://github.com/ueberdosis/tiptap/blob/develop/packages/extension-text-align/src/text-align.ts
import { Extension } from '@tiptap/core'
import { setCellAlignment } from '@massifrg/prosemirror-tables-sections/pandoc'
import type { PandocAlignment } from '@massifrg/prosemirror-tables-sections/pandoc'

export interface TextAlignOptions {
  /**
   * The types where the text align attribute can be applied.
   * @default []
   * @example ['heading', 'paragraph']
   */
  types: string[],

  /**
   * The alignments which are allowed.
   * @default ['left', 'center', 'right', 'justify']
   * @example ['left', 'right']
   */
  alignments: string[],

  /**
   * The default alignment.
   * @default 'left'
   * @example 'center'
   */
  defaultAlignment: string | null,
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textAlign: {
      /**
       * Set the text align attribute
       * @param alignment The alignment
       * @example editor.commands.setTextAlign('left')
       */
      setTextAlign: (alignment: string) => ReturnType,
      /**
       * Unset the text align attribute
       * @example editor.commands.unsetTextAlign()
       */
      unsetTextAlign: () => ReturnType,
    }
  }
}

/**
 * This extension allows you to align text.
 * @see https://www.tiptap.dev/api/extensions/text-align
 */
export const TextAlign = Extension.create<TextAlignOptions>({
  name: 'textAlign',

  addOptions() {
    return {
      types: [],
      alignments: ['left', 'center', 'right', 'justify'],
      defaultAlignment: null,
    }
  },

  addCommands() {
    return {
      setTextAlign: (alignment: string) => ({ state, dispatch }) => {
        if (!this.options.alignments.includes(alignment)) {
          return false
        }

        const alignmentMap: Record<string, PandocAlignment> = {
          left: 'AlignLeft',
          center: 'AlignCenter',
          right: 'AlignRight',
        };
        const pandocAlignment = alignment.startsWith('default')
          ? 'AlignDefault'
          : alignmentMap[alignment];

        return pandocAlignment
          ? setCellAlignment(pandocAlignment)(state, dispatch)
          : false
      },

      unsetTextAlign: () => ({ state, dispatch }) => {
        return setCellAlignment('AlignDefault')(state, dispatch)
      },
    }
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-l': () => this.editor.commands.setTextAlign('left'),
      'Mod-Shift-e': () => this.editor.commands.setTextAlign('center'),
      'Mod-Shift-r': () => this.editor.commands.setTextAlign('right'),
      'Mod-Shift-t': () => this.editor.commands.setTextAlign('default'),
      // 'Mod-Shift-j': () => this.editor.commands.setTextAlign('justify'),
    }
  },
})
