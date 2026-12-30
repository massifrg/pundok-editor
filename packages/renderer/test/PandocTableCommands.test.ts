import { EditorState } from '@tiptap/pm/state';
import { CellSelection } from '@massifrg/prosemirror-tables-sections';
import {
  setCellAlignment,
  setColumnAlignment,
} from '@massifrg/prosemirror-tables-sections/pandoc';
import { describe, expect, it } from 'vitest';
import { schema } from '../src/schema/helpers/PandocSchema';

function stateWithSelectedRow() {
  const cell = (text: string) =>
    schema.nodes.tableCell.create(
      null,
      schema.nodes.plain.create(null, schema.text(text)),
    );
  const row = schema.nodes.tableRow.create(null, [cell('A'), cell('B')]);
  const body = schema.nodes.tableBody.create(null, row);
  const table = schema.nodes.pandocTable.create(
    {
      colspecs: [
        { alignment: 'AlignDefault', colwidth: 0 },
        { alignment: 'AlignDefault', colwidth: 0 },
      ],
    },
    body,
  );
  const doc = schema.nodes.doc.create(null, table);
  const cellPositions: number[] = [];
  let tablePosition = -1;

  doc.descendants((node, pos) => {
    if (node.type.name === 'pandocTable') tablePosition = pos;
    if (node.type.name === 'tableCell') cellPositions.push(pos);
  });

  const selection = CellSelection.create(
    doc,
    cellPositions[0],
    cellPositions[1],
  );
  return {
    state: EditorState.create({ schema, doc, selection }),
    cellPositions,
    tablePosition,
  };
}

describe('native Pandoc table commands', () => {
  it('applies cell alignment across a root-package cell selection', () => {
    const { state, cellPositions } = stateWithSelectedRow();
    let updatedState = state;

    expect(
      setCellAlignment('AlignCenter')(state, (tr) => {
        updatedState = state.apply(tr);
      }),
    ).toBe(true);

    expect(
      cellPositions.map((pos) => updatedState.doc.nodeAt(pos)?.attrs.alignment),
    ).toEqual(['AlignCenter', 'AlignCenter']);
  });

  it('applies column alignment across a root-package cell selection', () => {
    const { state, tablePosition } = stateWithSelectedRow();
    let updatedState = state;

    expect(
      setColumnAlignment('AlignRight')(state, (tr) => {
        updatedState = state.apply(tr);
      }),
    ).toBe(true);

    expect(
      updatedState.doc
        .nodeAt(tablePosition)
        ?.attrs.colspecs.map(
          (colspec: { alignment: string }) => colspec.alignment,
        ),
    ).toEqual(['AlignRight', 'AlignRight']);
  });
});
