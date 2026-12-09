import type { ToolbarButtonDef, ToolbarButtonGroup } from '../common';

export type ToolbarButtonDefinition = ToolbarButtonDef & {
  visible: boolean;
  separatorAfter?: boolean;
};

export const DEFAULT_TOOLBAR_BUTTONS: Record<
  ToolbarButtonGroup,
  ToolbarButtonDefinition[]
> = {
  document: [
    {
      name: 'renderings',
      group: 'document',
      visible: true,
      icon: 'document_render',
    },
    {
      name: 'insertDocument',
      group: 'document',
      visible: false,
      icon: 'add_document',
    },
    {
      name: 'documentTransform',
      group: 'document',
      visible: true,
      icon: 'document_transform',
    },
    { name: 'markdown', group: 'document', visible: false, icon: 'markdown' },
    // { name: 'configurationBadge', group: 'document', visible: true },
    {
      name: 'reloadConfiguration',
      group: 'document',
      visible: false,
      icon: 'reload_with_other_configuration',
    },
    {
      name: 'projectStructure',
      group: 'document',
      visible: true,
      icon: 'project_structure',
    },
    {
      name: 'projectRepository',
      group: 'document',
      visible: true,
      icon: 'menu',
    },
    {
      name: 'batchConversion',
      group: 'document',
      visible: false,
      icon: 'batch_conversion',
    },
  ],
  inline: [
    {
      name: 'removeMarks',
      group: 'inline',
      visible: true,
      icon: 'marks_clear',
    },
    { name: 'emph', group: 'inline', visible: true, icon: 'emph' },
    { name: 'strong', group: 'inline', visible: true, icon: 'strong' },
    { name: 'underline', group: 'inline', visible: false, icon: 'underline' },
    { name: 'strikeout', group: 'inline', visible: false, icon: 'strikeout' },
    {
      name: 'superscript',
      group: 'inline',
      visible: false,
      icon: 'superscript',
    },
    { name: 'subscript', group: 'inline', visible: false, icon: 'subscript' },
    { name: 'smallcaps', group: 'inline', visible: false, icon: 'smallcaps' },
    {
      name: 'singleQuoted',
      group: 'inline',
      visible: false,
      icon: 'singlequoted',
    },
    {
      name: 'doubleQuoted',
      group: 'inline',
      visible: false,
      icon: 'doublequoted',
    },
    { name: 'code', group: 'inline', visible: false, icon: 'code' },
    { name: 'link', group: 'inline', visible: false, icon: 'link' },
    { name: 'cite', group: 'inline', visible: false, icon: 'cite' },
    { name: 'math', group: 'inline', visible: false, icon: 'math' },
    {
      name: 'lowercase',
      group: 'inline',
      visible: false,
      icon: 'case_to_lower',
    },
    {
      name: 'uppercase',
      group: 'inline',
      visible: false,
      icon: 'case_to_upper',
    },
    {
      name: 'uppercasefirst',
      group: 'inline',
      visible: false,
      icon: 'case_to_upperfirst',
    },
  ],
  insert: [
    { name: 'indices', group: 'insert', visible: false, icon: 'indices' },
    { name: 'image', group: 'insert', visible: false, icon: 'image' },
    { name: 'insertNote', group: 'insert', visible: false, icon: 'note_add' },
    { name: 'rawInline', group: 'insert', visible: true, icon: 'raw_inline' },
    {
      name: 'unicodeCharacter',
      group: 'insert',
      visible: false,
      icon: 'insert_unicode_char',
    },
  ],
  block: [
    {
      name: 'togglePlain',
      group: 'block',
      visible: true,
      icon: 'toggle_plain',
    },
    {
      name: 'div',
      group: 'block',
      visible: true,
      icon: 'wrap',
      separatorAfter: true,
    },
    { name: 'figure', group: 'block', visible: false, icon: 'figure_wrap' },
    { name: 'caption', group: 'block', visible: false, icon: 'caption' },
    { name: 'blockquote', group: 'block', visible: false, icon: 'blockquote' },
    { name: 'bulletlist', group: 'block', visible: false, icon: 'bulletlist' },
    {
      name: 'orderedlist',
      group: 'block',
      visible: false,
      icon: 'orderedlist',
      separatorAfter: true,
    },
    {
      name: 'tableTools',
      group: 'block',
      visible: false,
      icon: 'table',
      separatorAfter: true,
    },
    {
      name: 'horizontalRule',
      group: 'block',
      visible: false,
      icon: 'horizontal_rule',
    },
    {
      name: 'rawBlock',
      group: 'block',
      visible: false,
      icon: 'code_block_tags',
    },
  ],
};

export const TOOLBAR_BUTTON_GROUPS = [
  'document',
  'inline',
  'insert',
  'block',
] as const;

export function configuredToolbarButtonDefinitions(
  group: ToolbarButtonGroup,
  configured?: ToolbarButtonDef[],
): ToolbarButtonDefinition[] {
  const overrides = new Map(
    (configured || [])
      .filter((button) => button.group === group)
      .map((button) => [button.name, button]),
  );
  const definitions = DEFAULT_TOOLBAR_BUTTONS[group].map((definition) => {
    const override = overrides.get(definition.name);
    return {
      ...definition,
      ...(override?.visible !== undefined && { visible: override.visible }),
      ...(override?.icon !== undefined && { icon: override.icon }),
      ...(override?.props !== undefined && { props: override.props }),
    };
  });
  const defaultNames = new Set(
    DEFAULT_TOOLBAR_BUTTONS[group].map((definition) => definition.name),
  );
  const custom = (configured || [])
    .filter(
      (button) =>
        group === 'inline' &&
        button.group === group &&
        !!button.props &&
        !defaultNames.has(button.name),
    )
    .map((button) => ({
      ...button,
      visible: button.visible ?? true,
    }));
  return [...definitions, ...custom];
}
