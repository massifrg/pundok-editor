import {
  callOrReturn,
  getExtensionField,
  mergeAttributes,
  Node,
  NodeWithPos,
  ParentConfig,
} from '@tiptap/core';
import { chainCommands } from '@tiptap/pm/commands';
import {
  Command,
  EditorState,
  NodeSelection,
  Selection,
} from '@tiptap/pm/state';
import {
  Fragment,
  Mark,
  Node as PmNode,
  ResolvedPos,
  Slice,
} from '@tiptap/pm/model';
import {
  createPandocTable,
  isCellSelection,
  isTable,
} from '../helpers/pandocTable';
import {
  addBodyAfter,
  addBodyBefore,
  addCaption,
  addColSpan,
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  addTableFoot,
  addTableHead,
  CellSelection,
  deleteCaption,
  deleteColumn,
  deleteRow,
  deleteSection,
  deleteTable,
  goToNextCell,
  isInTable,
  makeBody,
  makeFoot,
  makeHead,
  mergeCells,
  removeColSpan,
  setCellAttr,
  splitCell,
  tableEditing,
  TableMap,
  TableRole,
  toggleHeader,
  toggleHeaderCell,
} from '@massifrg/prosemirror-tables-sections';
import {
  fixPandocTable as fixPandocTableWithLibrary,
  fitPandocTableWidth,
  increaseTableBodyHeaderRows,
  increaseTableBodyRowHeadColumns,
  decreaseTableBodyHeaderRows,
  decreaseTableBodyRowHeadColumns,
  pandocColumnResizing,
  parsePandocColSpecs,
  setCellAlignment,
  setColumnAlignment,
  setRelativeColumnWidths,
} from '@massifrg/prosemirror-tables-sections/pandoc';
import type { PmColSpec } from '../helpers/colSpec';
import { fillPmColSpecs } from '../helpers/colSpec';
import { asTiptapCommand } from '../helpers';
import { innerNodeDepth } from '../helpers';
import { Alignment } from '../../pandoc';
import {
  NODE_NAME_BREAK,
  NODE_NAME_PANDOC_TABLE,
  NODE_NAME_PARAGRAPH,
  NODE_NAME_PLAIN,
  NODE_NAME_TABLE_BODY,
  NODE_NAME_TABLE_CELL,
  NODE_NAME_TABLE_HEADER,
  NODE_NAME_TABLE_ROW,
  TABLE_ROLE_CELL,
  TABLE_ROLE_HEADER_CELL,
  TABLE_ROLE_TABLE,
} from '../../common';

const isPandocTable = (node: PmNode) =>
  node?.type.name === NODE_NAME_PANDOC_TABLE;

type CellContent = { inline: boolean; content: Fragment };

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pandoctable: {
      insertPandocTable: (options?: {
        rows?: number;
        cols?: number;
        caption?: string;
        headRowsCount?: number;
        footRowsCount?: number;
        rowHeadColumns?: number;
        cellContent?: string | Fragment | PmNode | Array<PmNode>;
        cellContainer?: 'plain' | 'paragraph';
      }) => ReturnType;
      deletePandocTable: () => ReturnType;
      addTableCaption: () => ReturnType;
      deleteTableCaption: () => ReturnType;
      addTableHead: () => ReturnType;
      addTableFoot: () => ReturnType;
      makeTableHead: () => ReturnType;
      makeTableBody: () => ReturnType;
      makeTableFoot: () => ReturnType;
      addTableBodyBefore: () => ReturnType;
      addTableBodyAfter: () => ReturnType;
      addColumnBefore: () => ReturnType;
      addColumnAfter: () => ReturnType;
      deleteColumn: () => ReturnType;
      addRowBefore: () => ReturnType;
      addRowAfter: () => ReturnType;
      deleteRow: () => ReturnType;
      deleteSection: () => ReturnType;
      deleteTable: () => ReturnType;
      increaseColspan: () => ReturnType;
      decreaseColspan: () => ReturnType;
      increaseRowspan: () => ReturnType;
      decreaseRowspan: () => ReturnType;
      mergeCells: () => ReturnType;
      splitCell: () => ReturnType;
      toggleHeaderColumn: () => ReturnType;
      toggleHeaderRow: () => ReturnType;
      toggleHeaderCell: () => ReturnType;
      mergeOrSplit: () => ReturnType;
      setCellAttribute: (name: string, value: any) => ReturnType;
      goToNextCell: () => ReturnType;
      goToPreviousCell: () => ReturnType;
      fixPandocTable: () => ReturnType;
      setCellContentType: (type: 'plain' | 'paragraph') => ReturnType;
      setCellSelection: (position: {
        anchorCell: number;
        headCell?: number;
      }) => ReturnType;
      fixPandocTables: (all_tables?: boolean) => ReturnType;
      increaseTableBodyHeaderRows: () => ReturnType;
      decreaseTableBodyHeaderRows: () => ReturnType;
      increaseTableBodyHeaderColumns: () => ReturnType;
      decreaseTableBodyHeaderColumns: () => ReturnType;
      tableToFullWidth: () => ReturnType;
      equalizeColumnWidths: () => ReturnType;
      // secureColumnWidths: () => ReturnType;
      setColumnAlignment: (alignment: Alignment, column?: number) => ReturnType;
      setTableCellAlignment: (alignment: Alignment) => ReturnType;
      textToTable: (sep?: string | RegExp) => ReturnType;
      tableToText: (sep?: string) => ReturnType;
    };
  }

  interface NodeConfig<Options, Storage> {
    /**
     * Table Role
     */
    tableRole?:
    | string
    | ((this: {
      name: string;
      options: Options;
      storage: Storage;
      parent: ParentConfig<NodeConfig<Options>>['tableRole'];
    }) => string);
  }
}

export type PandocTableOptions = {
  HTMLAttributes: Record<string, any>;
  defaultColumnsCount: number;
  defaultBodyRowsCount: number;
  defaultCaption?: string;
  defaultHeadRowsCount?: number;
  defaultFootRowsCount?: number;
  defaultBodyHeadRowColumnsCount?: number;
  defaultCellContainer?: 'plain' | 'paragraph';

  resizable: boolean;
  handleWidth: number;
  cellMinWidth: number;
  lastColumnResizable: boolean;
  allowTableNodeSelection: boolean;
};

function insertPandocTableCommand(
  options: PandocTableOptions,
  params: {
    rows?: number;
    cols?: number;
    caption?: string;
    headRowsCount?: number;
    footRowsCount?: number;
    rowHeadColumns?: number;
    cellContainer?: 'plain' | 'paragraph';
  } = {},
): Command {
  const {
    rows = options.defaultBodyRowsCount,
    cols = options.defaultColumnsCount,
    caption = options.defaultCaption,
    headRowsCount = options.defaultHeadRowsCount,
    footRowsCount = options.defaultFootRowsCount,
    rowHeadColumns = options.defaultBodyHeadRowColumnsCount,
    cellContainer = options.defaultCellContainer,
  } = params;
  return (state, dispatch) => {
    if (dispatch) {
      const node = createPandocTable(state.schema, rows, cols, {
        caption,
        headRowsCount,
        footRowsCount,
        rowHeadColumns,
        enumerateCells: true,
        cellContainer,
      });
      if (!node) return false;
      dispatch(state.tr.replaceSelectionWith(node).scrollIntoView());
    }
    return true;
  };
}

function deletePandocTableCommand(): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    const { from, to } = state.selection;
    let innerTablePos: number = -1;
    tr.doc.nodesBetween(from, to, (node, pos) => {
      if (node.type.name === NODE_NAME_PANDOC_TABLE) innerTablePos = pos;
      return true;
    });
    if (innerTablePos < 0) return false;
    const tableSelection = NodeSelection.create(tr.doc, innerTablePos);
    if (!tableSelection) return false;
    if (dispatch) dispatch(tr.setSelection(tableSelection).deleteSelection());
    return true;
  };
}

function addTableCaptionCommand(): Command {
  return (state, dispatch, view) => {
    return addCaption(state, dispatch);
  };
}

function deleteTableCaptionCommand(): Command {
  return (state, dispatch, view) => {
    return deleteCaption(state, dispatch);
  };
}

function addTableHeadCommand(): Command {
  return (state, dispatch, view) => {
    return addTableHead(state, dispatch);
  };
}

function addTableFootCommand(): Command {
  return (state, dispatch, view) => {
    return addTableFoot(state, dispatch);
  };
}

function addTableBodyBeforeCommand(): Command {
  return (state, dispatch, view) => {
    return addBodyBefore(state, dispatch);
  };
}

function addTableBodyAfterCommand(): Command {
  return (state, dispatch, view) => {
    return addBodyAfter(state, dispatch);
  };
}

function makeTableHeadCommand(): Command {
  return (state, dispatch, view) => {
    return makeHead(state, dispatch);
  };
}

function makeTableBodyCommand(): Command {
  return (state, dispatch, view) => {
    return chainCommands(makeBody, fixPandocTablesCommand())(
      state,
      dispatch,
    );
  };
}

function makeTableFootCommand(): Command {
  return (state, dispatch, view) => {
    return makeFoot(state, dispatch);
  };
}

function addColumnBeforeCommand(): Command {
  return (state, dispatch, view) => {
    return addColumnBefore(state, dispatch);
  };
}

function addColumnAfterCommand(): Command {
  return (state, dispatch, view) => {
    return addColumnAfter(state, dispatch);
  };
}

function deleteColumnCommand(): Command {
  return (state, dispatch, view) => {
    return deleteColumn(state, dispatch);
  };
}

function addRowBeforeCommand(): Command {
  return (state, dispatch, view) => {
    return addRowBefore(state, dispatch);
  };
}

function addRowAfterCommand(): Command {
  return (state, dispatch, view) => {
    return addRowAfter(state, dispatch);
  };
}

function deleteRowCommand(): Command {
  return (state, dispatch, view) => {
    return deleteRow(state, dispatch);
  };
}

function deleteSectionCommand(): Command {
  return (state, dispatch, view) => {
    return deleteSection(state, dispatch);
  };
}

function deleteTableCommand(): Command {
  return (state, dispatch, view) => {
    return deleteTable(state, dispatch);
  };
}

function decreaseColspanCommand(): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    const selection = state.selection;
    // case cell selection
    if (selection instanceof CellSelection) {
      if (dispatch) {
        let modified = false;
        selection.forEachCell((node, pos) => {
          const attrs = node.attrs;
          if (attrs.colspan > 1) {
            modified = true;
            const cellAttrs = {
              colspan: attrs.colspan,
              rowspan: attrs.rowspan,
              colwidth: null,
            };
            tr.setNodeMarkup(pos, null, {
              ...attrs,
              ...removeColSpan(cellAttrs, pos),
            });
          }
        });
        if (modified) dispatch(tr);
      }
    } else {
      // no cell selection
      const cell = getInnerCell(state);
      if (!cell) return false;
      const { node, pos } = cell;
      const attrs = node.attrs;
      if (attrs.colspan <= 1) return false;
      if (dispatch) {
        const cellAttrs = {
          colspan: attrs.colspan,
          rowspan: attrs.rowspan,
          colwidth: null,
        };
        dispatch(
          tr.setNodeMarkup(pos, null, {
            ...attrs,
            ...removeColSpan(cellAttrs, pos),
          }),
        );
      }
    }
    return true;
  };
}

function increaseColspanCommand(): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    const selection = state.selection;
    // case cell selection
    if (selection instanceof CellSelection) {
      if (dispatch) {
        selection.forEachCell((node, pos) => {
          const attrs = node.attrs;
          const cellAttrs = {
            colspan: attrs.colspan,
            rowspan: attrs.rowspan,
            colwidth: null,
          };
          tr.setNodeMarkup(pos, null, {
            ...attrs,
            ...addColSpan(cellAttrs, pos),
          });
        });
        dispatch(tr);
      }
    } else {
      // no cell selection
      const cell = getInnerCell(state);
      if (!cell) return false;
      const { node, pos } = cell;
      if (dispatch) {
        const attrs = node.attrs;
        const cellAttrs = {
          colspan: attrs.colspan,
          rowspan: attrs.rowspan,
          colwidth: null,
        };
        dispatch(
          tr.setNodeMarkup(pos, null, {
            ...attrs,
            ...addColSpan(cellAttrs, pos),
          }),
        );
      }
    }
    return true;
  };
}

function decreaseRowspanCommand(): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    const selection = state.selection;
    // case cell selection
    if (selection instanceof CellSelection) {
      if (dispatch) {
        let modified = false;
        selection.forEachCell((node, pos) => {
          const attrs = node.attrs;
          if (attrs.rowspan > 1) {
            modified = true;
            tr.setNodeMarkup(pos, null, {
              ...attrs,
              rowspan: attrs.rowspan - 1,
            });
          }
        });
        if (modified) dispatch(tr);
      }
      return true;
    } else {
      // no cell selection
      const cell = getInnerCell(state);
      if (!cell) return false;
      const { node, pos } = cell;
      const attrs = node.attrs;
      if (attrs.rowspan <= 1) return false;
      if (dispatch) {
        dispatch(
          tr.setNodeMarkup(pos, null, {
            ...attrs,
            rowspan: attrs.rowspan - 1,
          }),
        );
      }
      return true;
    }
  };
}

function increaseRowspanCommand(): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    const selection = state.selection;
    // case cell selection
    if (selection instanceof CellSelection) {
      if (dispatch) {
        selection.forEachCell((node, pos) => {
          const attrs = node.attrs;
          tr.setNodeMarkup(pos, null, {
            ...attrs,
            rowspan: attrs.rowspan + 1,
          });
        });
        dispatch(tr);
      }
    } else {
      // no cell selection
      const cell = getInnerCell(state);
      if (!cell) return false;
      const { node, pos } = cell;
      if (dispatch) {
        const attrs = node.attrs;
        dispatch(
          tr.setNodeMarkup(pos, null, {
            ...attrs,
            rowspan: attrs.rowspan + 1,
          }),
        );
      }
    }
    return true;
  };
}

function mergeCellsCommand(): Command {
  return (state, dispatch, view) => {
    return chainCommands(mergeCells, fixPandocTableCommand())(state, dispatch);
  };
}

function splitCellCommand(): Command {
  return (state, dispatch, view) => {
    return chainCommands(splitCell, fixPandocTableCommand())(state, dispatch);
  };
}

function toggleHeaderColumnCommand(): Command {
  return (state, dispatch, view) => {
    return toggleHeader('column')(state, dispatch);
  };
}

function toggleHeaderRowCommand(): Command {
  return (state, dispatch, view) => {
    return toggleHeader('row')(state, dispatch);
  };
}

function toggleHeaderCellCommand(): Command {
  return (state, dispatch, view) => {
    return toggleHeaderCell(state, dispatch);
  };
}

function mergeOrSplitCommand(): Command {
  return (state, dispatch, view) => {
    if (mergeCells(state, dispatch)) {
      return true;
    }

    return splitCell(state, dispatch);
  };
}

function setCellAttributeCommand(name: string, value: unknown): Command {
  return (state, dispatch, view) => {
    return setCellAttr(name, value)(state, dispatch);
  };
}

function goToNextCellCommand(): Command {
  return (state, dispatch, view) => {
    return goToNextCell(1)(state, dispatch);
  };
}

function goToPreviousCellCommand(): Command {
  return (state, dispatch, view) => {
    return goToNextCell(-1)(state, dispatch);
  };
}

function setCellContentTypeCommand(type: 'plain' | 'paragraph'): Command {
  return (state, dispatch, view) => {
    const blocktype = state.schema.nodes[type];
    if (!blocktype) return false;
    const sel = state.selection;
    if (isCellSelection(sel)) {
      if (dispatch) {
        const tr = state.tr;
        let count = 0;
        (sel as CellSelection).forEachCell((cell, pos) => {
          // console.log(
          //   `replace from ${pos + 1} to ${pos + 1 + cell.content.size}`
          // );
          if (cell.childCount == 1 && blocktype !== cell.firstChild!.type) {
            count++;
            tr.replaceRangeWith(
              pos + 1,
              pos + 1 + cell.content.size,
              blocktype.create(null, cell.firstChild!.content),
            );
          }
        });
        if (count > 0) {
          dispatch(tr);
          return true;
        }
        return false;
      }
      return true;
    }
    return false;
  };
}

function setCellSelectionCommand(position: {
  anchorCell: number;
  headCell?: number;
}): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    if (dispatch) {
      const selection = CellSelection.create(
        tr.doc,
        position.anchorCell,
        position.headCell,
      );

      // @ts-ignore
      tr.setSelection(selection);
    }

    return true;
  };
}

function fixPandocTablesCommand(all_tables?: boolean): Command {
  return (state, dispatch) => {
    const tables: NodeWithPos[] = [];
    if (all_tables) {
      state.doc.descendants((node, pos) => {
        if (isTable(node)) tables.push({ node, pos });
        return true;
      });
    } else {
      const table = singleTableNodeAtSelection(state.selection, 'table');
      if (table) tables.push(table);
    }
    if (tables.length === 0) return false;
    if (!dispatch) return true;

    const tr = state.tr;
    const bookmark = all_tables ? state.selection.getBookmark() : undefined;
    tables.forEach(({ node, pos }) =>
      fixPandocTableWithLibrary(state, node, pos, tr),
    );
    if (!tr.docChanged) return true;
    if (bookmark) tr.setSelection(bookmark.resolve(tr.doc));
    dispatch(tr);
    return true;
  };
}

function fixPandocTableCommand(): Command {
  return (state, dispatch) => {
    const table = singleTableNodeAtSelection(state.selection, 'table');
    if (!table) return false;
    const tr = fixPandocTableWithLibrary(state, table.node, table.pos);
    if (dispatch && tr) dispatch(tr);
    return true;
  };
}

function increaseTableBodyHeaderRowsCommand(): Command {
  return increaseTableBodyHeaderRows;
}

function decreaseTableBodyHeaderRowsCommand(): Command {
  return decreaseTableBodyHeaderRows;
}

function increaseTableBodyHeaderColumnsCommand(): Command {
  return increaseTableBodyRowHeadColumns;
}

function decreaseTableBodyHeaderColumnsCommand(): Command {
  return decreaseTableBodyRowHeadColumns;
}

function tableToFullWidthCommand(): Command {
  return fitPandocTableWidth;
}

function equalizeColumnWidthsCommand(): Command {
  return (state, dispatch, view) => {
    const table = singleTableNodeAtSelection(state.selection, 'table');
    if (!table) return false;
    return setRelativeColumnWidths(
      Array(TableMap.get(table.node).width).fill(0),
    )(state, dispatch, view);
  };
}

function setColumnAlignmentCommand(align: Alignment): Command {
  return setColumnAlignment(align);
}

function setTableCellAlignmentCommand(align: Alignment): Command {
  return setCellAlignment(align);
}

function textToTableCommand(sep: string | RegExp = /\s{2,}/): Command {
  return (state, dispatch, view) => {
    const tr = state.tr;

    const { schema, selection } = state;
    const { empty, $anchor, $head } = selection;
    if (empty) return false;
    const isPara: (n: PmNode) => boolean = (n) =>
      n.type.name === NODE_NAME_PARAGRAPH || n.type.name === NODE_NAME_PLAIN;
    const depth = innerNodeDepth($anchor, isPara);
    const headDepth = innerNodeDepth($head, isPara);
    if (!depth || depth !== headDepth) return false;
    const parent = $anchor.node(depth - 1);
    const anchorIndex = $anchor.index(depth - 1);
    const headIndex = $head.index(depth - 1);
    const paras: PmNode[] = [];
    for (let i = anchorIndex; i <= headIndex; i++) paras.push(parent.child(i));
    if (!paras.every(isPara)) return false;
    if (dispatch) {
      const rows: PmNode[] = [];
      let cells: PmNode[];
      let currentCell: PmNode[];
      function addText(t: string, marks: readonly Mark[]) {
        const s = !t || t == '' ? ' ' : t;
        const text = schema.text(s, marks);
        currentCell.push(text);
      }
      function addCell() {
        const plain = schema.nodes[NODE_NAME_PLAIN].create(null, currentCell);
        cells.push(schema.nodes[NODE_NAME_TABLE_CELL].create(null, plain));
      }
      paras.map((para) => {
        cells = [];
        currentCell = [];
        for (let i = 0; i < para.childCount; i++) {
          const child = para.child(i);
          if (!child.isText) {
            currentCell.push(child);
          } else {
            const chunks = child.text!.split(sep);
            if (chunks.length < 2) {
              currentCell.push(child);
            } else {
              chunks.forEach((chunk, index) => {
                if (index > 0) {
                  addCell();
                  currentCell = [];
                }
                addText(chunk, child.marks);
              });
            }
          }
        }
        if (currentCell.length > 0) addCell();
        rows.push(schema.nodes[NODE_NAME_TABLE_ROW].create(null, cells));
      });
      const body = schema.nodes[NODE_NAME_TABLE_BODY].create(null, rows);
      const table = schema.nodes[NODE_NAME_PANDOC_TABLE].create(null, body);
      tr.replaceWith($anchor.start(depth) - 1, $head.end(depth) + 1, table);
      dispatch(tr);
    }
    return true;
  };
}

function tableToTextCommand(sep: string = '|'): Command {
  return (state, dispatch) => {
    const { selection } = state;
    let table: PmNode | null = null;
    let pos: number | undefined;
    if (selection instanceof NodeSelection) {
      table = (isPandocTable(selection.node) && selection.node) || null;
      pos = selection.from;
    } else {
      const { $anchor } = selection;
      const d = innerNodeDepth($anchor, (n) => isPandocTable(n));
      table = (d && $anchor.node(d)) || null;
      pos = d && $anchor.start(d) - 1;
    }
    if (!table || !pos) return false;
    const { schema } = state;
    const space = schema.text(' ');
    const sepText = schema.text(sep);
    const linebreak = schema.nodes[NODE_NAME_BREAK].create() || space;
    const blocks: PmNode[] = [];
    const paraType = schema.nodes[NODE_NAME_PARAGRAPH];
    if (dispatch) {
      table.descendants((n) => {
        if (n.type.name === NODE_NAME_TABLE_ROW) {
          let cellContents: CellContent[] = [];
          let inline;
          for (let cellIndex = 0; cellIndex < n.childCount; cellIndex++) {
            const cell = n.child(cellIndex);
            inline = true;
            let content: Fragment = Fragment.empty;
            for (let i = 0; i < cell.childCount; i++) {
              const cBlock = cell.child(i);
              switch (cBlock.type.name) {
                case NODE_NAME_PARAGRAPH:
                  if (i > 0) content = content.addToEnd(linebreak);
                  content = content.append(cBlock.content);
                  break;
                case NODE_NAME_PLAIN:
                  if (i > 0) content = content.addToEnd(space);
                  content = content.append(cBlock.content);
                  break;
                default:
                  inline = false;
              }
              if (!inline) {
                content = cell.content;
                break;
              }
            }
            cellContents.push({ inline, content });
          }
          let paraContents = Fragment.empty;
          for (let i = 0; i < cellContents.length; i++) {
            const { inline, content } = cellContents[i];
            if (inline) {
              if (i > 0) paraContents = paraContents.addToEnd(sepText);
              paraContents = paraContents.append(content);
            } else {
              if (paraContents !== Fragment.empty) {
                if (i > 0) paraContents = paraContents.addToEnd(sepText);
                const para = paraType.create(null, paraContents);
                if (para) blocks.push(para);
                paraContents = Fragment.empty;
              }
              content.content.forEach((block) => {
                blocks.push(block);
              });
            }
          }
          if (paraContents !== Fragment.empty) {
            const para = paraType.create(null, paraContents);
            if (para) blocks.push(para);
          }
          return false;
        }
      });
      if (blocks.length === 0) return false;
      dispatch(
        state.tr.replaceRange(
          pos,
          pos + table.nodeSize,
          new Slice(Fragment.from(blocks), 0, 0),
        ),
      );
    }
    return true;
  };
}

export const PandocTable = Node.create<PandocTableOptions>({
  name: NODE_NAME_PANDOC_TABLE,
  content: 'caption? tableHead? tableBody* tableFoot?',
  tableRole: TABLE_ROLE_TABLE,
  isolating: true,
  group: 'block',

  addOptions() {
    return {
      HTMLAttributes: {
        class: 'pandoc-table',
      },
      defaultCaption: undefined,
      defaultBodyRowsCount: 3,
      defaultColumnsCount: 3,
      defaultHeadRowsCount: 1,
      defaultCellContainer: 'paragraph',
      resizable: true,
      handleWidth: 5,
      cellMinWidth: 25,
      lastColumnResizable: true,
      allowTableNodeSelection: false,
    };
  },

  addAttributes() {
    return {
      colspecs: {
        default: [] as PmColSpec[],
        parseHTML: (element) => {
          const serialized = element.getAttribute('data-colspecs');
          return serialized ? parsePandocColSpecs(serialized) : [];
        },
        renderHTML: ({ colspecs }) => ({
          'data-colspecs': JSON.stringify(colspecs),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'table' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'table',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      0,
    ];
  },

  addCommands() {
    const options = this.options;
    return {
      insertPandocTable: (params) =>
        asTiptapCommand(insertPandocTableCommand(options, params)),
      deletePandocTable: () => asTiptapCommand(deletePandocTableCommand()),
      addTableCaption: () => asTiptapCommand(addTableCaptionCommand()),
      deleteTableCaption: () => asTiptapCommand(deleteTableCaptionCommand()),
      addTableHead: () => asTiptapCommand(addTableHeadCommand()),
      addTableFoot: () => asTiptapCommand(addTableFootCommand()),
      addTableBodyBefore: () => asTiptapCommand(addTableBodyBeforeCommand()),
      addTableBodyAfter: () => asTiptapCommand(addTableBodyAfterCommand()),
      makeTableHead: () => asTiptapCommand(makeTableHeadCommand()),
      makeTableBody: () => asTiptapCommand(makeTableBodyCommand()),
      makeTableFoot: () => asTiptapCommand(makeTableFootCommand()),
      addColumnBefore: () => asTiptapCommand(addColumnBeforeCommand()),
      addColumnAfter: () => asTiptapCommand(addColumnAfterCommand()),
      deleteColumn: () => asTiptapCommand(deleteColumnCommand()),
      addRowBefore: () => asTiptapCommand(addRowBeforeCommand()),
      addRowAfter: () => asTiptapCommand(addRowAfterCommand()),
      deleteRow: () => asTiptapCommand(deleteRowCommand()),
      deleteSection: () => asTiptapCommand(deleteSectionCommand()),
      deleteTable: () => asTiptapCommand(deleteTableCommand()),
      decreaseColspan: () => asTiptapCommand(decreaseColspanCommand()),
      increaseColspan: () => asTiptapCommand(increaseColspanCommand()),
      decreaseRowspan: () => asTiptapCommand(decreaseRowspanCommand()),
      increaseRowspan: () => asTiptapCommand(increaseRowspanCommand()),
      mergeCells: () => asTiptapCommand(mergeCellsCommand()),
      splitCell: () => asTiptapCommand(splitCellCommand()),
      toggleHeaderColumn: () => asTiptapCommand(toggleHeaderColumnCommand()),
      toggleHeaderRow: () => asTiptapCommand(toggleHeaderRowCommand()),
      toggleHeaderCell: () => asTiptapCommand(toggleHeaderCellCommand()),
      mergeOrSplit: () => asTiptapCommand(mergeOrSplitCommand()),
      setCellAttribute: (name, value) =>
        asTiptapCommand(setCellAttributeCommand(name, value)),
      goToNextCell: () => asTiptapCommand(goToNextCellCommand()),
      goToPreviousCell: () => asTiptapCommand(goToPreviousCellCommand()),
      setCellContentType: (type) =>
        asTiptapCommand(setCellContentTypeCommand(type)),
      setCellSelection: (position) =>
        asTiptapCommand(setCellSelectionCommand(position)),
      fixPandocTables: (all_tables) =>
        asTiptapCommand(fixPandocTablesCommand(all_tables)),
      fixPandocTable: () => asTiptapCommand(fixPandocTableCommand()),
      increaseTableBodyHeaderRows: () =>
        asTiptapCommand(increaseTableBodyHeaderRowsCommand()),
      decreaseTableBodyHeaderRows: () =>
        asTiptapCommand(decreaseTableBodyHeaderRowsCommand()),
      increaseTableBodyHeaderColumns: () =>
        asTiptapCommand(increaseTableBodyHeaderColumnsCommand()),
      decreaseTableBodyHeaderColumns: () =>
        asTiptapCommand(decreaseTableBodyHeaderColumnsCommand()),
      tableToFullWidth: () => asTiptapCommand(tableToFullWidthCommand()),
      equalizeColumnWidths: () =>
        asTiptapCommand(equalizeColumnWidthsCommand()),
      setColumnAlignment: (align) =>
        asTiptapCommand(setColumnAlignmentCommand(align)),
      setTableCellAlignment: (align) =>
        asTiptapCommand(setTableCellAlignmentCommand(align)),
      textToTable: (sep) => asTiptapCommand(textToTableCommand(sep)),
      tableToText: (sep) => asTiptapCommand(tableToTextCommand(sep)),
    };
  },
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.commands.goToNextCell(),
      // Tab: () => {
      //   if (this.editor.commands.goToNextCell()) {
      //     return true;
      //   }

      //   if (!this.editor.can().addRowAfter()) {
      //     return false;
      //   }

      //   return this.editor.chain().addRowAfter().goToNextCell().run();
      // },
      'Shift-Tab': () => this.editor.commands.goToPreviousCell(),
      // Backspace: deleteTableWhenAllCellsSelected,
      // 'Mod-Backspace': deleteTableWhenAllCellsSelected,
      // Delete: deleteTableWhenAllCellsSelected,
      // 'Mod-Delete': deleteTableWhenAllCellsSelected,
    };
  },

  addProseMirrorPlugins() {
    const isResizable = this.options.resizable && this.editor.isEditable;
    const tableEditingPlugin = tableEditing({
      allowTableNodeSelection: this.options.allowTableNodeSelection,
    });
    const plugins = [tableEditingPlugin];
    if (isResizable) {
      const columnResizingPlugin = pandocColumnResizing({
        handleWidth: this.options.handleWidth,
        cellMinWidth: this.options.cellMinWidth,
        lastColumnResizable: this.options.lastColumnResizable,
      });
      plugins.push(columnResizingPlugin);
    }
    return plugins;
  },

  extendNodeSchema(extension) {
    const context = {
      name: extension.name,
      options: extension.options,
      storage: extension.storage,
    };

    return {
      tableRole: callOrReturn(
        getExtensionField(extension, 'tableRole', context),
      ),
    };
  },
});

function tableNodeAt(
  $pos: ResolvedPos,
  role: TableRole,
): NodeWithPos | undefined {
  let d = 0;
  let node: PmNode | null = null;
  for (; ;) {
    node = $pos.node(d);
    if (node) {
      if (node.type.spec.tableRole === role)
        return { node, pos: $pos.start(d) - 1 };
      else d--;
    } else {
      return;
    }
  }
}

function singleTableNodeAtSelection(
  selection: Selection,
  role: TableRole,
): NodeWithPos | undefined {
  const { $anchor, $head, empty } = selection;
  const tableNode = tableNodeAt($anchor, role);
  if (tableNode) {
    if (empty) return tableNode;
    else {
      const hTableNode = tableNodeAt($head, role);
      return hTableNode && hTableNode.node === tableNode.node
        ? tableNode
        : undefined;
    }
  }
  return undefined;
}

function getInnerCell(state: EditorState): NodeWithPos | null {
  const { $anchor } = state.selection;
  if ($anchor) {
    for (let d = $anchor.depth; d > 0; d--) {
      const node = $anchor.node(d);
      if (!node) break;
      const role: TableRole = node.type.spec.tableRole;
      if (role === TABLE_ROLE_CELL || role === TABLE_ROLE_HEADER_CELL) {
        return { node, pos: $anchor.start(d) - 1 };
      }
    }
  }
  return null;
}
