<template>
  <q-btn class="toolbar-button" elevation="3" size="xs" :disabled="disabled"
    :text-color="textColor || 'white'" :icon="icon" :title="tooltip"
    :color="styleactive ? 'secondary' : color || 'grey-5'">
    <span class="button-text" v-if="text">{{ text }}</span>
    <slot />
  </q-btn>
</template>

<script lang="ts">
import { useI18n } from 'vue-i18n';
import { localizedShortcut, setupQuasarIcons } from './helpers';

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
    const { t, te } = useI18n();
    return { t, te };
  },
  computed: {
    localizedShortcut() {
      return localizedShortcut(this.shortcut, this.t, this.te);
    },
    tooltip() {
      return (this.title || '') +
        (this.localizedShortcut ? ` – [${this.localizedShortcut}]` : '');
    }
  }
};
</script>

<style lang="scss">
.button-text {
  font-size: larger;
}
</style>
