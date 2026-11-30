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
          v-for="button in DEFAULT_TOOLBAR_BUTTONS[group]"
          :key="button.name"
        >
          <q-item-section avatar>
            <q-icon :name="buttonIcon(button) || 'help'" />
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
    </q-expansion-item>
  </div>
</template>

<script setup lang="ts">
import type { PundokEditorInterface, ToolbarButtonDef } from '../../common';
import {
  DEFAULT_TOOLBAR_BUTTONS,
  TOOLBAR_BUTTON_GROUPS,
  type ToolbarButtonDefinition,
} from '../toolbarButtonDefinitions';

const props = defineProps<{
  modelValue?: PundokEditorInterface['toolbar'];
  currentButtons?: ToolbarButtonDef[];
}>();
const emit = defineEmits<{
  'update:modelValue': [value: PundokEditorInterface['toolbar']];
}>();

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

function replaceButtons(buttons: ToolbarButtonDef[]): void {
  emit(
    'update:modelValue',
    buttons.length > 0 ? { ...props.modelValue, buttons } : undefined,
  );
}

function setButtonVisibility(
  button: ToolbarButtonDefinition,
  visible: boolean,
): void {
  const remaining = (props.modelValue?.buttons || []).filter(
    (candidate) =>
      candidate.group !== button.group || candidate.name !== button.name,
  );
  const configured = configuredButton(button);
  if (visible !== button.visible) {
    remaining.push({
      ...configured,
      name: button.name,
      group: button.group,
      visible,
    });
  } else if (configured?.icon !== undefined) {
    remaining.push({
      name: button.name,
      group: button.group,
      icon: configured.icon,
    });
  }
  replaceButtons(remaining);
}

function setButtonIcon(button: ToolbarButtonDefinition, icon: string): void {
  const remaining = (props.modelValue?.buttons || []).filter(
    (candidate) =>
      candidate.group !== button.group || candidate.name !== button.name,
  );
  const next: ToolbarButtonDef = {
    ...configuredButton(button),
    name: button.name,
    group: button.group,
  };
  delete next.icon;
  if (icon && icon !== button.icon) next.icon = icon;
  if (next.visible !== undefined || next.icon !== undefined)
    remaining.push(next);
  replaceButtons(remaining);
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
</script>
