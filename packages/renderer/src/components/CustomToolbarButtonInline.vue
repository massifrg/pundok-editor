<template>
  <ToolbarButton
    :icon="button.icon || mdiTagText"
    :title="button.description || button.name"
    :styleactive="isActive"
    @click="apply"
  />
</template>

<script setup lang="ts">
import { mdiTagText } from '@mdi/js';
import type { Editor } from '@tiptap/vue-3';
import type { Mark } from '@tiptap/pm/model';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import {
  MARK_NAME_SPAN,
  type SetSpanActionProps,
} from '../common';
import { ACTION_SET_SPAN } from '../actions';
import { getTextMarkRangesBetween } from '../schema';
import type { ToolbarButtonDefinition } from './toolbarButtonDefinitions';
import ToolbarButton from './ToolbarButton.vue';

const props = defineProps<{
  editor: Editor;
  button: ToolbarButtonDefinition;
}>();
const emit = defineEmits<{
  click: [];
}>();

const editorRevision = ref(0);
const actionProps = computed<SetSpanActionProps>(() => {
  const storedProps = props.button.props || {};
  return {
    classes: [],
    alternativeIndex: -1,
    ...storedProps,
    attrs:
      (storedProps.attributes as Record<string, string> | undefined) ||
      (storedProps.attrs as Record<string, string> | undefined) ||
      {},
  } as SetSpanActionProps;
});
const spanAttrs = computed(() => ({
  classes: actionProps.value.classes,
  kv: actionProps.value.attrs,
}));
const isActive = computed(() => {
  void editorRevision.value;
  if (props.editor.isActive(MARK_NAME_SPAN, spanAttrs.value)) return true;
  if (!props.editor.isActive(MARK_NAME_SPAN)) return false;

  const { selection, storedMarks } = props.editor.state;
  const marks: readonly Mark[] = selection.empty
    ? storedMarks || selection.$from.marks()
    : getTextMarkRangesBetween(
        selection.from,
        selection.to,
        props.editor.state.doc,
      ).map(({ mark }) => mark);
  const spanMarks = marks.filter(
    (mark) => mark.type.name === MARK_NAME_SPAN,
  );
  return (
    spanMarks.length > 0 &&
    spanMarks.every(
      (mark) =>
        spanAttrs.value.classes.every((className) =>
          (mark.attrs.classes || []).includes(className),
        ) &&
        Object.entries(spanAttrs.value.kv).every(
          ([name, value]) => (mark.attrs.kv || {})[name] === value,
        ),
    )
  );
});

function editorUpdated(): void {
  editorRevision.value += 1;
}

watch(
  () => props.editor,
  (editor, oldEditor) => {
    oldEditor?.off('transaction', editorUpdated);
    editor.on('transaction', editorUpdated);
    editorUpdated();
  },
  { immediate: true },
);

onBeforeUnmount(() => props.editor.off('transaction', editorUpdated));

function apply(): void {
  props.editor
    .chain()
    .focus()
    .applyActions([
      { name: ACTION_SET_SPAN.name, props: actionProps.value },
    ])
    .run();
  emit('click');
}
</script>
