// copied and modified from tiptap sources

import { mergeAttributes, Node } from '@tiptap/core'
import { NODE_NAME_TABLE_CELL, TABLE_ROLE_CELL } from '../../common'

export interface TableCellOptions {
  HTMLAttributes: Record<string, any>
}

export const TableCell = Node.create<TableCellOptions>({
  name: NODE_NAME_TABLE_CELL,

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  content: 'block+',

  addAttributes() {
    return {
      alignment: {
        default: 'AlignDefault',
        parseHTML: (element) =>
          element.getAttribute('data-alignment') || 'AlignDefault',
        renderHTML: ({ alignment }) =>
          alignment === 'AlignDefault' ? {} : { 'data-alignment': alignment },
      },
      colspan: {
        default: 1,
      },
      rowspan: {
        default: 1,
      },
    }
  },

  tableRole: TABLE_ROLE_CELL,

  isolating: true,

  parseHTML() {
    return [{ tag: 'td' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['td', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0]
  },
})
