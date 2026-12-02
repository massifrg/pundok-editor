import { Blockquote as TiptapBlockquote } from '@tiptap/extension-blockquote';
import type { BlockquoteOptions as TiptapBlockquoteOptions } from '@tiptap/extension-blockquote';
import { SK } from '../../common';

export type BlockquoteOptions = TiptapBlockquoteOptions;

export const Blockquote = TiptapBlockquote.extend<BlockquoteOptions>({
  addKeyboardShortcuts() {
    return {
      [SK.TOGGLE_BLOCKQUOTE]: () => this.editor.commands.toggleBlockquote(),
    };
  },
});
