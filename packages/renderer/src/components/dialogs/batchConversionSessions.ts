import { ref } from 'vue';
import type { DocumentFormat } from '../../common';

export interface BatchConversionSession {
  inputDirectory: string;
  outputDirectory: string;
  inputFormat: DocumentFormat;
  outputFormat: DocumentFormat;
  selectedInputNames: string[];
  overwriteNames: string[];
  label: string;
}

export const batchConversionSessions = ref<BatchConversionSession[]>([]);
