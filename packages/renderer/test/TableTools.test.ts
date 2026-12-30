import { describe, expect, it, vi } from 'vitest';
import TableTools from '../src/components/TableTools.vue';

type MockEditor = ReturnType<typeof mockEditor>;

type TableToolsContext = {
  editor: MockEditor['editor'];
  chainCalls: MockEditor['chainCalls'];
  can: MockEditor['can'];
  $t: (key: string) => string;
  showConversionDialog: boolean;
  separator?: string;
  regexSeparator: boolean;
  dialogPosition: string;
  visible: boolean;
};

function mockEditor() {
  const chainCalls: [string, unknown[]][] = [];
  let chain: Record<string, (...args: unknown[]) => unknown>;
  chain = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...args: unknown[]) => {
          chainCalls.push([String(name), args]);
          return chain;
        },
    },
  );
  const can = { deleteTableCaption: vi.fn(() => false) };
  const editor = {
    chain: vi.fn(() => chain),
    can: vi.fn(() => can),
    commands: {
      textToTable: vi.fn(),
      tableToText: vi.fn(),
      tableToFullWidth: vi.fn(),
      equalizeColumnWidths: vi.fn(),
      runRepeatableCommand: vi.fn(),
      runRepeatableCommandsChain: vi.fn(),
    },
  };
  return { editor, chainCalls, can };
}

function context(): TableToolsContext {
  const mocks = mockEditor();
  return {
    ...mocks,
    $t: (key) => key,
    showConversionDialog: true,
    separator: '|',
    regexSeparator: false,
    dialogPosition: 'top',
    visible: false,
  } as TableToolsContext;
}

function invoke(
  ctx: TableToolsContext,
  methodName: string,
  ...args: unknown[]
) {
  const methods = (
    TableTools as unknown as {
      methods: Record<
        string,
        (this: TableToolsContext, ...params: unknown[]) => unknown
      >;
    }
  ).methods;
  return methods[methodName].apply(ctx, args);
}

describe('TableTools command bindings', () => {
  it.each([
    ['newTable', ['insertPandocTable', 'fixPandocTable', 'focus', 'run']],
    ['deleteTable', ['deleteTable', 'focus', 'run']],
    ['fixTable', ['fixPandocTable', 'focus', 'run']],
    ['deleteSection', ['deleteSection', 'focus', 'run']],
    ['makeTableHead', ['makeTableHead', 'focus', 'run']],
    ['addTableHead', ['addTableHead', 'focus', 'run']],
    [
      'addTableBodyBefore',
      ['addTableBodyBefore', 'fixPandocTable', 'focus', 'run'],
    ],
    [
      'addTableBodyAfter',
      ['addTableBodyAfter', 'fixPandocTable', 'focus', 'run'],
    ],
    ['makeTableFoot', ['makeTableFoot', 'fixPandocTable', 'focus', 'run']],
    ['addTableFoot', ['addTableFoot', 'fixPandocTable', 'focus', 'run']],
    [
      'increaseTableBodyHeaderRows',
      ['increaseTableBodyHeaderRows', 'fixPandocTable', 'focus', 'run'],
    ],
    [
      'decreaseTableBodyHeaderRows',
      ['decreaseTableBodyHeaderRows', 'fixPandocTable', 'focus', 'run'],
    ],
    [
      'increaseTableBodyHeaderColumns',
      ['increaseTableBodyHeaderColumns', 'fixPandocTable', 'focus', 'run'],
    ],
    [
      'decreaseTableBodyHeaderColumns',
      ['decreaseTableBodyHeaderColumns', 'fixPandocTable', 'focus', 'run'],
    ],
    ['addRowBefore', ['addRowBefore', 'fixPandocTable', 'focus', 'run']],
    ['addRowAfter', ['addRowAfter', 'fixPandocTable', 'focus', 'run']],
    ['deleteRow', ['deleteRow', 'fixPandocTable', 'focus', 'run']],
    ['addColumnBefore', ['addColumnBefore', 'fixPandocTable', 'focus', 'run']],
    ['addColumnAfter', ['addColumnAfter', 'fixPandocTable', 'focus', 'run']],
    ['deleteColumn', ['deleteColumn', 'fixPandocTable', 'focus', 'run']],
    ['decreaseRowspan', ['decreaseRowspan', 'fixPandocTable', 'focus', 'run']],
    ['increaseRowspan', ['increaseRowspan', 'fixPandocTable', 'focus', 'run']],
    ['decreaseColspan', ['decreaseColspan', 'fixPandocTable', 'focus', 'run']],
    ['increaseColspan', ['increaseColspan', 'fixPandocTable', 'focus', 'run']],
  ])('runs the expected chain for %s', (methodName, expectedCommands) => {
    const ctx = context();

    invoke(ctx, methodName, 'ignored');

    expect(ctx.chainCalls.map(([name]) => name)).toEqual(expectedCommands);
    if (methodName === 'newTable') {
      expect(ctx.chainCalls[0][1]).toEqual([
        { rows: 3, cols: 3, cellContainer: 'plain' },
      ]);
    }
  });

  it('uses the repeatable command chain for body conversion', () => {
    const ctx = context();

    invoke(ctx, 'makeTableBody');

    expect(ctx.editor.commands.runRepeatableCommandsChain).toHaveBeenCalledWith(
      [['makeTableBody'], ['fixPandocTable'], ['focus']],
      'tables.makeBody',
    );
  });

  it.each([
    ['mergeCells', [['mergeCells'], ['fixPandocTable']], 'tables.mergeCells'],
    ['splitCell', [['splitCell'], ['fixPandocTable']], 'tables.splitCell'],
  ])('runs the repair chain for %s', (methodName, commands, label) => {
    const ctx = context();

    invoke(ctx, methodName);

    expect(ctx.editor.commands.runRepeatableCommandsChain).toHaveBeenCalledWith(
      commands,
      label,
    );
  });

  it('toggles the caption by choosing its inverse command', () => {
    const ctx = context();

    invoke(ctx, 'toggleCaption');
    expect(ctx.chainCalls.map(([name]) => name)).toEqual([
      'addTableCaption',
      'focus',
      'run',
    ]);

    ctx.chainCalls.length = 0;
    ctx.can.deleteTableCaption.mockReturnValue(true);
    invoke(ctx, 'toggleCaption');
    expect(ctx.chainCalls.map(([name]) => name)).toEqual([
      'deleteTableCaption',
      'focus',
      'run',
    ]);
  });

  it.each([
    ['default', 'AlignDefault'],
    ['left', 'AlignLeft'],
    ['center', 'AlignCenter'],
    ['right', 'AlignRight'],
  ])('sets cell alignment to %s', (name, alignment) => {
    const ctx = context();

    invoke(ctx, 'setTextAlign', name);

    expect(ctx.editor.commands.runRepeatableCommand).toHaveBeenCalledWith(
      'setTableCellAlignment',
      `tables.align.${name}`,
      alignment,
    );
  });

  it('ignores unknown cell alignments and supports the explicit unset action', () => {
    const ctx = context();

    invoke(ctx, 'setTextAlign', 'unknown');
    expect(ctx.editor.commands.runRepeatableCommand).not.toHaveBeenCalled();

    invoke(ctx, 'unsetTextAlign');
    expect(ctx.editor.commands.runRepeatableCommand).toHaveBeenCalledWith(
      'setTableCellAlignment',
      'tables.align.default',
      'AlignDefault',
    );
  });

  it.each([
    ['AlignDefault', 'default'],
    ['AlignLeft', 'left'],
    ['AlignCenter', 'center'],
    ['AlignRight', 'right'],
  ])('sets column alignment to %s', (alignment, name) => {
    const ctx = context();

    invoke(ctx, 'setColumnAlignment', alignment);

    expect(ctx.editor.commands.runRepeatableCommand).toHaveBeenCalledWith(
      'setColumnAlignment',
      `tables.columnAlign.${name}`,
      alignment,
    );
  });

  it.each([
    ['baseline', 'baseLine'],
    ['top', 'top'],
    ['middle', 'middle'],
    ['bottom', 'bottom'],
  ])('sets vertical alignment to %s', (alignment, name) => {
    const ctx = context();

    invoke(ctx, 'setVerticalAlign', alignment);

    expect(ctx.editor.commands.runRepeatableCommand).toHaveBeenCalledWith(
      'setVerticalAlign',
      `tables.align.${name}`,
      alignment,
    );
  });

  it('executes table width and equal-column-width commands', () => {
    const ctx = context();

    invoke(ctx, 'tableToFullWidth');
    invoke(ctx, 'equalizeColumnWidths');

    expect(ctx.editor.commands.tableToFullWidth).toHaveBeenCalledOnce();
    expect(ctx.editor.commands.equalizeColumnWidths).toHaveBeenCalledOnce();
  });

  it('routes both text/table conversions and closes the conversion dialog', () => {
    const ctx = context();

    invoke(ctx, 'textToTable');
    expect(ctx.editor.commands.textToTable).toHaveBeenCalledWith('|');
    expect(ctx.showConversionDialog).toBe(false);

    ctx.separator = '\\s+';
    ctx.regexSeparator = true;
    ctx.showConversionDialog = true;
    invoke(ctx, 'textToTable');
    expect(ctx.editor.commands.textToTable).toHaveBeenLastCalledWith(
      new RegExp('\\s+'),
    );
    expect(ctx.showConversionDialog).toBe(false);

    ctx.separator = '|';
    ctx.showConversionDialog = true;
    invoke(ctx, 'tableToText');
    expect(ctx.editor.commands.tableToText).toHaveBeenCalledWith('|');
    expect(ctx.showConversionDialog).toBe(false);
  });
});
