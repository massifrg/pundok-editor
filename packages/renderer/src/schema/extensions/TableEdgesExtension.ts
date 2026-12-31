import { Extension } from '@tiptap/core';
import { TableMap } from '@massifrg/prosemirror-tables-sections';
import type { Node as PmNode } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import type { Transaction } from '@tiptap/pm/state';

const RECOMPUTE_TABLE_EDGES = 'recompute-table-edges';

interface EdgeAttributes {
  leftEdge?: boolean,
  rightEdge?: boolean
}

const TABLE_EDGES_CLASSES_TO_ATTR: Record<string, EdgeAttributes> = {
  'edge-left': { leftEdge: true },
  'edge-right': { rightEdge: true },
}

export interface TableEdgesOptions {
  types: string[]
}

function classListToEdgeAttributes(cl: DOMTokenList): EdgeAttributes {
  let edgeAttrs: EdgeAttributes = {}
  cl.forEach((v, k) => {
    const a = TABLE_EDGES_CLASSES_TO_ATTR[k]
    if (a) edgeAttrs = { ...edgeAttrs, ...a }
  })
  return edgeAttrs
}

export function updateTableEdgeAttributes(
  doc: PmNode,
  tr: Transaction,
  cellTypes: ReadonlySet<string>,
): void {
  doc.descendants((table, tablePos) => {
    if (table.type.spec.tableRole !== 'table') return true;

    const map = TableMap.get(table);
    if (map.problems?.some(({ type }) => type !== 'colwidth mismatch'))
      return true;

    for (const cellPos of new Set(map.map)) {
      if (cellPos === 0) continue;
      const cell = table.nodeAt(cellPos);
      if (
        !cell ||
        !cellTypes.has(cell.type.name) ||
        !('leftEdge' in cell.attrs) ||
        !('rightEdge' in cell.attrs)
      ) {
        continue;
      }

      const rect = map.findCell(cellPos);
      const leftEdge = rect.left === 0;
      const rightEdge = rect.right === map.width;
      const absolutePos = tablePos + 1 + cellPos;

      if (cell.attrs.leftEdge !== leftEdge)
        tr.setNodeAttribute(absolutePos, 'leftEdge', leftEdge);
      if (cell.attrs.rightEdge !== rightEdge)
        tr.setNodeAttribute(absolutePos, 'rightEdge', rightEdge);
    }

    return true;
  });
}

export const TableEdgesExtension = Extension.create<TableEdgesOptions>({
  name: 'tableEdges',

  addOptions() {
    return {
      types: ['tableCell', 'tableHeader'],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          leftEdge: {
            default: false,
            parseHTML: e => !!classListToEdgeAttributes(e.classList).leftEdge,
            renderHTML: (a) => a.leftEdge ? { class: 'edge-left' } : {}
          },
          rightEdge: {
            default: false,
            parseHTML: e => !!classListToEdgeAttributes(e.classList).rightEdge,
            renderHTML: (a) => a.rightEdge ? { class: 'edge-right' } : {}
          },
        },
      },
    ];
  },

  addProseMirrorPlugins() {
    const cellTypes = new Set(this.options.types);
    return [
      new Plugin({
        appendTransaction: (transactions, _oldState, newState) => {
          if (
            !transactions.some(
              (tr) =>
                tr.docChanged || tr.getMeta(RECOMPUTE_TABLE_EDGES),
            )
          ) {
            return null;
          }

          const tr = newState.tr;
          updateTableEdgeAttributes(newState.doc, tr, cellTypes);
          return tr.docChanged ? tr : null;
        },
      }),
    ];
  },

  onCreate() {
    this.editor.view.dispatch(
      this.editor.state.tr.setMeta(RECOMPUTE_TABLE_EDGES, true),
    );
  },
});
