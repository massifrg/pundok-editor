import { Editor } from '@tiptap/core';
import { currentRepeatableCommandTooltip, SearchTextVariant } from '../schema';
import { DocState, SelectedNodeOrMark } from '../schema/helpers';
import {
  ActionProps,
  AddRemoveRenameClassActionProps,
  DocumentOpenActionProps,
  ActionDescriptor,
  EditorKeyType,
  MetaMapTextActionProps,
  TableCellVertAlignActionProps,
  TextAlignmentActionProps,
  AddRemoveRenameAttributeActionProps
} from '../common';
import { ActionsGroup, BaseActionsGroup } from './actionGroup';
import { TypeOrNode } from '../schema/extensions/HelperCommandsExtension';
import {
  isHighlightedAction as _isHighlightedAction,
  labelForAction as _labelForAction,
  tooltipForAction as _tooltipForAction,
  executeEditorAction as _executeEditorAction,
} from './helpers'
import { ACTION_DESCRIPTORS } from '../common'

export type ActionName =
  | 'update-doc-state'
  | 'backend-feedback'
  | 'backend-set-project'
  | 'close-editor'
  | 'show-project-structure'
  | 'backend-set-configuration-name'
  | 'set-content'
  | 'backend-set-content'
  | 'backend-set-content-with-project'
  | 'open-document'
  | 'save-document'
  | 'save-document-as'
  | 'save-document-copy'
  | 'render-document'
  | 'new-project'
  | 'get-project'
  | 'insert-document'
  | 'import-document'
  | 'export-document'
  | 'transform-document'
  | 'set-document-format'
  | 'document-go-to-line'
  | 'show-result-message'
  | 'show-export-dialog'
  | 'show-import-dialog'
  | 'show-search-dialog'
  | 'toggle-table-tools'
  | 'select-prev'
  | 'select-next'
  | 'set-alternative'
  | 'replace-and-select-next'
  | 'repeat-change'
  | 'modify-metamap-entry-key'
  | 'add-class'
  | 'remove-class'
  | 'rename-class'
  | 'add-attribute'
  | 'remove-attribute'
  | 'rename-attribute'
  | 'new-empty-document'
  | 'new-document'
  | 'setup-viewer'
  | 'edit-node-or-mark-attributes'
  | 'edit-meta-map-text'
  | 'set-meta-map-text'
  | 'unwrap-blocks'
  | 'set-text-align'
  | 'set-vertical-align'
  | 'select-node'
  | 'copy-node'
  | 'delete-node'
  | 'duplicate-node'
  | 'see-in-pdf'
  | 'add-table-caption'
  | 'add-table-head'
  | 'add-table-foot'
  | 'prepend-table-body'
  | 'append-table-body'
  | 'decrease-table-body-header-rows'
  | 'increase-table-body-header-rows'
  | 'decrease-table-body-header-columns'
  | 'increase-table-body-header-columns'
  | 'propagate-index-name'
  | 'select-mark-range'
  | 'add-mark'
  | 'remove-mark'
  | 'delete-css-selected'
  | 'unwrap-css-selected'
  | 'set-span'
  | 'set-index-ref'
  | 'add-custom-style'
  | 'remove-custom-style'
  | 'add-custom-class'
  | 'remove-custom-class'
  | 'lowercase'
  | 'uppercase'
  | 'uppercase-first'
  | 'auto-set-index-term-id'
  | 'auto-set-index-terms-ids'
  | 'insert-raw-inline'
  | 'insert-block-before'
  | 'insert-block-after'
  | 'convert-block'
  | 'convert-block-action'
  | 'move-before-first-sibling'
  | 'move-before-previous-sibling'
  | 'move-before-next-sibling'
  | 'move-after-previous-sibling'
  | 'move-after-next-sibling'
  | 'move-after-last-sibling'
  | 'move-inside-prev-sibling'
  | 'move-inside-next-sibling'
  | 'convert-node'

export type LabelForAction =
  | string
  | ((
    editor?: Editor,
    action?: BaseAction,
    t?: (key: string, vars?: Record<string, any>) => string,
  ) => string | undefined);

export type TooltipForAction =
  | string
  | ((
    editor?: Editor,
    action?: BaseAction,
    t?: (key: string, vars?: Record<string, any>) => string,
  ) => string | undefined);

export type HighlightForAction =
  | boolean
  | ((
    editor?: Editor,
    action?: BaseAction,
  ) => boolean | undefined);

/** Core properties of actions */
export interface ActionCore {
  label?: LabelForAction;
  labelParams?: Record<string, string>;
  tooltip?: TooltipForAction;
  tooltipParams?: Record<string, string>;
  icon?: string;
  iconRight?: string;
  order?: number;
  highlight?: HighlightForAction;
  props?: ActionProps;
}

/** Editor action that is not linked to an editor instance */
export interface BaseEditorAction extends ActionCore {
  name: ActionName;
}

/** Editor action that is relevant only to the editor having that editorKey */
export interface EditorAction extends BaseEditorAction {
  editorKey: EditorKeyType;
}

interface ActionForNodeOrMarkCore {
  canDo?: (editor: Editor, action?: ActionForNodeOrMark) => boolean;
  do?: (editor: Editor, action?: ActionForNodeOrMark) => boolean;
  nodeOrMark?: SelectedNodeOrMark;
  restoreSelection?: boolean;
  group?: ActionsGroup;
}

/** Action pertinent to a particular Node or Mark of the document (non linked version) */
export type BaseActionForNodeOrMark = BaseEditorAction & ActionForNodeOrMarkCore

export type BaseAction = BaseEditorAction | BaseActionForNodeOrMark | BaseActionsGroup

/** Action pertinent to a particular Node or Mark of the document of the editor with that editorKey */
export type ActionForNodeOrMark = EditorAction & ActionForNodeOrMarkCore

export const ACTION_UPDATE_DOC_STATE: BaseEditorAction = {
  name: 'update-doc-state',
  label: 'update DocState',
}

export interface UpdateDocStateActionProps {
  docState: DocState
}

export const ACTION_BACKEND_FEEDBACK: BaseEditorAction = {
  name: 'backend-feedback',
  label: 'feedback from the backend',
};

export const ACTION_BACKEND_SET_PROJECT: BaseEditorAction = {
  name: 'backend-set-project',
  label: 'set project',
};

/** Used to force a reload of a project. */
export const ACTION_GET_PROJECT: BaseEditorAction = {
  name: 'get-project',
  label: 'get-project',
}

export const ACTION_CLOSE_EDITOR: BaseEditorAction = {
  name: 'close-editor',
  label: 'close editor',
};

export interface CloseEditorActionProps {
  closeWindow?: boolean;
  quitApp?: boolean;
}

export const ACTION_SHOW_PROJECT_STRUCTURE_DIALOG: BaseEditorAction = {
  name: 'show-project-structure',
  label: 'show project structure',
};

export const ACTION_PROJECT_NEW: BaseEditorAction = {
  name: 'new-project',
  label: 'create new project',
}

export const ACTION_BACKEND_SET_CONFIG_NAME: BaseEditorAction = {
  name: 'backend-set-configuration-name',
  label: 'set the configuration name',
};

export const ACTION_SET_CONTENT: BaseEditorAction = {
  name: 'set-content',
  label: 'set the content of the editor',
  tooltip: 'set just the content of the editor (project, configuration, etc. stay the same)',
};

export const ACTION_BACKEND_SET_CONTENT: BaseEditorAction = {
  name: 'backend-set-content',
  label: 'set the content of the editor',
};

export const ACTION_BACKEND_SET_CONTENT_WITH_PROJECT: BaseEditorAction = {
  name: 'backend-set-content-with-project',
  label: 'set the content with a project (and a configuration)',
};

export const ACTION_NEW_EMPTY_DOCUMENT: BaseEditorAction = {
  name: 'new-empty-document',
  label: 'new empty document',
  icon: 'document_new',
};

export const ACTION_NEW_DOCUMENT: BaseEditorAction = {
  name: 'new-document',
  label: 'new document',
  icon: 'document_new',
};

export const ACTION_DOCUMENT_OPEN: BaseEditorAction = {
  name: 'open-document',
  label: (_, action, t) => {
    console.log(`ACTION_DOCUMENT_OPEN: t is ${!!t}`)
    const path = (action?.props as DocumentOpenActionProps)?.context?.path
    const suffix = path ? ` "${path}"` : ''
    return t
      ? t('actions.openDocument', { suffix })
      : `open document${suffix}`
  },
  tooltip: (_, action, t) => {
    const props = action?.props as DocumentOpenActionProps
    const path = props?.context?.path
    const atLine = props?.atLine
    const pathText = path ? ` "${path}"` : ''
    const atLineText = atLine ? ` at line (paragraph) ${atLine}` : ''
    return t
      ? t('actions.openDocumentTooltip', {
        path: pathText,
        atLine: atLineText,
      })
      : `open document${pathText}${atLineText}`
  },
  highlight: (_, action) => !!(action?.props as DocumentOpenActionProps)?.context?.path,
  icon: 'document_open',
};

export const ACTION_DOCUMENT_SAVE: BaseEditorAction = {
  name: 'save-document',
  label: 'save document',
};

export const ACTION_DOCUMENT_SAVE_AS: BaseEditorAction = {
  name: 'save-document-as',
  label: 'save document with a different name',
};

export const ACTION_DOCUMENT_SAVE_COPY: BaseEditorAction = {
  name: 'save-document-copy',
  label: 'save a copy',
};

export const ACTION_DOCUMENT_RENDER: BaseEditorAction = {
  name: 'render-document',
  label: 'render this document or project',
  icon: 'document_render',
};

export const ACTION_DOCUMENT_INSERT: BaseEditorAction = {
  name: 'insert-document',
  label: 'insert a document in the current one',
};

export const ACTION_DOCUMENT_IMPORT: BaseEditorAction = {
  name: 'import-document',
  label: 'import document',
};

export const ACTION_DOCUMENT_EXPORT: BaseEditorAction = {
  name: 'export-document',
  label: 'export document',
};

export const ACTION_DOCUMENT_TRANSFORM: BaseEditorAction = {
  name: 'transform-document',
  label: 'transform document',
  icon: 'document_transform',
};

export const ACTION_SET_DOCUMENT_FORMAT: BaseEditorAction = {
  name: 'set-document-format',
  label: 'set the document format',
}

export const ACTION_DOCUMENT_GO_TO_LINE: BaseEditorAction = {
  name: 'document-go-to-line',
  label: 'move the cursor to line',
  icon: 'document_go_to_line'
}

export const ACTION_SHOW_RESULT_MESSAGE: BaseEditorAction = {
  name: 'show-result-message',
  label: 'show message relative to the result of an operation',
  icon: 'result_message',
}

export const ACTION_SHOW_SEARCH_DIALOG: BaseEditorAction = {
  name: 'show-search-dialog',
  label: 'open search dialog',
  icon: 'search',
};

export const ACTION_TOGGLE_TABLE_TOOLS: BaseEditorAction = {
  name: 'toggle-table-tools',
  label: 'toggle table tools dialog',
  icon: 'table',
};

export const ACTION_SELECT_PREV: BaseEditorAction = {
  name: 'select-prev',
  label: 'select previous',
  icon: 'search_prev',
};

export const ACTION_SELECT_NEXT: BaseEditorAction = {
  name: 'select-next',
  label: 'select next',
  icon: 'search_next',
};

export const ACTION_SET_ALTERNATIVE: BaseEditorAction = {
  name: 'set-alternative',
  label: 'set alternative',
  icon: 'alternative_set'
}

export const ACTION_REPLACE_AND_SELECT_NEXT: BaseEditorAction = {
  name: 'replace-and-select-next',
  label: 'replace and select next',
  icon: 'search_replace',
  iconRight: 'search_next',
};

export const ACTION_REPEAT_CHANGE: BaseActionForNodeOrMark = {
  name: 'repeat-change',
  icon: 'repeat_command',
  tooltip: (editor, action) =>
    editor && currentRepeatableCommandTooltip(editor.state),
  canDo: (editor, action) => {
    if (!action?.nodeOrMark) return false;
    const { node, pos } = action.nodeOrMark;
    return (
      (node && pos !== undefined && editor.can().repeatCommand(pos)) || false
    );
  },
  do: (editor, action) => {
    if (!action?.nodeOrMark) return false;
    const { node, pos } = action.nodeOrMark;
    return (
      (node && pos !== undefined && editor.commands.repeatCommand(pos)) || false
    );
  },
};

export const ACTION_LOWERCASE: BaseActionForNodeOrMark = {
  name: 'lowercase',
  label: "convert to lower case the selected text",
  icon: "case_to_lower",
  canDo: (editor) => editor.can().toLowercase(),
  do: (editor) => editor.commands.toLowercase(),
}

export const ACTION_UPPERCASE: BaseActionForNodeOrMark = {
  name: 'uppercase',
  label: "convert to upper case the selected text",
  icon: "case_to_upper",
  canDo: (editor) => editor.can().toUppercase(),
  do: (editor) => editor.commands.toUppercase(),
}

export const ACTION_UPPERCASE_FIRST: BaseActionForNodeOrMark = {
  name: 'uppercase-first',
  label: "convert to upper case the first letter of every word in selected text",
  icon: "case_to_upperfirst",
  canDo: (editor) => editor.can().toUppercaseFirst(),
  do: (editor) => editor.commands.toUppercaseFirst(),
}

export const ACTION_ADD_CLASS: BaseActionForNodeOrMark = {
  name: 'add-class',
  label: 'add a class',
  icon: 'classes_add',
  canDo: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { className, typeName } = (props as AddRemoveRenameClassActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return className && editor.can().addPandocAttrClass(className, typ) || false
  },
  do: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { className, typeName } = (props as AddRemoveRenameClassActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return className && editor.commands.addPandocAttrClass(className, typ) || false
  }
}

export const ACTION_REMOVE_CLASS: BaseActionForNodeOrMark = {
  name: 'remove-class',
  label: 'remove a class',
  icon: 'remove_class',
  canDo: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { className, typeName } = (props as AddRemoveRenameClassActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && className && editor.can().removePandocAttrClass(className, typ) || false
  },
  do: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { className, typeName } = (props as AddRemoveRenameClassActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && className && editor.commands.removePandocAttrClass(className, typ) || false
  }
}

export const ACTION_RENAME_CLASS: BaseActionForNodeOrMark = {
  name: 'rename-class',
  label: 'rename a class',
  icon: 'rename_class',
  canDo: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { className, newName, typeName } = (props as AddRemoveRenameClassActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && className && editor.can().renamePandocAttrClass(className, newName, typ) || false
  },
  do: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { className, newName, typeName } = (props as AddRemoveRenameClassActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && className && editor.commands.renamePandocAttrClass(className, newName, typ) || false
  }
}

export const ACTION_ADD_ATTRIBUTE: BaseActionForNodeOrMark = {
  name: 'add-attribute',
  label: 'add an attribute',
  icon: 'add_attribute',
  canDo: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { attrName, attrValue, typeName } = (props as AddRemoveRenameAttributeActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && attrName && editor.can().addPandocAttribute(attrName, attrValue, typ) || false
  },
  do: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { attrName, attrValue, typeName } = (props as AddRemoveRenameAttributeActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && attrName && editor.can().addPandocAttribute(attrName, attrValue, typ) || false
  }
}

export const ACTION_REMOVE_ATTRIBUTE: BaseActionForNodeOrMark = {
  name: 'remove-attribute',
  label: 'remove an attribute',
  icon: 'remove_attribute',
  canDo: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { attrName, typeName } = (props as AddRemoveRenameAttributeActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && attrName && editor.can().removePandocAttribute(attrName, typ) || false
  },
  do: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { attrName, typeName } = (props as AddRemoveRenameAttributeActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && attrName && editor.can().removePandocAttribute(attrName, typ) || false
  }
}

export const ACTION_RENAME_ATTRIBUTE: BaseActionForNodeOrMark = {
  name: 'rename-attribute',
  label: 'rename an attribute',
  icon: 'rename_attribute',
  canDo: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { attrName, newName, typeName } = (props as AddRemoveRenameAttributeActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && attrName && editor.can().renamePandocAttribute(attrName, newName, typ) || false
  },
  do: (editor, action) => {
    const { nodeOrMark, props } = action || {}
    const { attrName, newName, typeName } = (props as AddRemoveRenameAttributeActionProps) || {}
    const typ: TypeOrNode | undefined = typeName || nodeOrMark?.node?.type || nodeOrMark?.mark?.type
    return typ && attrName && editor.can().renamePandocAttribute(attrName, newName, typ) || false
  }
}

export interface SearchIndexTermActionProps {
  searchTextVariant: SearchTextVariant
}

export const ACTION_AUTO_SET_INDEX_TERM_ID: BaseActionForNodeOrMark = {
  name: 'auto-set-index-term-id',
  icon: 'index_auto_id',
  canDo: (editor, action) => editor.can().setIndexTermAutoId(
    (action?.props as SearchIndexTermActionProps)?.searchTextVariant),
  do: (editor, action) => editor.commands.runRepeatableCommand(
    'setIndexTermAutoId',
    'search and set the id of the current index term automatically',
    (action?.props as SearchIndexTermActionProps)?.searchTextVariant
  )
}

export const ACTION_AUTO_SET_INDEX_TERMS_IDS: BaseActionForNodeOrMark = {
  name: 'auto-set-index-terms-ids',
  icon: 'index_auto_id',
  canDo: (editor, action) => editor.can().setIndexTermsAutoIds(
    (action?.props as SearchIndexTermActionProps)?.searchTextVariant),
  do: (editor, action) => editor.commands.setIndexTermsAutoIds(
    (action?.props as SearchIndexTermActionProps)?.searchTextVariant
  )
}

export const ACTION_ADD_MARK: BaseActionForNodeOrMark = {
  name: 'add-mark',
  label: 'add Mark (Emph, Strong, etc.)',
  icon: 'marks_add',
}

export const ACTION_REMOVE_MARK: BaseActionForNodeOrMark = {
  name: 'remove-mark',
  label: 'remove Mark (Emph, Strong, etc.)',
  icon: 'marks_remove',
}

export const ACTION_ADD_CUSTOM_STYLE: BaseActionForNodeOrMark = {
  name: 'add-custom-style',
  label: 'add custom style',
  icon: 'character_style',
}

export const ACTION_REMOVE_CUSTOM_STYLE: BaseActionForNodeOrMark = {
  name: 'remove-custom-style',
  label: 'remove custom style',
  icon: 'character_style',
}

export const ACTION_SET_SPAN: BaseActionForNodeOrMark = {
  name: 'set-span',
  label: 'add Span (with optional classes and attributes)',
  icon: 'span_set',
}

export const ACTION_ADD_CUSTOM_CLASS: BaseActionForNodeOrMark = {
  name: 'add-custom-class',
  label: 'add a custom class (with its attributes)',
  icon: 'custom_classes_add'
}

export const ACTION_REMOVE_CUSTOM_CLASS: BaseActionForNodeOrMark = {
  name: 'remove-custom-class',
  label: 'remove a custom class (with its attributes)',
  icon: 'remove_custom_class'
}

export const ACTION_SET_INDEX_REF: BaseActionForNodeOrMark = {
  name: 'set-index-ref',
  label: 'set an index reference at selection',
  icon: 'index_ref',
}

export const ACTION_INSERT_RAW_INLINE: BaseActionForNodeOrMark = {
  name: 'insert-raw-inline',
  label: 'insert a RawInline before/after/around selection',
  icon: 'raw_inline',
}

export const ACTION_DELETE_CSS_SELECTED: BaseActionForNodeOrMark = {
  name: 'delete-css-selected',
  label: 'delete the current CSS-selected Node or Mark',
  icon: 'delete'
}

export const ACTION_UNWRAP_CSS_SELECTED: BaseActionForNodeOrMark = {
  name: 'unwrap-css-selected',
  label: 'unwrap the contents of the current CSS-selected Node or remove Mark',
  icon: 'unwrap'
}

export const ACTION_CONVERT_NODE: BaseActionForNodeOrMark = {
  name: 'convert-node',
  label: 'convert a Node (paragraph, header, ...)',
  icon: 'convert_node'
}

export const ACTION_SETUP_VIEWER: BaseEditorAction = {
  name: 'setup-viewer',
  label: 'setup viewer',
};

export const ACTION_EDIT_ATTRIBUTES: BaseActionForNodeOrMark = {
  name: 'edit-node-or-mark-attributes',
  icon: 'attributes_edit',
};

export const ACTION_EDIT_META_MAP_TEXT: BaseEditorAction = {
  name: 'edit-meta-map-text',
  label: 'edit MetaMap text',
  icon: 'metamap_edit_key',
};

export const ACTION_SET_META_MAP_TEXT: BaseActionForNodeOrMark = {
  name: 'set-meta-map-text',
  label: 'set MetaMap text',
  canDo: (editor, action) => {
    const { text } = action?.props as MetaMapTextActionProps
    return editor.can().setMetaMapEntryText(text, action?.nodeOrMark?.pos)
  },
  do: (editor, action) => {
    const { text } = action?.props as MetaMapTextActionProps
    return editor.commands.setMetaMapEntryText(text, action?.nodeOrMark?.pos)
  }
};

export const UNWRAP_BLOCKS_ACTION: BaseActionForNodeOrMark = {
  name: 'unwrap-blocks',
  icon: 'unwrap',
  canDo: (editor, action) =>
    !!action?.nodeOrMark?.pos &&
    editor.can().unwrapNode(action.nodeOrMark.pos),
  do: (editor, action) =>
    !!action?.nodeOrMark?.pos &&
    editor.commands.unwrapNode(action.nodeOrMark.pos),
};
export const HORIZONTAL_ALIGNMENTS = ['left', 'center', 'right'] as const;
export type HorizontalAlignment = typeof HORIZONTAL_ALIGNMENTS[number];

export const VERTICAL_ALIGNMENTS = ['top', 'middle', 'bottom'] as const;
export type VerticalAlignment = typeof VERTICAL_ALIGNMENTS[number];

export const TABLE_CELL_ALIGNMENT_ACTIONS: BaseActionForNodeOrMark[] = [];
HORIZONTAL_ALIGNMENTS.forEach((alignment) => {
  TABLE_CELL_ALIGNMENT_ACTIONS.push({
    name: `set-text-align`,
    label: `horizontal ${alignment} align`,
    labelParams: { alignment },
    icon: `align_${alignment}`,
    canDo: (editor, action) => editor.can().setTextAlign((action?.props as TextAlignmentActionProps)?.alignment),
    do: (editor, action) => editor.commands.setTextAlign((action?.props as TextAlignmentActionProps)?.alignment),
    props: { alignment } as TextAlignmentActionProps
  });
});
VERTICAL_ALIGNMENTS.forEach((alignment) => {
  TABLE_CELL_ALIGNMENT_ACTIONS.push({
    name: 'set-vertical-align',
    label: `vertical ${alignment} align`,
    labelParams: { alignment },
    icon: `align_${alignment}`,
    canDo: (editor, action) => editor.can().setVerticalAlign((action?.props as TableCellVertAlignActionProps)?.alignment),
    do: (editor, action) => editor.commands.setVerticalAlign((action?.props as TableCellVertAlignActionProps)?.alignment),
    props: { alignment } as TableCellVertAlignActionProps
  });
});

export function canExecuteEditorAction(
  editor: Editor,
  action: ActionForNodeOrMark,
) {
  return !action.canDo || action.canDo(editor, action);
}

export const executeEditorAction = _executeEditorAction

const ACTION_LIST: BaseActionForNodeOrMark[] = [
  ACTION_ADD_MARK,
  ACTION_REMOVE_MARK,
  ACTION_DELETE_CSS_SELECTED,
  ACTION_UNWRAP_CSS_SELECTED,
  ACTION_ADD_CUSTOM_STYLE,
  ACTION_REMOVE_CUSTOM_STYLE,
  ACTION_LOWERCASE,
  ACTION_UPPERCASE,
  ACTION_UPPERCASE_FIRST,
  ACTION_SET_SPAN,
  ACTION_ADD_CUSTOM_CLASS,
  ACTION_REMOVE_CUSTOM_CLASS,
  ACTION_ADD_CLASS,
  ACTION_REMOVE_CLASS,
  ACTION_RENAME_CLASS,
  ACTION_ADD_ATTRIBUTE,
  ACTION_REMOVE_ATTRIBUTE,
  ACTION_RENAME_ATTRIBUTE,
  ACTION_SET_INDEX_REF,
  ACTION_INSERT_RAW_INLINE,
  ACTION_CONVERT_NODE,
]

function mergeWithDescriptor(action: BaseActionForNodeOrMark) {
  const desc = ACTION_DESCRIPTORS[action.name]
  const label = action.label
  const icon = action.icon ?? desc?.icon
  const iconRight = action.iconRight ?? (desc as any)?.iconRight
  return { ...action, label, icon, iconRight }
}

const ACTIONS_ON_SELECTION: Readonly<Record<string, BaseActionForNodeOrMark>> = Object.freeze(Object.fromEntries(
  ACTION_LIST.map(a => {
    const merged = mergeWithDescriptor(a)
    return [a.name, merged]
  })
))

export function actionsOnSelectionNames(): string[] {
  return Object.keys(ACTIONS_ON_SELECTION)
}

export function actionsOnSelection(actionName: string): BaseActionForNodeOrMark | ActionDescriptor | undefined {
  return (ACTIONS_ON_SELECTION as any)[actionName] || (ACTION_DESCRIPTORS as any)[actionName]
}

export function fillActionsOnSelection(
  actionName: string,
  fields: {
    props?: object,
    editorKey?: EditorKeyType,
    nodeOrMark?: SelectedNodeOrMark
  }
): ActionForNodeOrMark | undefined {
  const { props, editorKey, nodeOrMark } = fields
  const available = ACTIONS_ON_SELECTION[actionName] as BaseActionForNodeOrMark | undefined
  if (available && editorKey) return { ...available, props, editorKey, nodeOrMark }
  const desc = ACTION_DESCRIPTORS[actionName]
  if (desc && editorKey) return { ...desc, props, editorKey, nodeOrMark } as ActionForNodeOrMark
  return undefined
}

export function isHighlightedAction(action: ActionCore, editor?: Editor): boolean {
  return _isHighlightedAction(action as any, editor)
}

export function labelForAction(action: ActionCore, editor?: Editor, t?: (key: string, vars?: Record<string, any>) => string): string | undefined {
  return _labelForAction(action as any, editor, t)
}

export function tooltipForAction(
  action: ActionCore,
  editor?: Editor,
  t?: (key: string, vars?: Record<string, any>) => string,
): string | undefined {
  return _tooltipForAction(action as any, editor, t)
}