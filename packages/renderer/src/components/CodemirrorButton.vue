<template>
  <ToolbarButton :icon="icon || 'markdown'" :title="$t('toolbarButtons.markdown')" @click="editorVisible = true">
    <q-dialog v-model="editorVisible" full-width full-height no-esc-dismiss>
      <q-card>
        <q-card-section>
          <codemirror v-model="content" placeholder="Code goes here..." :autofocus="true" :indent-with-tab="true"
            :tab-size="2" :extensions="extensions" :style="{ height: editorHeight }" @ready="handleReady"
            @change="log('change', $event)" @focus="log('focus', $event)" @blur="log('blur', $event)" />
        </q-card-section>
        <q-card-actions>
          <q-space />
          <q-btn label="ok" @click="commitThenClose()" />
          <q-btn label="cancel" @click="editorVisible = false" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </ToolbarButton>
</template>

<script lang="ts">
import {
  defineAsyncComponent,
  defineComponent,
  ref,
  shallowRef,
  toRaw
} from 'vue';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import ToolbarButton from './ToolbarButton.vue';
import { mapState } from 'pinia';
import { useBackend } from '../stores';
import { getDocAsJsonString, getDocState } from '../schema/helpers';
import {
  ACTION_BACKEND_FEEDBACK,
  ACTION_SET_CONTENT,
  setActionCommand,
} from '../actions';
import { BackendFeedbackActionProps, FeedbackMessage, SetContentActionProps } from '../common';
import { setupQuasarIcons } from './helpers/quasarIcons';

export default defineComponent({
  props: ['editor', 'icon'],
  components: {
    "Codemirror": defineAsyncComponent(() => import('vue-codemirror').then(m => m.Codemirror)),
    ToolbarButton,
  },
  setup() {
    setupQuasarIcons();
    const editorVisible = ref(false);
    const content = ref(`markdown code`);
    const extensions = [markdown(), oneDark, EditorView.lineWrapping];

    // Codemirror EditorView instance ref
    const view = shallowRef();
    const handleReady = (payload: { view: EditorView }) => {
      view.value = payload.view;
    };

    // Status is available at all times via Codemirror EditorView
    const getCodemirrorStates = () => {
      const state: EditorState = view.value.state;
      const ranges = state.selection.ranges;
      const selected = ranges.reduce(
        (r, range) => r + range.to - range.from,
        0,
      );
      const cursor = ranges[0].anchor;
      const length = state.doc.length;
      const lines = state.doc.lines;
      // more state info ...
      // return ...
    };

    return {
      editorVisible,
      editorHeight: ref('85vh'),
      content,
      extensions,
      handleReady,
      log: (what: string, e: any) => { },
      // log: console.log,
    };
  },
  computed: {
    ...mapState(useBackend, ['backend']),
  },
  watch: {
    async editorVisible(newValue) {
      const state = this.editor.state;
      if (newValue && state) {
        const docState = getDocState(state);
        const json = getDocAsJsonString(state, {
          noteStyles: docState?.configuration?.noteStyles,
        });
        // console.log(json);
        try {
          const transformed = await this.backend?.transformPandocJson(
            {
              content: json,
              project: docState?.project,
              configurationName: docState?.configuration?.name,
            },
            {
              filters: [],
              name: 'Convert JSON to Markdown',
              type: 'pandoc-filter',
              fromFormat: 'json',
              toFormat: 'markdown',
              pandocOptions: [
                ['wrap', 'none'],
                ['s'],
              ],
            },
          );
          if (transformed)
            this.content = transformed;
        } catch (err: any) {
          console.log(err);
          const feedback: FeedbackMessage = {
            type: 'error',
            message: err.toString(),
          };
          setActionCommand(state, ACTION_BACKEND_FEEDBACK, { feedback } as BackendFeedbackActionProps);
          this.editorVisible = false;
        }
      }
    },
  },
  methods: {
    async commitThenClose() {
      const state = this.editor.state;
      if (state) {
        const docState = getDocState(state);
        const content = await this.backend?.transformPandocJson(
          {
            content: toRaw(this.content),
            project: docState?.project,
            configurationName: docState?.configuration?.name,
          },
          {
            filters: [],
            name: 'Convert Markdown to JSON',
            type: 'pandoc-filter',
            fromFormat: 'markdown',
            toFormat: 'json',
            pandocOptions: [['s']],
          },
        );
        // console.log(content);
        setActionCommand(
          state,
          ACTION_SET_CONTENT,
          { content } as SetContentActionProps
        );
        this.editorVisible = false;
      }
    },
  },
});
</script>
