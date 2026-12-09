<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useDialogPluginComponent, useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import type { Editor } from '@tiptap/vue-3';
import type {
  Document,
  DocumentContext,
  DocumentFormat,
  FolderContents,
  InputConverter,
  OutputConverter,
  PandocFormatDescription,
} from '../../common';
import {
  documentFormatFromInputConverter,
  documentFormatFromOutputConverter,
  documentFormatFromPandocFormatDescription,
  documentFormatWithName,
  documentFormatIcon,
  getPandocFormatDescriptions,
  joinDocumentPath,
  normalizeDocumentPath,
} from '../../common';
import {
  batchConversionPreferences,
  batchConversionSessions,
  type BatchConversionSession,
} from './batchConversionSessions';
import {
  getEditorConfiguration,
  getEditorDocState,
  getEditorProject,
} from '../../schema';
import { useBackend } from '../../stores';
import { showSelectFolderDialog } from '../helpers';
import { setupQuasarIcons } from '../helpers';

setupQuasarIcons();

defineEmits([...useDialogPluginComponent.emits]);
const { dialogRef, onDialogHide, onDialogCancel } = useDialogPluginComponent();
const props = defineProps<{ editor: Editor }>();
const { t } = useI18n();
const $q = useQuasar();
const backendStore = useBackend();

function getBackend() {
  const backend = backendStore.backend;
  if (!backend) throw new Error(t('batchConversion.backendUnavailable'));
  return backend;
}

interface BatchFile {
  name: string;
  outputName: string;
}

interface ConversionProgress {
  completed: number;
  converted: number;
  total: number;
}

const configuration = computed(() => getEditorConfiguration(props.editor));
const project = computed(() => getEditorProject(props.editor));
const previousPreferences = batchConversionPreferences.value;
const inputFormats = ref<DocumentFormat[]>([]);
const outputFormats = ref<DocumentFormat[]>([]);
const inputFormat = ref<DocumentFormat>();
const outputFormat = ref<DocumentFormat>();
const showAllInputFormats = ref(false);
const showAllOutputFormats = ref(false);
const defaultDirectory = getEditorDocState(props.editor)?.workingFolder || '';
const inputDirectory = ref(
  previousPreferences?.inputDirectory || defaultDirectory,
);
const outputDirectory = ref(
  previousPreferences?.outputDirectory || defaultDirectory,
);
const inputFilenameRegex = ref(previousPreferences?.inputFilenameRegex || '');
const showInputFilenameRegex = ref(false);
const parsedInputFilenameRegex = computed(() => {
  if (!inputFilenameRegex.value)
    return { valid: true, expression: undefined as RegExp | undefined };
  try {
    return {
      valid: true,
      expression: new RegExp(inputFilenameRegex.value),
    };
  } catch {
    return { valid: false, expression: undefined };
  }
});
const inputContents = ref<FolderContents>();
const outputNames = ref<string[]>([]);
const selectedInputNames = ref<string[]>([]);
const overwriteNames = ref<string[]>([]);
const inputDirectoryReady = ref(false);
const outputDirectoryReady = ref(false);
const loadingInput = ref(false);
const loadingOutput = ref(false);
const running = ref(false);
const stopRequested = ref(false);
const stopped = ref(false);
const progress = ref<ConversionProgress>();
const failures = ref<string[]>([]);
const skippedExisting = ref(0);

function extensionsFor(format?: DocumentFormat): string[] {
  if (!format) return [];
  if (format.ftype === 'output-converter') {
    const converter = format as OutputConverter;
    return converter.extension
      ? [converter.extension]
      : format.extensions || [];
  }
  return format.extensions || [];
}

function extensionMatches(filename: string, extensions: string[]): boolean {
  return extensions.some((extension) => {
    const normalized = extension.replace(/^\./, '');
    return (
      normalized.length > 0 &&
      filename
        .toLocaleLowerCase()
        .endsWith(`.${normalized.toLocaleLowerCase()}`)
    );
  });
}

function outputFilename(filename: string): string {
  const inputExtension = extensionsFor(inputFormat.value).find((extension) =>
    extensionMatches(filename, [extension]),
  );
  const stem = inputExtension
    ? filename.slice(0, -(inputExtension.replace(/^\./, '').length + 1))
    : filename;
  const outputExtension =
    extensionsFor(outputFormat.value)[0] || inputExtension;
  if (!outputExtension) return filename;
  return `${stem}.${outputExtension.replace(/^\./, '')}`;
}

function isSameInputOutputFile(file: BatchFile): boolean {
  const inputPath = joinDocumentPath(inputDirectory.value, file.name);
  const outputPath = joinDocumentPath(outputDirectory.value, file.outputName);
  return normalizeDocumentPath(inputPath) === normalizeDocumentPath(outputPath);
}

const files = computed<BatchFile[]>(() => {
  if (!inputFormat.value) return [];
  const documents: Document[] = inputContents.value?.documents || [];
  const extensions = extensionsFor(inputFormat.value);
  const regex = parsedInputFilenameRegex.value.expression;
  return documents
    .filter((document) => {
      const matchesFormat =
        extensions.length === 0 || extensionMatches(document.name, extensions);
      return matchesFormat && (!regex || regex.test(document.name));
    })
    .map((document) => ({
      name: document.name,
      outputName: outputFilename(document.name),
    }));
});

const existingOutputNames = computed(() => new Set(outputNames.value));
const selectableFiles = computed(() => files.value);
const selectedFiles = computed(() =>
  files.value.filter((file) => selectedInputNames.value.includes(file.name)),
);
const conversionFiles = computed(() =>
  selectedFiles.value.filter(
    (file) =>
      !isSameInputOutputFile(file) &&
      (!existingOutputNames.value.has(file.outputName) ||
        overwriteNames.value.includes(file.outputName)),
  ),
);
const canStart = computed(
  () =>
    !!inputDirectory.value &&
    !!outputDirectory.value &&
    !!inputFormat.value &&
    !!outputFormat.value &&
    !!backendStore.backend &&
    inputDirectoryReady.value &&
    outputDirectoryReady.value &&
    conversionFiles.value.length > 0 &&
    selectedFiles.value.length > 0 &&
    !loadingInput.value &&
    !loadingOutput.value &&
    !running.value,
);

function formatName(format?: DocumentFormat): string {
  if (!format) return t('batchConversion.chooseFormat');
  return `${format.name || ''}${format.source && format.source !== 'pandoc' ? ` [${format.source}]` : ''}`;
}

function formatIcon(format?: DocumentFormat): string {
  return (
    documentFormatIcon(format) ||
    (format?.ftype === 'input-converter'
      ? 'input_converter'
      : format?.ftype === 'output-converter'
        ? 'output_converter'
        : 'document_question')
  );
}

function formatExtensions(format?: DocumentFormat): string {
  return extensionsFor(format)
    .map((extension) => `*.${extension}`)
    .join(', ');
}

function matchingFormat(
  preferred: string | DocumentFormat | undefined,
  direction: 'input' | 'output',
  formats: DocumentFormat[],
): DocumentFormat | undefined {
  if (!preferred) return undefined;
  const resolved =
    typeof preferred === 'string'
      ? documentFormatWithName(preferred, direction, configuration.value)
      : preferred;
  if (!resolved) return undefined;
  return formats.find(
    (format) =>
      format.ftype === resolved.ftype &&
      format.name === resolved.name &&
      (typeof preferred === 'string' || format.source === resolved.source),
  );
}

function overwriteTooltip(file: BatchFile): string | undefined {
  if (isSameInputOutputFile(file))
    return t('batchConversion.sameInputOutputFile');
  if (!existingOutputNames.value.has(file.outputName))
    return t('batchConversion.conversionOf', {
      outputFile: file.outputName,
      inputFile: file.name,
    });
  const key = overwriteNames.value.includes(file.outputName)
    ? 'batchConversion.willBeOverwritten'
    : 'batchConversion.wouldBeOverwritten';
  return t(key, { filename: file.outputName });
}

function isMainFormat(format: DocumentFormat): boolean {
  if (format.ftype !== 'format') return true;
  const pandocFormat = format as PandocFormatDescription;
  return (
    (pandocFormat.priority || 0) >= 1 ||
    (configuration.value?.mainFormats || []).includes(pandocFormat.name || '')
  );
}

const visibleInputFormats = computed(() =>
  inputFormats.value.filter(
    (format) => showAllInputFormats.value || isMainFormat(format),
  ),
);
const visibleOutputFormats = computed(() =>
  outputFormats.value.filter(
    (format) => showAllOutputFormats.value || isMainFormat(format),
  ),
);

function setFormat(direction: 'input' | 'output', format: DocumentFormat) {
  if (direction === 'input') inputFormat.value = format;
  else outputFormat.value = format;
}

function toggleInput(name: string, checked: boolean) {
  selectedInputNames.value = checked
    ? [...new Set([...selectedInputNames.value, name])]
    : selectedInputNames.value.filter((selected) => selected !== name);
}

function toggleOverwrite(name: string, checked: boolean) {
  overwriteNames.value = checked
    ? [...new Set([...overwriteNames.value, name])]
    : overwriteNames.value.filter((selected) => selected !== name);
}

function selectAllInputs() {
  const allSelected = files.value.every((file) =>
    selectedInputNames.value.includes(file.name),
  );
  selectedInputNames.value = allSelected
    ? []
    : files.value.map((file) => file.name);
}

function overwriteAllExisting() {
  const existing = selectedFiles.value
    .filter((file) => !isSameInputOutputFile(file))
    .map((file) => file.outputName)
    .filter((name) => existingOutputNames.value.has(name));
  const allOverwritten = existing.every((name) =>
    overwriteNames.value.includes(name),
  );
  overwriteNames.value = allOverwritten ? [] : existing;
}

function chooseDirectory(direction: 'input' | 'output') {
  const currentDirectory =
    direction === 'input' ? inputDirectory.value : outputDirectory.value;
  showSelectFolderDialog({
    editor: props.editor,
    options: {
      startFolder: currentDirectory || undefined,
      prompt: t(
        direction === 'input'
          ? 'batchConversion.chooseInputDirectory'
          : 'batchConversion.chooseOutputDirectory',
      ),
    },
    callback: (context: DocumentContext) => {
      if (!context.path) return;
      if (direction === 'input') {
        if (inputDirectory.value === context.path) return;
        inputDirectory.value = context.path;
        selectedInputNames.value = [];
        void loadInputDirectory();
      } else {
        if (outputDirectory.value === context.path) return;
        outputDirectory.value = context.path;
        overwriteNames.value = [];
        void loadOutputDirectory();
      }
    },
  });
}

async function loadInputDirectory() {
  const path = inputDirectory.value;
  inputContents.value = undefined;
  inputDirectoryReady.value = false;
  if (!path) return;
  loadingInput.value = true;
  try {
    const contents = await getBackend().getFolderContents({ path });
    if (path === inputDirectory.value) {
      inputContents.value = contents;
      inputDirectoryReady.value = true;
    }
  } catch (error) {
    if (path === inputDirectory.value) {
      $q.notify({
        type: 'negative',
        message: t('batchConversion.directoryError', {
          path,
          error: String(error),
        }),
      });
    }
  } finally {
    if (path === inputDirectory.value) loadingInput.value = false;
  }
}

async function loadOutputDirectory() {
  const path = outputDirectory.value;
  outputNames.value = [];
  outputDirectoryReady.value = false;
  if (!path) return;
  loadingOutput.value = true;
  try {
    const contents = await getBackend().getFolderContents({ path });
    if (path === outputDirectory.value) {
      outputNames.value = contents.documents.map((document) => document.name);
      outputDirectoryReady.value = true;
    }
  } catch (error) {
    if (path === outputDirectory.value) {
      $q.notify({
        type: 'negative',
        message: t('batchConversion.directoryError', {
          path,
          error: String(error),
        }),
      });
    }
  } finally {
    if (path === outputDirectory.value) loadingOutput.value = false;
  }
}

function rememberSession() {
  if (!inputFormat.value || !outputFormat.value) return;
  const session: BatchConversionSession = {
    inputDirectory: inputDirectory.value,
    outputDirectory: outputDirectory.value,
    inputFormat: inputFormat.value,
    outputFormat: outputFormat.value,
    selectedInputNames: [...selectedInputNames.value],
    overwriteNames: [...overwriteNames.value],
    label: `${new Date().toLocaleString()}: ${formatName(inputFormat.value)} → ${formatName(outputFormat.value)}`,
  };
  batchConversionSessions.value.unshift(session);
}

function rememberPreferences() {
  batchConversionPreferences.value = {
    inputDirectory: inputDirectory.value,
    outputDirectory: outputDirectory.value,
    inputFilenameRegex: inputFilenameRegex.value,
    inputFormat:
      inputFormat.value || batchConversionPreferences.value?.inputFormat,
    outputFormat:
      outputFormat.value || batchConversionPreferences.value?.outputFormat,
  };
}

function handleDialogHide() {
  rememberPreferences();
  onDialogHide();
}

async function recallSession(session: BatchConversionSession) {
  inputDirectory.value = session.inputDirectory;
  outputDirectory.value = session.outputDirectory;
  inputFormat.value = matchingFormat(
    session.inputFormat,
    'input',
    inputFormats.value,
  );
  outputFormat.value = matchingFormat(
    session.outputFormat,
    'output',
    outputFormats.value,
  );
  await Promise.all([loadInputDirectory(), loadOutputDirectory()]);
  selectedInputNames.value = session.selectedInputNames.filter((name) =>
    files.value.some((file) => file.name === name),
  );
  overwriteNames.value = session.overwriteNames.filter((name) =>
    existingOutputNames.value.has(name),
  );
}

async function startBatchConversion() {
  if (!canStart.value || !inputFormat.value || !outputFormat.value) return;
  rememberSession();
  running.value = true;
  stopRequested.value = false;
  stopped.value = false;
  failures.value = [];
  skippedExisting.value = selectedFiles.value.filter(
    (file) =>
      !isSameInputOutputFile(file) &&
      existingOutputNames.value.has(file.outputName) &&
      !overwriteNames.value.includes(file.outputName),
  ).length;
  progress.value = {
    completed: 0,
    converted: 0,
    total: conversionFiles.value.length,
  };
  for (const file of conversionFiles.value) {
    if (stopRequested.value) {
      stopped.value = true;
      break;
    }
    try {
      const document = await getBackend().open({
        path: joinDocumentPath(inputDirectory.value, file.name),
        documentFormat: inputFormat.value,
        configurationName: configuration.value?.name,
        project: project.value,
        skipBookmarks: true,
      });
      const response = await getBackend().save(
        {
          ...document,
          path: joinDocumentPath(outputDirectory.value, file.outputName),
          documentFormat:
            outputFormat.value.ftype === 'output-converter'
              ? {
                  ...outputFormat.value,
                  resultFile: undefined,
                  openResult: undefined,
                }
              : outputFormat.value,
          configurationName: configuration.value?.name,
          project: project.value || document.project,
        },
        {
          skipBookmarks: true,
        },
      );
      if (response.error) throw new Error(String(response.error));
      progress.value.converted++;
      outputNames.value = [...new Set([...outputNames.value, file.outputName])];
    } catch (error) {
      failures.value.push(`${file.name}: ${String(error)}`);
    } finally {
      progress.value.completed++;
    }
  }
  if (stopRequested.value && progress.value.completed < progress.value.total)
    stopped.value = true;
  running.value = false;
}

onMounted(async () => {
  void loadInputDirectory();
  void loadOutputDirectory();
  let inputNames: unknown[];
  let outputNames: unknown[];
  try {
    [inputNames, outputNames] = await Promise.all([
      getBackend().pandocFeature('input-formats'),
      getBackend().pandocFeature('output-formats'),
    ]);
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: t('batchConversion.backendUnavailable'),
      caption: String(error),
    });
    return;
  }
  const pandocFormats = getPandocFormatDescriptions(
    inputNames as string[],
    outputNames as string[],
  );
  const source = configuration.value?.name;
  const configuredInputs = (configuration.value?.inputConverters || []).map(
    (converter: InputConverter) =>
      documentFormatFromInputConverter(converter, source),
  );
  const configuredOutputs = (configuration.value?.outputConverters || [])
    .filter((converter: OutputConverter) => !converter.longRendering)
    .map((converter: OutputConverter) =>
      documentFormatFromOutputConverter(converter, source),
    );
  inputFormats.value = [
    ...configuredInputs,
    ...pandocFormats
      .filter((format: PandocFormatDescription) => format.input)
      .map(documentFormatFromPandocFormatDescription),
  ];
  outputFormats.value = [
    ...configuredOutputs,
    ...pandocFormats
      .filter((format: PandocFormatDescription) => format.output)
      .map(documentFormatFromPandocFormatDescription),
  ];
  const defaultInput = configuration.value?.inputConverters?.find(
    (converter) => converter.default,
  );
  const defaultOutput = configuration.value?.outputConverters?.find(
    (converter) => converter.default && !converter.longRendering,
  );
  inputFormat.value =
    matchingFormat(
      previousPreferences?.inputFormat,
      'input',
      inputFormats.value,
    ) ||
    (defaultInput
      ? documentFormatFromInputConverter(defaultInput, source)
      : inputFormats.value.find(
          (format) => format.name === configuration.value?.workingFormat,
        ));
  outputFormat.value =
    matchingFormat(
      previousPreferences?.outputFormat,
      'output',
      outputFormats.value,
    ) ||
    (defaultOutput
      ? documentFormatFromOutputConverter(defaultOutput, source)
      : outputFormats.value.find(
          (format) => format.name === configuration.value?.copyFormat,
        ));
});

watch(files, (availableFiles) => {
  const availableNames = new Set(availableFiles.map((file) => file.name));
  selectedInputNames.value = selectedInputNames.value.filter((name) =>
    availableNames.has(name),
  );
});
</script>

<template>
  <q-dialog ref="dialogRef" persistent full-width @hide="handleDialogHide">
    <q-card class="batch-conversion-dialog">
      <q-card-section class="text-h6 q-pb-sm">
        {{ $t('batchConversion.title') }}
      </q-card-section>

      <q-card-section
        class="row no-wrap q-col-gutter-md batch-conversion-panes"
      >
        <section class="col column batch-conversion-pane">
          <div class="row items-center q-gutter-sm">
            <q-btn
              dense
              color="primary"
              icon="folder"
              :disable="running"
              :title="$t('batchConversion.chooseInputDirectory')"
              @click="chooseDirectory('input')"
            />
            <div class="ellipsis col" :title="inputDirectory">
              {{ inputDirectory || $t('batchConversion.noDirectory') }}
            </div>
            <q-btn
              dense
              flat
              :icon="inputFilenameRegex ? 'filter_menu' : 'filter_menu_outline'"
              :title="
                inputFilenameRegex
                  ? $t('batchConversion.filterWithRegex', {
                      regex: inputFilenameRegex,
                    })
                  : $t('batchConversion.filterInputFiles')
              "
              :aria-label="$t('batchConversion.filterInputFiles')"
              :disable="running"
              @click="showInputFilenameRegex = !showInputFilenameRegex"
            />
          </div>
          <q-input
            v-if="showInputFilenameRegex"
            v-model="inputFilenameRegex"
            class="q-mt-sm"
            outlined
            dense
            :label="$t('batchConversion.filterInputFiles')"
            :disable="running"
            :input-class="
              parsedInputFilenameRegex.valid ? undefined : 'text-negative'
            "
          >
            <template #append>
              <q-btn
                v-if="inputFilenameRegex"
                dense
                flat
                round
                icon="close"
                :title="$t('batchConversion.clearFilenameFilter')"
                :aria-label="$t('batchConversion.clearFilenameFilter')"
                :disable="running"
                @click.stop="inputFilenameRegex = ''"
              />
            </template>
          </q-input>
          <div class="row items-center q-gutter-sm q-mt-sm">
            <q-btn-dropdown
              class="self-start"
              no-caps
              auto-close
              :disable="running"
              :label="formatName(inputFormat)"
              :icon="formatIcon(inputFormat)"
            >
              <q-list style="max-height: 45vh; overflow-y: auto">
                <q-item
                  v-for="format in visibleInputFormats"
                  :key="`${format.ftype}:${format.name}`"
                  clickable
                  dense
                  :title="format.description"
                  @click="setFormat('input', format)"
                >
                  <q-item-section avatar
                    ><q-icon :name="formatIcon(format)"
                  /></q-item-section>
                  <q-item-section>{{ formatName(format) }}</q-item-section>
                  <q-item-section side>{{
                    formatExtensions(format)
                  }}</q-item-section>
                </q-item>
              </q-list>
            </q-btn-dropdown>
            <q-toggle
              v-model="showAllInputFormats"
              :disable="running"
              :title="$t('fileDialog.toggles.showAllFormats')"
              :label="$t('fileDialog.labels.showAllFormats')"
            />
          </div>
          <div class="row items-center q-mt-sm">
            <div class="text-caption">
              {{ $t('batchConversion.inputFiles', { count: files.length }) }}
            </div>
            <q-space />
            <q-btn
              flat
              dense
              size="sm"
              icon="select_all"
              :label="$t('batchConversion.selectAll')"
              :disable="files.length === 0 || running"
              @click="selectAllInputs"
            />
          </div>
          <q-scroll-area class="col batch-conversion-file-list" :visible="true">
            <q-list dense separator>
              <q-item v-for="file in selectableFiles" :key="file.name">
                <q-item-section side>
                  <q-checkbox
                    :model-value="selectedInputNames.includes(file.name)"
                    :disable="running"
                    @update:model-value="toggleInput(file.name, !!$event)"
                  />
                </q-item-section>
                <q-item-section>{{ file.name }}</q-item-section>
              </q-item>
              <q-item v-if="loadingInput"
                ><q-item-section>{{
                  $t('batchConversion.loading')
                }}</q-item-section></q-item
              >
              <q-item v-else-if="files.length === 0">
                <q-item-section>{{
                  $t('batchConversion.noMatchingFiles')
                }}</q-item-section>
              </q-item>
            </q-list>
          </q-scroll-area>
        </section>

        <q-separator vertical />

        <section class="col column batch-conversion-pane">
          <div class="row items-center q-gutter-sm">
            <q-btn
              dense
              color="primary"
              icon="folder"
              :disable="running"
              :title="$t('batchConversion.chooseOutputDirectory')"
              @click="chooseDirectory('output')"
            />
            <div class="ellipsis col" :title="outputDirectory">
              {{ outputDirectory || $t('batchConversion.noDirectory') }}
            </div>
          </div>
          <div class="row items-center q-gutter-sm q-mt-sm">
            <q-btn-dropdown
              class="self-start"
              no-caps
              auto-close
              :disable="running"
              :label="formatName(outputFormat)"
              :icon="formatIcon(outputFormat)"
            >
              <q-list style="max-height: 45vh; overflow-y: auto">
                <q-item
                  v-for="format in visibleOutputFormats"
                  :key="`${format.ftype}:${format.name}`"
                  clickable
                  dense
                  :title="format.description"
                  @click="setFormat('output', format)"
                >
                  <q-item-section avatar
                    ><q-icon :name="formatIcon(format)"
                  /></q-item-section>
                  <q-item-section>{{ formatName(format) }}</q-item-section>
                  <q-item-section side>{{
                    formatExtensions(format)
                  }}</q-item-section>
                </q-item>
              </q-list>
            </q-btn-dropdown>
            <q-toggle
              v-model="showAllOutputFormats"
              :disable="running"
              :title="$t('fileDialog.toggles.showAllFormats')"
              :label="$t('fileDialog.labels.showAllFormats')"
            />
          </div>
          <div class="row items-center q-mt-sm">
            <div class="text-caption">
              {{ $t('batchConversion.outputFiles') }}
            </div>
            <q-space />
            <q-btn
              flat
              dense
              size="sm"
              icon="checkbox_multiple_marked"
              :label="$t('batchConversion.overwriteAll')"
              :disable="
                running ||
                !selectedFiles.some(
                  (file) =>
                    !isSameInputOutputFile(file) &&
                    existingOutputNames.has(file.outputName),
                )
              "
              @click="overwriteAllExisting"
            />
          </div>
          <q-scroll-area class="col batch-conversion-file-list" :visible="true">
            <q-list dense separator>
              <q-item
                v-for="file in selectedFiles"
                :key="`${file.name}:${file.outputName}`"
                :title="overwriteTooltip(file)"
              >
                <q-item-section side>
                  <q-checkbox
                    v-if="
                      existingOutputNames.has(file.outputName) &&
                      !isSameInputOutputFile(file)
                    "
                    :model-value="overwriteNames.includes(file.outputName)"
                    :disable="running"
                    @update:model-value="
                      toggleOverwrite(file.outputName, !!$event)
                    "
                  />
                  <q-icon
                    v-else-if="isSameInputOutputFile(file)"
                    name="cancel"
                    color="negative"
                  />
                </q-item-section>
                <q-item-section
                  :class="{
                    'text-negative': existingOutputNames.has(file.outputName),
                  }"
                >
                  {{ file.outputName }}
                </q-item-section>
              </q-item>
              <q-item v-if="loadingOutput"
                ><q-item-section>{{
                  $t('batchConversion.loading')
                }}</q-item-section></q-item
              >
              <q-item v-else-if="selectedFiles.length === 0">
                <q-item-section>{{
                  files.length === 0
                    ? $t('batchConversion.noInputFiles')
                    : $t('batchConversion.noSelectedFiles')
                }}</q-item-section>
              </q-item>
            </q-list>
          </q-scroll-area>
        </section>
      </q-card-section>

      <q-card-section v-if="progress" class="q-pt-none">
        <div class="row items-center q-mb-xs">
          <span>{{
            $t('batchConversion.progress', {
              completed: progress.completed,
              total: progress.total,
              converted: progress.converted,
            })
          }}</span>
          <q-space />
          <span v-if="skippedExisting">{{
            $t('batchConversion.skippedExisting', { count: skippedExisting })
          }}</span>
        </div>
        <q-linear-progress
          :value="progress.total ? progress.completed / progress.total : 1"
          color="primary"
        />
        <q-banner
          v-if="failures.length"
          dense
          class="bg-red-1 text-negative q-mt-sm"
        >
          <div>
            {{ $t('batchConversion.failed', { count: failures.length }) }}
          </div>
          <div v-for="failure in failures" :key="failure">{{ failure }}</div>
        </q-banner>
      </q-card-section>

      <q-card-actions align="between">
        <q-btn-dropdown
          flat
          no-caps
          auto-close
          :label="$t('batchConversion.previousSelections')"
          :disable="batchConversionSessions.length === 0 || running"
        >
          <q-list>
            <q-item
              v-for="(session, index) in batchConversionSessions"
              :key="`${session.label}:${index}`"
              clickable
              @click="recallSession(session)"
            >
              <q-item-section>{{ session.label }}</q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>
        <q-space />
        <q-btn
          v-if="!running"
          flat
          :label="
            $t(progress ? 'batchConversion.close' : 'fileDialog.buttons.cancel')
          "
          @click="onDialogCancel"
        />
        <q-btn
          v-else
          flat
          color="negative"
          :label="$t('batchConversion.stop')"
          :disable="stopRequested"
          @click="stopRequested = true"
        />
        <q-btn
          color="primary"
          :label="$t('batchConversion.start')"
          :disable="!canStart"
          :loading="running"
          @click="startBatchConversion"
        />
      </q-card-actions>
      <q-card-section v-if="stopped" class="q-pt-none text-warning">
        {{ $t('batchConversion.stopped') }}
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<style scoped lang="sass">
.batch-conversion-dialog
  width: 90vw
  max-width: 1200px
  max-height: 90vh
  display: flex
  flex-direction: column

.batch-conversion-panes
  height: 58vh
  min-height: 260px

.batch-conversion-pane
  min-width: 0

.batch-conversion-file-list
  min-height: 0
</style>
