<template>
  <div class="interface-editor">
    <div class="row items-center q-mb-md">
      <div>
        <div class="text-subtitle1">
          {{ $t('configEditor.interface.title') }}
        </div>
        <div class="text-caption">
          {{ $t('configEditor.interface.description') }}
        </div>
      </div>
      <q-space />
      <q-btn
        dense
        outline
        icon="save"
        :label="$t('configEditor.interface.saveCurrentVisibility')"
        @click="saveCurrentVisibility"
      />
    </div>

    <q-expansion-item
      v-for="group in TOOLBAR_BUTTON_GROUPS"
      :key="group"
      :label="$t(`configEditor.interface.groups.${group}`)"
      default-opened
      group="toolbar-button-groups"
      class="q-mb-sm"
      header-class="text-subtitle2"
      bordered
    >
      <q-list separator>
        <q-item
          v-for="button in buttonsForGroup(group)"
          :key="button.name"
          :draggable="isSortableCustomButton(button)"
          :class="{
            'interface-editor__custom-button': isSortableCustomButton(button),
          }"
          @dragstart="startDragging(button, $event)"
          @dragover="isSortableCustomButton(button) && $event.preventDefault()"
          @drop="dropCustomButton(button)"
        >
          <q-item-section avatar>
            <q-icon
              :name="
                buttonIcon(button) ||
                (isCustomButton(button) ? mdiTagText : 'help')
              "
            />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ button.name }}</q-item-label>
            <q-item-label caption>
              {{
                button.visible
                  ? $t('configEditor.interface.visibleByDefault')
                  : $t('configEditor.interface.hiddenByDefault')
              }}
            </q-item-label>
          </q-item-section>
          <q-item-section side style="width: min(22rem, 40vw)">
            <q-input
              :model-value="buttonIcon(button) || ''"
              :label="$t('configEditor.interface.icon')"
              outlined
              dense
              clearable
              @update:model-value="setButtonIcon(button, String($event || ''))"
            >
              <template #append>
                <q-btn
                  dense
                  flat
                  :icon="mdiFitToPage"
                  :title="$t('configEditor.interface.fitSvgToIcon')"
                  :disable="!isSvgPathIcon(buttonIcon(button))"
                  @click="fitButtonIcon(button)"
                />
              </template>
            </q-input>
          </q-item-section>
          <q-item-section v-if="isCustomButton(button)" side>
            <q-btn dense flat icon="edit" @click="editCustomButton(button)" />
          </q-item-section>
          <q-item-section v-if="isCustomButton(button)" side>
            <q-btn
              dense
              flat
              icon="delete"
              color="negative"
              @click="removeCustomButton(button)"
            />
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="buttonVisibility(button)"
              :label="$t('configEditor.interface.visible')"
              @update:model-value="setButtonVisibility(button, $event)"
            />
          </q-item-section>
        </q-item>
      </q-list>
      <q-card-actions v-if="group === 'inline'" align="center">
        <q-btn
          icon="add"
          color="primary"
          :label="$t('configEditor.interface.customButton.add')"
          @click="openCustomButtonEditor()"
        />
      </q-card-actions>
    </q-expansion-item>

    <CustomInlineButtonEditor
      v-if="customButtonEditorVisible"
      :editor="editor"
      :button="editedCustomButton"
      :custom-styles="customStyles"
      :custom-classes="customClasses"
      :existing-names="customButtonNames"
      @save="saveCustomButton"
      @cancel="customButtonEditorVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { mdiFitToPage, mdiTagText } from '@mdi/js';
import { normalizeSvgIconPath } from '../helpers/svg';
import type { Editor } from '@tiptap/vue-3';
import type {
  CustomClass,
  CustomStyleDef,
  PundokEditorInterface,
  ToolbarButtonDef,
  ToolbarButtonGroup,
} from '../../common';
import {
  DEFAULT_TOOLBAR_BUTTONS,
  TOOLBAR_BUTTON_GROUPS,
  type ToolbarButtonDefinition,
} from '../toolbarButtonDefinitions';
import CustomInlineButtonEditor from './CustomInlineButtonEditor.vue';

const props = defineProps<{
  editor: Editor;
  modelValue?: PundokEditorInterface['toolbar'];
  currentButtons?: ToolbarButtonDef[];
  customStyles: CustomStyleDef[];
  customClasses: CustomClass[];
}>();
const emit = defineEmits<{
  'update:modelValue': [value: PundokEditorInterface['toolbar']];
}>();

const customButtonEditorVisible = ref(false);
const editedCustomButton = ref<ToolbarButtonDef>();
const editedCustomButtonName = ref<string>();
const customButtonNames = computed(() =>
  [
    ...DEFAULT_TOOLBAR_BUTTONS.inline.map((button) => button.name),
    ...(props.modelValue?.buttons || [])
      .filter((button) => button.group === 'inline')
      .map((button) => button.name),
  ].filter((name, index, all) => all.indexOf(name) === index),
);

function isCustomButton(button: ToolbarButtonDef): boolean {
  return (
    !DEFAULT_TOOLBAR_BUTTONS[button.group].some(
      (definition) => definition.name === button.name,
    ) && !!button.props
  );
}

function isSortableCustomButton(button: ToolbarButtonDef): boolean {
  return button.group === 'inline' && isCustomButton(button);
}

function buttonsForGroup(group: ToolbarButtonGroup): ToolbarButtonDefinition[] {
  return [
    ...DEFAULT_TOOLBAR_BUTTONS[group],
    ...(props.modelValue?.buttons || [])
      .filter((button) => button.group === group && isCustomButton(button))
      .map((button) => ({
        ...button,
        visible: button.visible ?? true,
      })),
  ];
}

function configuredButton(
  button: ToolbarButtonDefinition,
): ToolbarButtonDef | undefined {
  return props.modelValue?.buttons?.find(
    (candidate) =>
      candidate.group === button.group && candidate.name === button.name,
  );
}

function buttonVisibility(button: ToolbarButtonDefinition): boolean {
  return configuredButton(button)?.visible ?? button.visible;
}

function buttonIcon(button: ToolbarButtonDefinition): string | undefined {
  return configuredButton(button)?.icon ?? button.icon;
}

function isSvgPathIcon(icon?: string): boolean {
  return !!icon && /^\s*[Mm]/.test(icon);
}

function fitButtonIcon(button: ToolbarButtonDefinition): void {
  const icon = buttonIcon(button);
  if (isSvgPathIcon(icon)) setButtonIcon(button, normalizeSvgIconPath(icon!));
}

function replaceButtons(buttons: ToolbarButtonDef[]): void {
  emit(
    'update:modelValue',
    buttons.length > 0 ? { ...props.modelValue, buttons } : undefined,
  );
}

function updateConfiguredButton(
  button: ToolbarButtonDefinition,
  replacement?: ToolbarButtonDef,
): void {
  const buttons = [...(props.modelValue?.buttons || [])];
  const index = buttons.findIndex(
    (candidate) =>
      candidate.group === button.group && candidate.name === button.name,
  );
  if (replacement) {
    if (index >= 0) buttons[index] = replacement;
    else buttons.push(replacement);
  } else if (index >= 0) {
    buttons.splice(index, 1);
  }
  replaceButtons(buttons);
}

function setButtonVisibility(
  button: ToolbarButtonDefinition,
  visible: boolean,
): void {
  const configured = configuredButton(button);
  let replacement: ToolbarButtonDef | undefined;
  if (visible !== button.visible) {
    replacement = {
      ...configured,
      name: button.name,
      group: button.group,
      visible,
    };
  } else if (
    configured?.icon !== undefined ||
    configured?.props !== undefined
  ) {
    replacement = {
      ...configured,
      name: button.name,
      group: button.group,
    };
  }
  updateConfiguredButton(button, replacement);
}

function setButtonIcon(button: ToolbarButtonDefinition, icon: string): void {
  const next: ToolbarButtonDef = {
    ...configuredButton(button),
    name: button.name,
    group: button.group,
  };
  delete next.icon;
  if (icon && icon !== button.icon) next.icon = icon;
  if (
    next.visible !== undefined ||
    next.icon !== undefined ||
    next.props !== undefined
  )
    updateConfiguredButton(button, next);
  else updateConfiguredButton(button);
}

function saveCurrentVisibility(): void {
  const buttons = [...(props.modelValue?.buttons || [])];
  for (const button of props.currentButtons || []) {
    const defaultButton = DEFAULT_TOOLBAR_BUTTONS[button.group].find(
      (candidate) => candidate.name === button.name,
    );
    if (!defaultButton || defaultButton.visible || button.visible !== true) {
      continue;
    }
    const index = buttons.findIndex(
      (candidate) =>
        candidate.group === button.group && candidate.name === button.name,
    );
    const override: ToolbarButtonDef = {
      ...buttons[index],
      name: button.name,
      group: button.group,
      visible: true,
    };
    if (index >= 0) buttons[index] = override;
    else buttons.push(override);
  }
  replaceButtons(buttons);
}

function openCustomButtonEditor(): void {
  editedCustomButton.value = undefined;
  editedCustomButtonName.value = undefined;
  customButtonEditorVisible.value = true;
}

function editCustomButton(button: ToolbarButtonDef): void {
  editedCustomButton.value = configuredButton(
    button as ToolbarButtonDefinition,
  );
  editedCustomButtonName.value = button.name;
  customButtonEditorVisible.value = true;
}

function removeCustomButton(button: ToolbarButtonDef): void {
  replaceButtons(
    (props.modelValue?.buttons || []).filter(
      (candidate) =>
        candidate.group !== button.group || candidate.name !== button.name,
    ),
  );
}

function saveCustomButton(button: ToolbarButtonDef): void {
  const buttons = [...(props.modelValue?.buttons || [])];
  const previousIndex = buttons.findIndex(
    (candidate) =>
      candidate.group === button.group &&
      candidate.name === editedCustomButtonName.value,
  );
  const duplicateIndex = buttons.findIndex(
    (candidate) =>
      candidate.group === button.group &&
      candidate.name === button.name &&
      candidate.name !== editedCustomButtonName.value,
  );
  if (previousIndex >= 0) buttons.splice(previousIndex, 1, button);
  else if (duplicateIndex < 0) buttons.push(button);
  replaceButtons(buttons);
  customButtonEditorVisible.value = false;
}

const draggedCustomButtonName = ref<string>();

function startDragging(
  button: ToolbarButtonDefinition,
  event: DragEvent,
): void {
  if (!isSortableCustomButton(button)) return;
  draggedCustomButtonName.value = button.name;
  event.dataTransfer?.setData('text/plain', button.name);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
}

function dropCustomButton(button: ToolbarButtonDefinition): void {
  const sourceName = draggedCustomButtonName.value;
  draggedCustomButtonName.value = undefined;
  if (!sourceName || !isSortableCustomButton(button)) return;

  const buttons = [...(props.modelValue?.buttons || [])];
  const customButtons = buttons.filter(
    (candidate) => isSortableCustomButton(candidate),
  );
  const sourceIndex = customButtons.findIndex(
    (candidate) => candidate.name === sourceName,
  );
  const targetIndex = customButtons.findIndex(
    (candidate) => candidate.name === button.name,
  );
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;

  const [moved] = customButtons.splice(sourceIndex, 1);
  customButtons.splice(targetIndex, 0, moved);
  let customIndex = 0;
  replaceButtons(
    buttons.map((candidate) =>
      isSortableCustomButton(candidate)
        ? customButtons[customIndex++]
        : candidate,
    ),
  );
}
</script>

<style scoped>
.interface-editor__custom-button {
  cursor: grab;
}

.interface-editor__custom-button:active {
  cursor: grabbing;
}
</style>
