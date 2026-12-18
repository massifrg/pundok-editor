import { ref } from 'vue';
import type { DocumentFormat, PandocFilterTransform } from '../../common';

export interface BatchConversionPreferences {
  inputDirectory: string;
  outputDirectory: string;
  inputFilenameRegex?: string;
  inputFormat?: string | DocumentFormat;
  outputFormat?: string | DocumentFormat;
}

export interface BatchSession {
  type: 'conversion' | 'transformation';
  inputDirectory: string;
  inputFilenameRegex?: string;
  inputFormat?: string | DocumentFormat;
  selectedInputNames: string[];
  label: string;
}

export interface BatchConversionSession extends BatchSession {
  type: 'conversion';
  outputDirectory: string;
  outputFormat?: string | DocumentFormat;
  overwriteNames: string[];
}

export interface BatchTransformationSession extends BatchSession {
  type: 'transformation';
  transformation: PandocFilterTransform;
}

export type BatchSessionHistoryItem =
  BatchConversionSession | BatchTransformationSession;

export const batchSessions = ref<BatchSessionHistoryItem[]>([]);
export const batchConversionPreferences = ref<BatchConversionPreferences>();
