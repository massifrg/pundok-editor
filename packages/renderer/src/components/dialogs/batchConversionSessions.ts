import { ref } from 'vue';
import type { DocumentFormat } from '../../common';

export interface BatchConversionPreferences {
  inputDirectory: string;
  outputDirectory: string;
  inputFilenameRegex?: string;
  inputFormat?: string | DocumentFormat;
  outputFormat?: string | DocumentFormat;
}

export interface BatchConversionSession extends BatchConversionPreferences {
  selectedInputNames: string[];
  overwriteNames: string[];
  label: string;
}

export const batchConversionSessions = ref<BatchConversionSession[]>([]);
export const batchConversionPreferences = ref<BatchConversionPreferences>();
