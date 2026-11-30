<template>
  <q-dialog :model-value="true" persistent>
    <q-card class="custom-inline-button-editor">
      <q-card-section>
        <div class="text-h6">
          {{ $t('configEditor.interface.customButton.title') }}
        </div>
      </q-card-section>

      <q-card-section class="q-gutter-md">
        <q-input
          v-model="buttonName"
          :label="$t('configEditor.interface.customButton.name')"
          :rules="nameRules"
          outlined
          dense
          @update:model-value="nameTouched = true"
        />
        <q-input
          v-model="description"
          :label="$t('configEditor.interface.customButton.description')"
          outlined
          dense
          @update:model-value="descriptionTouched = true"
        />
        <q-input
          v-model="icon"
          :label="$t('configEditor.interface.icon')"
          clearable
          outlined
          dense
        >
          <template #append>
            <q-btn
              dense
              flat
              :icon="mdiFitToPage"
              :title="$t('configEditor.interface.fitSvgToIcon')"
              :disable="!isSvgPathIcon(icon)"
              @click="fitIcon"
            />
          </template>
        </q-input>
        <q-option-group
          v-model="buttonType"
          :options="typeOptions"
          color="primary"
          inline
          @update:model-value="resetSelection"
        />
        <q-select
          v-if="buttonType === 'style'"
          v-model="styleName"
          :options="styleOptions"
          :label="$t('configEditor.interface.customButton.customStyle')"
          outlined
          dense
          emit-value
          map-options
          @update:model-value="selectionChanged"
        />
        <template v-else>
          <q-select
            v-model="className"
            :options="classOptions"
            :label="$t('configEditor.interface.customButton.customClass')"
            use-input
            new-value-mode="add-unique"
            outlined
            dense
            emit-value
            map-options
            @new-value="setNewClass"
            @update:model-value="classChanged"
          />
          <div v-if="selectedCustomClass">
            <div class="text-subtitle2 q-mb-sm">
              {{ $t('configEditor.interface.customButton.attributes') }}
            </div>
            <OtherAttributesEditor
              :editor="editor"
              attr-name="kv"
              :original-entries="attributeEntries"
              :initial-entries="attributeEntries"
              :forbidden-attr-names="['custom-style', 'id', 'classes']"
              :classes="[className]"
              @update-attribute="updateAttributes"
            />
          </div>
        </template>
        <q-toggle
          v-model="visible"
          :label="$t('configEditor.interface.visible')"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn :label="$t('cancel')" flat @click="$emit('cancel')" />
        <q-btn
          :disable="!valid"
          :label="$t('ok')"
          color="primary"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { mdiFitToPage } from '@mdi/js';
import type { Editor } from '@tiptap/vue-3';
import type {
  CustomClass,
  CustomStyleDef,
  SetSpanActionProps,
  ToolbarButtonDef,
} from '../../common';
import OtherAttributesEditor from '../attreditors/OtherAttributesEditor.vue';
import { normalizeSvgIconPath } from '../helpers/svg';

const props = defineProps<{
  editor: Editor;
  button?: ToolbarButtonDef;
  customStyles: CustomStyleDef[];
  customClasses: CustomClass[];
  existingNames: string[];
}>();

const emit = defineEmits<{
  save: [button: ToolbarButtonDef];
  cancel: [];
}>();
const { t } = useI18n();

type ButtonType = 'style' | 'class';

const originalName = props.button?.name;
const originalProps = props.button?.props as
  (SetSpanActionProps & { attributes?: Record<string, string> }) | undefined;
const originalStyle =
  originalProps?.attrs?.['custom-style'] ||
  originalProps?.attributes?.['custom-style'];
const buttonType = ref<ButtonType>(originalStyle ? 'style' : 'class');
const description = ref(props.button?.description || '');
const icon = ref(props.button?.icon || '');
const styleName = ref(originalStyle || '');
const className = ref(originalProps?.classes?.[0] || '');
const attrs = ref<Record<string, string>>({
  ...(originalProps?.attributes || originalProps?.attrs || {}),
});
const visible = ref(props.button?.visible ?? true);
const descriptionTouched = ref(!!props.button?.description);
delete attrs.value['custom-style'];

const typeOptions = computed(() => [
  {
    label: t('configEditor.interface.customButton.setCustomStyle'),
    value: 'style',
  },
  {
    label: t('configEditor.interface.customButton.setCustomClass'),
    value: 'class',
  },
]);

const styleOptions = computed(() =>
  props.customStyles
    .filter((style) => style.appliesTo?.includes('span'))
    .map((style) => ({
      label: style.name,
      value: style.name,
    })),
);
const classOptions = computed(() =>
  props.customClasses.map((customClass) => ({
    label: customClass.name,
    value: customClass.name,
  })),
);
const selectedCustomClass = computed(() =>
  props.customClasses.find(
    (customClass) => customClass.name === className.value,
  ),
);
const attributeEntries = computed(() =>
  (selectedCustomClass.value?.attributes || []).map((attribute) => ({
    ...attribute,
    key: attribute.name,
    value: attrs.value[attribute.name],
    addableButNotPresent: attrs.value[attribute.name] === undefined,
  })),
);

function suggestedButtonName(): string {
  if (originalName) return originalName;
  if (buttonType.value === 'style') {
    return styleName.value ? `style_${styleName.value}` : '';
  }
  if (!className.value) return '';
  const base = `class_${className.value}`;
  let ordinal = 1;
  while (props.existingNames.includes(`${base}_${ordinal}`)) ordinal += 1;
  return `${base}_${ordinal}`;
}

const buttonName = ref(suggestedButtonName());
const nameTouched = ref(!!originalName);
const nameRules = [
  (value: string) =>
    !!value || t('configEditor.interface.customButton.nameRequired'),
  (value: string) =>
    value === originalName ||
    !props.existingNames.includes(value) ||
    t('configEditor.interface.customButton.nameExists'),
];
const valid = computed(
  () =>
    !!buttonName.value &&
    (buttonName.value === originalName ||
      !props.existingNames.includes(buttonName.value)) &&
    (buttonType.value === 'style' ? !!styleName.value : !!className.value),
);

function resetSelection(): void {
  if (buttonType.value === 'style' && !styleName.value) {
    styleName.value = styleOptions.value[0]?.value || '';
  }
  if (buttonType.value === 'class' && !className.value) {
    className.value = classOptions.value[0]?.value || '';
  }
  if (!nameTouched.value) buttonName.value = suggestedButtonName();
  selectionChanged();
}

function setNewClass(
  value: string,
  done: (value?: string, mode?: 'add' | 'toggle' | 'add-unique') => void,
): void {
  done(value, 'add-unique');
}

function classChanged(): void {
  const allowed = new Set(
    (selectedCustomClass.value?.attributes || []).map(
      (attribute) => attribute.name,
    ),
  );
  attrs.value = Object.fromEntries(
    Object.entries(attrs.value).filter(([name]) => allowed.has(name)),
  );
  if (!nameTouched.value) buttonName.value = suggestedButtonName();
  selectionChanged();
}

function selectionChanged(): void {
  if (!nameTouched.value) buttonName.value = suggestedButtonName();
  if (descriptionTouched.value) return;
  description.value =
    buttonType.value === 'style'
      ? props.customStyles.find((style) => style.name === styleName.value)
          ?.description || ''
      : selectedCustomClass.value?.description || '';
}

function updateAttributes(_: string, value?: Record<string, string>): void {
  if (value) attrs.value = value;
}

function isSvgPathIcon(value?: string): boolean {
  return !!value && /^\s*[Mm]/.test(value);
}

function fitIcon(): void {
  if (isSvgPathIcon(icon.value)) icon.value = normalizeSvgIconPath(icon.value);
}

function save(): void {
  if (!valid.value) return;
  const actionProps: Record<string, unknown> =
    buttonType.value === 'style'
      ? {
          attributes: { 'custom-style': styleName.value },
        }
      : {
          classes: [className.value],
          attributes: { ...attrs.value },
          alternativeIndex: -1,
        };
  emit('save', {
    name: buttonName.value,
    group: 'inline',
    ...(description.value && { description: description.value }),
    ...(icon.value && { icon: icon.value }),
    visible: visible.value,
    props: actionProps,
  });
}

watch(
  () => props.button,
  () => resetSelection(),
  { immediate: true },
);
</script>

<style scoped>
.custom-inline-button-editor {
  min-width: min(40rem, 90vw);
}
</style>
