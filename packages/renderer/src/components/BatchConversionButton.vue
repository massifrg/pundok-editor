<script setup lang="ts">
import { Dialog } from 'quasar';
import type { Editor } from '@tiptap/vue-3';
import BatchConversionDialog from './dialogs/BatchConversionDialog.vue';
import { setupQuasarIcons } from './helpers';

setupQuasarIcons();

const props = defineProps<{ editor: Editor }>();

function showBatchConversionDialog() {
  Dialog.create({
    component: BatchConversionDialog,
    componentProps: {
      editor: props.editor,
    },
  });
}
</script>

<template>
  <q-btn
    class="toolbar-button"
    elevation="3"
    size="xs"
    icon="batch_conversion"
    :title="$t('batchConversion.title')"
    color="grey-5"
    @click="showBatchConversionDialog"
  />
</template>
