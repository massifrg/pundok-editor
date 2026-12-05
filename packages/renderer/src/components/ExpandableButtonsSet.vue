<template>
  <div class="expandable-button-set">
    <template v-for="button in defaultButtons" :key="button.name">
      <span class="button-slot" @click.capture="collapse(button.name, $event)">
        <slot
          name="button"
          :button="button"
          :visible="isVisible(button)"
          :collapse="() => collapse(button.name)"
        />
      </span>
      <span
        v-if="button.separatorAfter && additionalButtonsExpanded"
        class="button-separator"
      />
    </template>

    <ToolbarButton
      v-if="additionalButtonsExpanded && additionalButtonsPersistent"
      class="expand-button"
      color="primary"
      icon="close"
      :title="$t('expandableButtonsSet.collapse')"
      @click="hideAdditionalButtons"
    />
    <ToolbarButton
      v-else-if="!additionalButtonsExpanded"
      class="expand-button"
      color="primary"
      text="..."
      :title="$t('expandableButtonsSet.expand')"
      @click="showAdditionalButtons"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, toRef, watch } from 'vue';
import type { ToolbarButtonDef } from '../common';
import ToolbarButton from './ToolbarButton.vue';

export type ButtonDefinition = ToolbarButtonDef & {
  visible: boolean;
  separatorAfter?: boolean;
};

const props = defineProps<{ defaultButtons: ButtonDefinition[] }>();
const emit = defineEmits<{
  'expanded-change': [];
  'visible-buttons-change': [buttonNames: string[]];
}>();
const defaultButtons = toRef(props, 'defaultButtons');
const additionalButtonsExpanded = ref(false);
const additionalButtonsPersistent = ref(false);
const visibleAdditionalButtons = ref(new Set<string>());
const hiddenButtons = ref(new Set<string>());
let additionalButtonsTimer: ReturnType<typeof setTimeout> | undefined;

function isVisible(button: ButtonDefinition) {
  return (
    additionalButtonsExpanded.value ||
    (!hiddenButtons.value.has(button.name) &&
      (button.visible || visibleAdditionalButtons.value.has(button.name)))
  );
}

function clearAdditionalButtonsTimer() {
  if (additionalButtonsTimer) {
    clearTimeout(additionalButtonsTimer);
    additionalButtonsTimer = undefined;
  }
}

function showAdditionalButtons(event: MouseEvent) {
  clearAdditionalButtonsTimer();
  additionalButtonsPersistent.value = event.ctrlKey;
  additionalButtonsExpanded.value = true;
  if (!event.ctrlKey) {
    additionalButtonsTimer = setTimeout(() => {
      additionalButtonsExpanded.value = false;
      additionalButtonsPersistent.value = false;
      additionalButtonsTimer = undefined;
    }, 5000);
  }
}

function hideAdditionalButtons() {
  clearAdditionalButtonsTimer();
  additionalButtonsExpanded.value = false;
  additionalButtonsPersistent.value = false;
}

function collapse(buttonName: string, event?: MouseEvent) {
  clearAdditionalButtonsTimer();
  additionalButtonsExpanded.value = false;
  additionalButtonsPersistent.value = false;
  const button = defaultButtons.value.find(
    (candidate) => candidate.name === buttonName,
  );
  if (!button) return;
  if (event?.ctrlKey) {
    if (hiddenButtons.value.has(buttonName)) {
      hiddenButtons.value.delete(buttonName);
      if (!button.visible) visibleAdditionalButtons.value.add(buttonName);
    } else if (
      button.visible ||
      visibleAdditionalButtons.value.has(buttonName)
    ) {
      hiddenButtons.value.add(buttonName);
      visibleAdditionalButtons.value.delete(buttonName);
    } else {
      hiddenButtons.value.delete(buttonName);
      visibleAdditionalButtons.value.add(buttonName);
    }
    event.stopPropagation();
    emitVisibleButtonsChange();
    return;
  }
  if (hiddenButtons.value.has(buttonName)) {
    hiddenButtons.value.delete(buttonName);
    visibleAdditionalButtons.value.add(buttonName);
    emitVisibleButtonsChange();
    return;
  }
  if (button.visible || visibleAdditionalButtons.value.has(buttonName)) return;
  visibleAdditionalButtons.value.add(buttonName);
  emitVisibleButtonsChange();
}

function emitVisibleButtonsChange() {
  emit(
    'visible-buttons-change',
    defaultButtons.value
      .filter((button) => visibleAdditionalButtons.value.has(button.name))
      .map((button) => button.name),
  );
}

watch(additionalButtonsExpanded, () => emit('expanded-change'), {
  flush: 'post',
});

onBeforeUnmount(clearAdditionalButtonsTimer);
</script>

<style scoped lang="scss">
.expandable-button-set {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.2rem;
}

.button-slot {
  display: contents;
}

.expand-button {
  min-width: 1rem;
  width: 1rem;
  padding-right: 0;
  padding-left: 0;
}
</style>
