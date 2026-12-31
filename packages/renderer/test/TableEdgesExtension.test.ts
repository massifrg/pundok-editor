import { Schema } from '@tiptap/pm/model';
import { EditorState } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';
import { updateTableEdgeAttributes } from '../src/schema/extensions/TableEdgesExtension';

const schema = new Schema({
  nodes: {
    doc: { content: 'table' },
    text: { group: 'inline' },
    table: { content: 'tableBody+', tableRole: 'table' },
    tableBody: { content: 'tableRow+', tableRole: 'body' },
    tableRow: { content: '(tableCell | tableHeader)*', tableRole: 'row' },
    tableCell: {
      attrs: {
        colspan: { default: 1 },
        rowspan: { default: 1 },
        leftEdge: { default: false },
        rightEdge: { default: false },
      },
      content: 'text*',
      tableRole: 'cell',
    },
    tableHeader: {
      attrs: {
        colspan: { default: 1 },
        rowspan: { default: 1 },
        leftEdge: { default: false },
        rightEdge: { default: false },
      },
      content: 'text*',
      tableRole: 'header_cell',
    },
  },
});

describe('table edge attributes', () => {
  it('does not mark a rowspanned-over first cell as a left edge', () => {
    const cell = (text: string, rowspan = 1) =>
      schema.nodes.tableCell.create({ rowspan }, schema.text(text));
    const row = (...cells: ReturnType<typeof cell>[]) =>
      schema.nodes.tableRow.create(null, cells);
    const table = schema.nodes.table.create(
      null,
      schema.nodes.tableBody.create(null, [
        row(cell('A', 2), cell('B'), cell('C')),
        row(cell('D'), cell('E')),
        row(cell('F'), cell('G'), cell('H')),
      ]),
    );
    const doc = schema.nodes.doc.create(null, table);
    const tr = EditorState.create({ schema, doc }).tr;

    updateTableEdgeAttributes(doc, tr, new Set(['tableCell', 'tableHeader']));

    const edges: Record<string, [boolean, boolean]> = {};
    tr.doc.descendants((node) => {
      if (node.type.name === 'tableCell')
        edges[node.textContent] = [node.attrs.leftEdge, node.attrs.rightEdge];
    });

    expect(edges).toEqual({
      A: [true, false],
      B: [false, false],
      C: [false, true],
      D: [false, false],
      E: [false, true],
      F: [true, false],
      G: [false, false],
      H: [false, true],
    });
  });
});
