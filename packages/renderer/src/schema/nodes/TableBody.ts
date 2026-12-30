import { mergeAttributes, Node } from '@tiptap/core';
import { NODE_NAME_TABLE_BODY, TABLE_ROLE_BODY } from '../../common';

export interface TableBodyOptions {
  HTMLAttributes: Record<string, any>;
}

export const TableBody = Node.create<TableBodyOptions>({
  name: NODE_NAME_TABLE_BODY,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  content: 'tableRow+',

  tableRole: TABLE_ROLE_BODY,

  addAttributes() {
    return {
      headerRows: {
        default: 0,
        parseHTML: (element) =>
          Number(element.getAttribute('data-header-rows') || 0),
        renderHTML: (attrs) => ({
          'data-header-rows': attrs.headerRows,
        }),
      },
      rowHeadColumns: {
        default: 0,
        parseHTML: (element) =>
          Number(element.getAttribute('data-row-head-columns') || 0),
        renderHTML: (attrs) => ({
          'data-row-head-columns': attrs.rowHeadColumns,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'tbody' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'tbody',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      0,
    ];
  },
});
