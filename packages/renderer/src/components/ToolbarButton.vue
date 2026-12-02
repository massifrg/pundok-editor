<template>
  <q-btn class="toolbar-button" elevation="3" size="xs" :disabled="disabled"
    :text-color="textColor || 'white'" :icon="icon" :title="tooltip"
    :color="styleactive ? 'secondary' : color || 'grey-5'">
    <span class="button-text" v-if="text">{{ text }}</span>
    <slot />
  </q-btn>
</template>

<script lang="ts">
import { shortcutSuffix } from '../common';
import { setupQuasarIcons } from './helpers/quasarIcons';

export default {
  props: [
    'color',
    'textColor',
    'icon',
    'text',
    'disabled',
    'styleactive',
    'title',
    'shortcut'
  ],
  setup() {
    setupQuasarIcons();
  },
  computed: {
    tooltip() {
      return (this.title || '') + shortcutSuffix(this.shortcut)
    }
  }
};
</script>

<style lang="scss">
.button-text {
  font-size: larger;
}
</style>
