<template>
  <ToolbarButton :icon="icon || 'table'" :title="$t('tables.tools')" :shortcut="SK.TOGGLE_TABLE_TOOLS"
    @click="open()">
    <q-dialog :model-value="visible" :position="dialogPosition" seamless>
      <q-card class="q-pa-sm q-gutter-sm">
        <q-card-section class="q-ma-xs" horizontal>
          <q-btn v-if="dialogPosition != 'top'" dense class="q-px-md" icon="arrow_upward"
            :title="$t('move', { side: $t('top') })" size="xs" @click="() => { dialogPosition = 'top' }"></q-btn>
          <q-btn v-if="dialogPosition != 'bottom'" dense class="q-px-md" icon="arrow_downward"
            :title="$t('move', { side: $t('bottom') })" size="xs" @click="() => { dialogPosition = 'bottom' }"></q-btn>
          <q-btn v-if="dialogPosition != 'right'" dense class="q-px-md" icon="arrow_right"
            :title="$t('move', { side: $t('right') })" size="xs" @click="() => { dialogPosition = 'right' }"></q-btn>
          <q-btn v-if="dialogPosition != 'left'" dense class="q-px-md" icon="arrow_left"
            :title="$t('move', { side: $t('left') })" size="xs" @click="() => { dialogPosition = 'left' }"></q-btn>
          <q-space />
          <q-toggle v-model="showTableControls" icon="table_controls" :title="$t('tables.tableControls')" />
          <q-toggle v-model="showBodyHeadersControls" icon="table_body_headers_controls"
            :title="$t('tables.bodyHeadersControls')" />
          <q-toggle v-model="showSectionsControls" icon="table_sections_controls"
            :title="$t('tables.sectionControls')" />
          <q-toggle v-model="showRowsColsControls" icon="table_rows_cols_controls"
            :title="$t('tables.rowsAndColumnsControls')" />
          <q-toggle v-model="showAlignControls" icon="table_align_controls" :title="$t('tables.alignControls')" />
          <q-toggle v-model="showCellsControls" icon="table_cells_controls" :title="$t('tables.cellsControls')" />
          <q-space />
          <q-btn dense icon="close" size:xs @click="visible = false" />
        </q-card-section>
        <q-card-section v-if="showTableControls" horizontal class="q-mt-md">
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.table') }}:</div>
          <q-space />
          <div class="q-gutter-xs q-mr-md">
            <q-btn :size="butSize" color="primary" rounded icon="table_new" :title="$t('tables.createNewTable')"
              @click="newTable()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_from_text" :title="$t('tables.convertFromText')"
              @click="conversionMode = 'text2table'; showConversionDialog = true"
              :disabled="!editor.can().textToTable()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_to_text" :title="$t('tables.convertToText')"
              @click="conversionMode = 'table2text'; showConversionDialog = true"
              :disabled="!editor.can().tableToText()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_delete" :title="$t('tables.deleteTable')"
              :disabled="!isCursorInTable" @click="deleteTable()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_check_and_fix" :title="$t('tables.checkAndFix')"
              :disabled="!editor.can().fixPandocTable()" @click="fixTable()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_full_width"
              :title="$t('table.maximizeTableWidth')" :disabled="!editor.can().tableToFullWidth()"
              @click="editor?.commands.tableToFullWidth()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_sync" :title="$t('tables.equalizeColumnWidths')"
              :disabled="!editor.can().equalizeColumnWidths()" @click="editor?.commands.equalizeColumnWidths()" />
            <!-- <q-btn color="primary" rounded icon="mdi-table-lock"
              :title="$t('tables.secureColumnWidths')"
              :disabled="!editor.can().secureColumnWidths()" @click="editor?.commands.secureColumnWidths()" /> -->
          </div>
          <!-- <div class="q-pt-sm q-mr-sm">caption:</div> -->
          <div class="q-gutter-xs">
            <q-btn :size="butSize" color="primary" rounded :icon="captionIcon()" :title="captionTitle()"
              :disabled="captionButtonDisabled()" @click="toggleCaption()" />
          </div>
        </q-card-section>
        <q-card-section v-if="showBodyHeadersControls" horizontal class="q-mt-md">
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.bodyHeaders') }}:</div>
          <q-space></q-space>
          <div class="q-gutter-xs q-mr-md">
            <q-btn color="primary" rounded dense :title="$t('tables.decreaseBodyHeaderRows')"
              :disabled="!editor.can().decreaseTableBodyHeaderRows()" @click="decreaseTableBodyHeaderRows()">
              <q-icon name="table_row" />
              <q-icon name="arrow_upward" size="xs" />
            </q-btn>
            <q-btn color="primary" rounded dense :title="$t('tables.increaseBodyHeaderRows')"
              :disabled="!editor.can().increaseTableBodyHeaderRows()" @click="increaseTableBodyHeaderRows()">
              <q-icon name="table_row" />
              <q-icon name="arrow_downward" size="xs" />
            </q-btn>
          </div>
          <div class="q-gutter-xs">
            <q-btn color="primary" rounded dense :title="$t('tables.decreaseBodyHeaderColumns')"
              :disabled="!editor.can().decreaseTableBodyHeaderColumns()" @click="decreaseTableBodyHeaderColumns()">
              <q-icon name="table_column" />
              <q-icon name="arrow_left" size="xs" />
            </q-btn>
            <q-btn color="primary" rounded dense :title="$t('tables.increaseBodyHeaderColumns')"
              :disabled="!editor.can().increaseTableBodyHeaderColumns()" @click="increaseTableBodyHeaderColumns()">
              <q-icon name="table_column" />
              <q-icon name="arrow_right" size="xs" />
            </q-btn>
          </div>
        </q-card-section>
        <q-card-section v-if="showSectionsControls" horizontal class="q-mt-md">
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.sections') }}:</div>
          <q-space />
          <div class="q-gutter-xs q-mr-md">
            <q-btn color="primary" rounded dense size="sm" :title="$t('tables.addHead')"
              :disabled="!editor.can().addTableHead()" @click="addTableHead()">
              <q-icon name="table_head" size="xs" />
              <q-icon name="add" size="xs" />
            </q-btn>
            <q-btn color="primary" rounded size="sm" icon="table_head" :title="$t('tables.makeHead')"
              :disabled="!editor.can().makeTableHead()" @click="makeTableHead()" />
          </div>
          <div class="q-gutter-xs q-mr-md">
            <q-btn color="primary" rounded dense size="sm" :title="$t('tables.addBodyBefore')"
              :disabled="!editor.can().addTableBodyBefore()" @click="addTableBodyBefore()">
              <q-icon name="table_body" size="xs" />
              <q-icon name="table_row_add_before" size="xs" />
            </q-btn>
            <q-btn color="primary" rounded size="sm" icon="table_body" :title="$t('tables.makeBody')"
              :disabled="!isCursorInTable || !editor.can().makeTableBody()" @click="makeTableBody()" />
            <q-btn color="primary" rounded dense size="sm" :title="$t('tables.addBodyAfter')"
              :disabled="!editor.can().addTableBodyAfter()" @click="addTableBodyAfter()">
              <q-icon name="table_body" size="xs" />
              <q-icon name="table_row_add_after" size="xs" />
            </q-btn>
          </div>
          <div class="q-gutter-xs q-mr-md">
            <q-btn color="primary" rounded size="sm" icon="table_foot" :title="$t('tables.makeFoot')"
              :disabled="!editor.can().makeTableFoot()" @click="makeTableFoot()" />
            <q-btn color="primary" rounded dense size="sm" :title="$t('tables.addFoot')"
              :disabled="!editor.can().addTableFoot()" @click="addTableFoot()">
              <q-icon name="table_foot" size="xs" />
              <q-icon name="add" size="xs" />
            </q-btn>
          </div>
          <div class="q-gutter-xs">
            <q-btn color="primary" rounded size="sm" icon="table_section_delete" :title="$t('tables.removeSection')"
              :disabled="!editor.can().deleteSection()" @click="deleteSection()" />
          </div>
        </q-card-section>
        <q-card-section v-if="showRowsColsControls" horizontal class="q-mt-md">
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.rowsAndColumns') }}:</div>
          <q-space></q-space>
          <div class="q-gutter-xs q-mr-md">
            <q-btn :size="butSize" color="primary" rounded icon="table_row_add_before"
              :title="$t('tables.addRowBefore')" :disabled="!isCursorInTable" @click="addRowBefore()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_row_add_after" :title="$t('tables.addRowAfter')"
              :disabled="!isCursorInTable" @click="addRowAfter()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_row_delete" :title="$t('tables.removeRow')"
              :disabled="!isCursorInTable" @click="deleteRow()" />
          </div>
          <div class="q-gutter-xs">
            <q-btn :size="butSize" color="primary" rounded icon="table_column_add_before"
              :title="$t('tables.addColumnBefore')" :disabled="!isCursorInTable" @click="addColumnBefore()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_column_add_after"
              :title="$t('tables.addColumnAfter')" :disabled="!isCursorInTable" @click="addColumnAfter()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_column_delete" :title="$t('tables.removeColumn')"
              :disabled="!isCursorInTable" @click="deleteColumn()" />
          </div>
        </q-card-section>
        <q-card-section v-if="showAlignControls" horizontal class="q-mt-md">
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.columnsAlignments') }}:</div>
          <q-space />
          <div class="q-gutter-xs">
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isColTextAlign('AlignDefault')"
              :title="$t('tables.columnAlign.default')" color="primary" rounded
              @click="setColumnAlignment('AlignDefault')">
              <q-icon name="table_column" />
              <q-icon name="table_format_column" />
            </q-btn>
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isColTextAlign('AlignLeft')"
              :title="$t('tables.columnAlign.left')" color="primary" rounded @click="setColumnAlignment('AlignLeft')">
              <q-icon name="table_column" />
              <q-icon name="align_left" />
            </q-btn>
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isColTextAlign('AlignCenter')"
              :title="$t('tables.columnAlign.center')" color="primary" rounded
              @click="setColumnAlignment('AlignCenter')">
              <q-icon name="table_column" />
              <q-icon name="align_center" />
            </q-btn>
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isColTextAlign('AlignRight')"
              :title="$t('tables.columnAlign.right')" color="primary" rounded @click="setColumnAlignment('AlignRight')">
              <q-icon name="table_column" />
              <q-icon name="align_right" />
            </q-btn>
          </div>
        </q-card-section>
        <q-card-section v-if="showAlignControls" horizontal class="q-mt-md">
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.cellAlignment') }}:</div>
          <q-space />
          <div class="q-gutter-xs q-mr-md">
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isSelTextAlign('default')"
              icon="align_default" :title="$t('tables.align.default')" color="primary" rounded
              @click="unsetTextAlign()" />
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isSelTextAlign('left')" icon="align_left"
              :title="$t('tables.align.left')" color="primary" rounded @click="setTextAlign('left')" />
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isSelTextAlign('center')" icon="align_center"
              :title="$t('tables.align.center')" color="primary" rounded @click="setTextAlign('center')" />
            <q-btn :disabled="!isCursorInTable" :size="butSize" :outline="!isSelTextAlign('right')" icon="align_right"
              :title="$t('tables.align.right')" color="primary" rounded @click="setTextAlign('right')" />
          </div>
          <div class="q-gutter-xs">
            <q-btn :disabled="!isCursorInTable" :size="butSize" icon="align_baseline"
              :outline="!isSelVertAlign('baseline')" :title="$t('tables.align.baseLine')" color="primary" rounded
              @click="setVerticalAlign('baseline')" />
            <q-btn :disabled="!isCursorInTable" :size="butSize" icon="align_top" :outline="!isSelVertAlign('top')"
              :title="$t('tables.align.top')" color="primary" rounded @click="setVerticalAlign('top')" />
            <q-btn :disabled="!isCursorInTable" :size="butSize" icon="align_middle" :outline="!isSelVertAlign('middle')"
              :title="$t('tables.align.middle')" color="primary" rounded @click="setVerticalAlign('middle')" />
            <q-btn :disabled="!isCursorInTable" :size="butSize" icon="align_bottom" :outline="!isSelVertAlign('bottom')"
              :title="$t('tables.align.bottom')" color="primary" rounded @click="setVerticalAlign('bottom')" />
          </div>
        </q-card-section>
        <q-card-section v-if="showCellsControls" horizontal class="q-mt-md">
          <!-- <div class="q-pt-sm q-mr-sm">cell spans:</div> -->
          <div class="q-pt-sm q-mr-sm">{{ $t('tables.cells') }}:</div>
          <q-space />
          <div class="q-gutter-xs q-mr-md">
            <q-btn :size="butSize" color="primary" rounded icon="table_cell_colspan_decrease"
              :title="$t('tables.decreaseColspan')" :disabled="!editor.can().decreaseColspan()"
              @click="decreaseColspan()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_cell_colspan_increase"
              :title="$t('tables.increaseColspan')" :disabled="!editor.can().increaseColspan()"
              @click="increaseColspan()" />
          </div>
          <div class="q-gutter-xs q-mr-md">
            <q-btn :size="butSize" color="primary" rounded icon="table_cell_rowspan_decrease"
              :title="$t('tables.decreaseRowspan')" :disabled="!editor.can().decreaseRowspan()"
              @click="decreaseRowspan()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_cell_rowspan_increase"
              :title="$t('tables.increaseRowspan')" :disabled="!editor.can().increaseRowspan()"
              @click="increaseRowspan()" />
          </div>
          <div class="q-gutter-xs">
            <q-btn :size="butSize" color="primary" rounded icon="table_cells_merge" :title="$t('tables.mergeCells')"
              :disabled="!editor.can().mergeCells()" @click="mergeCells()" />
            <q-btn :size="butSize" color="primary" rounded icon="table_cell_split" :title="$t('tables.splitCell')"
              :disabled="!editor.can().splitCell()" @click="splitCell()" />
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="visible && showConversionDialog">
      <q-card>
        <q-card-section horizontal>
          <q-btn class="q-ma-xs" size="sm" rounded color="primary" label=""
            :title="$t('tables.textVsTable.commonSeparators')" icon="load_predefined">
            <q-menu anchor="bottom start" self="bottom end" auto-close>
              <q-list>
                <q-item v-for="sep in predefinedSeparators(conversionMode === 'table2text')" clickable
                  @click="setSeparator(sep.separator, sep.regex)">
                  {{ sep.description }}
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
          <q-space />
          <q-input :model-value="separator" @update:model-value="setSeparator" />
          <q-space />
          <q-btn v-if="conversionMode === 'text2table'" class="q-ma-xs" size="sm" rounded color="primary" label=""
            :outline="!regexSeparator" icon="regex" :title="$t('tables.textVsTable.regexSeparator')"
            @click="regexSeparator = !regexSeparator" />
        </q-card-section>
        <q-card-actions>
          <q-space />
          <q-btn icon="cancel" :label="$t('cancel')" color="primary" @click="showConversionDialog = false" />
          <q-btn v-if="conversionMode === 'text2table'" icon="check" :label="$t('convert')" color="primary"
            @click="textToTable()" />
          <q-btn v-if="conversionMode === 'table2text'" icon="check" :label="$t('convert')" color="primary"
            @click="tableToText()" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </ToolbarButton>
</template>

<script setup lang="ts">
import { setupQuasarIcons } from './helpers';
import { SK } from '../common';
setupQuasarIcons()
</script>

<script lang="ts">
import { NodeWithPos } from '@tiptap/core';
import { CellSelection, isInTable, TableMap } from '@massifrg/prosemirror-tables-sections'
import { depthOfInnerNodeType } from '../schema/helpers';
import ToolbarButton from './ToolbarButton.vue';
import { Alignment } from '../pandoc';
import { isString, uniq } from 'lodash-es';
import { NODE_NAME_TABLE_CELL, NODE_NAME_TABLE_HEADER } from '../common';
import { PmColSpec } from '../schema/helpers/colSpec';

type DialogPosition = "top" | "bottom" | "standard" | "right" | "left" | undefined
type TableConversionMode = 'text2table' | 'table2text'

export default {
  props: ['editor', 'currentNodesWithPos', 'icon', 'toggleRequest'],
  data() {
    return {
      visible: false,
      dialogPosition: "top" as DialogPosition,
      butSize: 'sm',
      showTableControls: true,
      showBodyHeadersControls: false,
      showSectionsControls: false,
      showRowsColsControls: true,
      showAlignControls: true,
      showCellsControls: true,
      showConversionDialog: false,
      conversionMode: 'text2table' as TableConversionMode,
      separator: undefined as string | undefined,
      regexSeparator: false,
    }
  },
  components: { ToolbarButton },
  computed: {
    isCursorInTable() {
      return this.currentCells().length > 0;
    },
  },
  watch: {
    toggleRequest(request: number) {
      if (request > 0) this.visible = !this.visible
    },
    showConversionDialog(showing: boolean) {
      if (showing) {
        const predef = this.predefinedSeparators(this.conversionMode === 'table2text')[0]
        this.separator = this.separator || predef.separator
        this.regexSeparator = this.regexSeparator && this.conversionMode === 'text2table' || predef.regex
      }
    }
  },
  mounted() {
    if (this.toggleRequest > 0) this.visible = true
    document.addEventListener('keydown', this.onDialogKeydown, true)
  },
  beforeUnmount() {
    document.removeEventListener('keydown', this.onDialogKeydown, true)
  },
  methods: {
    onDialogKeydown(event: KeyboardEvent) {
      if (!this.visible) return
      const isToggleShortcut =
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === 't'
      const isEscape = event.key === 'Escape'
      if (!isToggleShortcut && !isEscape) return
      event.preventDefault()
      event.stopPropagation()
      this.visible = isToggleShortcut ? !this.visible : false
    },
    currentCells(): NodeWithPos[] {
      const selection = this.editor.state.selection
      if (selection instanceof CellSelection) {
        const cells: NodeWithPos[] = []
        selection.forEachCell((node, pos) => {
          cells.push({ node, pos })
        })
        return cells
      } else {
        const $pos = selection.$anchor
        const d = depthOfInnerNodeType($pos, [NODE_NAME_TABLE_CELL, NODE_NAME_TABLE_HEADER])
        return d ? [{ node: $pos.node(d), pos: $pos.start(d) - 1 }] : []
      }
    },
    isSelTextAlign(align: string): boolean {
      const cells = this.currentCells()
      return cells.length > 0 &&
        (align === 'default'
          ? cells.every(c => c.node.attrs.textAlign?.startsWith('default'))
          : cells.every(c => c.node.attrs.textAlign === align))
    },
    isSelVertAlign(align: string): boolean {
      const cells = this.currentCells()
      return cells.length > 0 && cells.every(c => c.node.attrs.verticalAlign === align)
    },
    isColTextAlign(align: Alignment): boolean {
      const cells = this.currentCells()
      if (cells.length === 0)
        return false
      const doc = this.editor.state.doc
      const $tablePos = doc.resolve(cells[0].pos)
      const table = $tablePos.node(-2)
      const tableStart = $tablePos.start(-2)
      const map = TableMap.get(table)
      const columns = uniq(cells.map(({ pos }) => map.colCount(pos - tableStart)))
      const colSpec: PmColSpec[] = table.attrs.colSpec
      return columns.every(col => colSpec[col].align === align)
    },
    open(where?: DialogPosition) {
      if (where) this.dialogPosition = where
      this.visible = true
    },
    newTable() {
      this.editor?.chain()
        .insertPandocTable({ rows: 3, cols: 3, cellContainer: 'plain' })
        .fixPandocTable()
        .focus()
        .run()
    },
    textToTable() {
      const sep = this.regexSeparator ? new RegExp(this.separator!) : this.separator
      this.editor?.commands.textToTable(sep)
      this.showConversionDialog = false
    },
    tableToText() {
      this.editor?.commands.tableToText(this.separator)
      this.showConversionDialog = false
    },
    deleteTable() {
      this.editor?.chain().deleteTable().focus().run()
    },
    fixTable() {
      this.editor?.chain().fixPandocTable().focus().run()
    },
    captionButtonDisabled() {
      return !this.editor || !isInTable(this.editor.state)
    },
    captionIcon() {
      const editor = this.editor
      const state = editor?.state
      return state && isInTable(state) && editor.can().deleteTableCaption()
        ? "caption_add"
        : "caption_delete"
    },
    captionTitle() {
      const editor = this.editor
      const state = editor?.state
      return state && isInTable(state) && editor.can().deleteTableCaption()
        ? this.$t('tables.deleteCaption')
        : this.$t('tables.addCaption')
    },
    toggleCaption() {
      const editor = this.editor
      if (editor?.can().deleteTableCaption())
        editor.chain().deleteTableCaption().focus().run()
      else
        editor.chain().addTableCaption().focus().run()
    },
    deleteSection() {
      this.editor?.chain().deleteSection().focus().run()
    },
    makeTableHead() {
      this.editor?.chain().makeTableHead().focus().run()
    },
    addTableHead() {
      this.editor?.chain().addTableHead().focus().run()
    },
    removeTableHead() {
      this.editor?.chain().removeTableHead().focus().run()
    },
    makeTableBody() {
      this.editor.commands.runRepeatableCommandsChain(
        [
          ['makeTableBody'],
          ['fixPandocTable'],
          ['focus']
        ],
        this.$t('tables.makeBody')
      )
    },
    addTableBodyBefore() {
      this.editor?.chain().addTableBodyBefore().fixPandocTable().focus().run()
    },
    addTableBodyAfter() {
      this.editor?.chain().addTableBodyAfter().fixPandocTable().focus().run()
    },
    makeTableFoot() {
      this.editor?.chain().makeTableFoot().fixPandocTable().focus().run()
    },
    addTableFoot() {
      this.editor?.chain().addTableFoot().fixPandocTable().focus().run()
    },
    removeTableFoot() {
      this.editor?.chain().removeTableFoot().fixPandocTable().focus().run()
    },
    increaseTableBodyHeaderRows() {
      this.editor?.chain().increaseTableBodyHeaderRows().fixPandocTable().focus().run()
    },
    decreaseTableBodyHeaderRows() {
      this.editor?.chain().decreaseTableBodyHeaderRows().fixPandocTable().focus().run()
    },
    increaseTableBodyHeaderColumns() {
      this.editor?.chain().increaseTableBodyHeaderColumns().fixPandocTable().focus().run()
    },
    decreaseTableBodyHeaderColumns() {
      this.editor?.chain().decreaseTableBodyHeaderColumns().fixPandocTable().focus().run()
    },
    addRowBefore() {
      this.editor?.chain().addRowBefore().fixPandocTable().focus().run()
    },
    addRowAfter() {
      this.editor?.chain().addRowAfter().fixPandocTable().focus().run()
    },
    deleteRow() {
      this.editor?.chain().deleteRow().fixPandocTable().focus().run()
    },
    addColumnBefore() {
      this.editor?.chain().addColumnBefore().fixPandocTable().focus().run()
    },
    addColumnAfter() {
      this.editor?.chain().addColumnAfter().fixPandocTable().focus().run()
    },
    deleteColumn() {
      this.editor?.chain().deleteColumn().fixPandocTable().focus().run()
    },
    decreaseRowspan() {
      this.editor?.chain().decreaseRowspan().fixPandocTable().focus().run()
    },
    increaseRowspan() {
      this.editor?.chain().increaseRowspan().fixPandocTable().focus().run()
    },
    decreaseColspan() {
      this.editor?.chain().decreaseColspan().fixPandocTable().focus().run()
    },
    increaseColspan() {
      this.editor?.chain().increaseColspan().fixPandocTable().focus().run()
    },
    setTextAlign(align: string) {
      this.editor?.commands.runRepeatableCommand(
        'setTextAlign',
        this.$t(`tables.align.${align}`),
        align,
      )
    },
    unsetTextAlign() {
      this.editor.commands.runRepeatableCommandsChain(
        [
          ['unsetTextAlign'],
          ['fixPandocTable'],
        ],
        this.$t('tables.align.default')
      )
    },
    setColumnAlignment(alignment: Alignment) {
      const alignmentName = {
        AlignDefault: 'default',
        AlignLeft: 'left',
        AlignCenter: 'center',
        AlignRight: 'right',
      }[alignment]
      this.editor.commands.runRepeatableCommand(
        'setColumnAlignment',
        this.$t(`tables.columnAlign.${alignmentName}`),
        alignment
      )
    },
    setVerticalAlign(align: string) {
      const alignmentName = align === 'baseline' ? 'baseLine' : align
      this.editor?.commands.runRepeatableCommand(
        'setVerticalAlign',
        this.$t(`tables.align.${alignmentName}`),
        align
      )
    },
    mergeCells() {
      this.editor?.commands.runRepeatableCommandsChain(
        [
          ['mergeCells'],
          ['fixPandocTable']
        ],
        this.$t('tables.mergeCells')
      )
    },
    splitCell() {
      this.editor?.commands.runRepeatableCommandsChain(
        [
          ['splitCell'],
          ['fixPandocTable']
        ],
        this.$t('tables.splitCell')
      )
    },
    predefinedSeparators(noRegex?: boolean): { separator: string, regex: boolean, description: string }[] {
      const t = this.$t
      return ([
        { separator: "\\s{2,}", regex: true, description: t('tables.textVsTable.sep.twoOrMoreSpaces') },
        { separator: "\\s+", regex: true, description: t('tables.textVsTable.sep.oneOrMoreSpaces') },
        { separator: "|", regex: false, description: t('tables.textVsTable.sep.bar') },
        { separator: "\\s*,\\s*", regex: true, description: t('tables.textVsTable.sep.comma') },
        { separator: "\\s*;\\s*", regex: true, description: t('tables.textVsTable.sep.semicolon') },
        { separator: "  ", regex: false, description: t('tables.textVsTable.sep.doubleSpace') },
        { separator: "; ", regex: false, description: t('tables.textVsTable.sep.semicolonAndSpace') },
      ]).filter(s => !(noRegex && s.regex))
    },
    setSeparator(separator: string | number | null, regex?: boolean) {
      if (isString(separator) && separator.length > 0) {
        console.log(separator)
        this.separator = separator
        if (regex !== undefined) this.regexSeparator = regex
      }
    }
  }
}
</script>