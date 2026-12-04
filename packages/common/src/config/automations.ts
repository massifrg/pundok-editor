import { PundokEditorConfig } from './editorConfiguration';
import { Capitalize } from '../capitalize';
import { ActionNameWithProps } from '../actions';
import { CustomSpan } from './customSpan';
import { NamedAndDescribed } from '../types';
import { PandocOption } from '../pandocOptions';
import { PandocFilter, PandocParameter } from '../pandoc';

/**
 * Types of automations available:
 * - `elements-selection`: selections of nodes or marks with CSS-like selectors
 * - `pandoc-filter`: apply a pandoc filter to this document or to another document and
 *     + replace the current document with the result
 *     + or append/prepend the result to the current document
 * - `search-replace`: define a search/replace operation
 */
export type AutomationType =
  /** CSS-like selection (and optional replacement with. */
  | 'elements-selection'
  /** Process the document with a Pandoc filter: the result can be prepended, appended or used as the modified document. */
  | 'pandoc-filter'
  /** Search and replace text. */
  | 'search-replace';

/**
 * Configuration of the interface of the editor
 * to ease the transformation of the document, like:
 * - selection of nodes or marks with CSS selectors;
 * - transformation of the current document with Pandoc filters;
 * - search and replace operations.
 */
export interface Automation extends NamedAndDescribed, Record<string, any> {
  type: AutomationType;
}

/**
 * Marks that can be used to select the spans of text in the document
 * that are covered by them in search/replace operations.
 * E.g. you can search for all the spans that are marked with Pandoc `Emph` Inline.
 */
export type SearchAndReplaceMark =
  | 'emph'
  | 'strong'
  | 'underline'
  | 'strikeout'
  | 'superscript'
  | 'subscript'
  | 'smallcaps'
  | 'singleQuoted'
  | 'doubleQuoted';

/** Type of Mark specs: base (`emph`, `strong`, ...), custom style, custom span. */
export type MarkSpecType = 'base' | 'style' | 'span';

export interface SearchMarkSpec {
  /** The type of MarkSpec */
  kind: MarkSpecType;
  /** The type name of the Mark: (`emph`, `strong`, ...) or `span` (with `custom-style`) or other `span`.*/
  typeName: string;
  /** Attributes of the Mark. */
  attrs?: Record<string, any>;
}

export interface SearchFilterOnMarks {
  /** The Marks that must be present. */
  present: SearchMarkSpec[];
  /** The Marks that must be absent. */
  absent: SearchMarkSpec[];
}

/**
 * Definition of predefined search/replace operations.
 * You can search exact text, regular expressions or by Mark or custom style.
 * You can replace with exact text or regexes.
 * In the replacement you can change the capitalization and/or you can add Marks,
 * custom styles, or `Span`s carrying particular classes and attributes.
 */
export interface SearchAndReplace extends Automation {
  type: 'search-replace';
  /** The exact text or regular expression to search. */
  search: string;
  /** A specification of the Marks that must be present or must be absent in the found texts. */
  filterOnMarks?: SearchFilterOnMarks;
  /** The replacement text (exact or strings with `$1`, `$2`, etc. for regular expressions). */
  replace?: string;
  /** Just search, don't replace. */
  optionSearchOnly?: boolean;
  /** Case insensitive search. */
  optionCaseInsensitive?: boolean;
  /** Search for regular expressions instead of exact text when `true`. */
  optionRegex?: boolean;
  /** Restart at the top of the document, when the search arrives to the end. */
  optionCycle?: boolean;
  /** Search for whole words. */
  optionWholeWord?: boolean;
  /** How to change capitalization on replaced text. (deprecated: replaced with actions) */
  capitalize?: Capitalize;
  /** Marks to add to replaced text. (deprecated: replaced with actions) */
  addMarks?: SearchAndReplaceMark[];
  /** Custom styles to add to replaced text. (deprecated: replaced with actions) */
  addStyles?: string[];
  /** Custom `Span` Marks to add to replaced text. (deprecated: replaced with actions) */
  addSpans?: CustomSpan[];
  /** SearchAndReplaceAction */
  actions?: ActionNameWithProps[];
}

/**
 * Definition of predefined selections of elements,
 * through CSS selectors.
 */
export interface ElementsSelection extends Automation {
  type: 'elements-selection';
  /** The CSS selector to select `Node`s or `Mark`s */
  cssSelector: string;
  /** The default tab on which to open the element attributes dialog. (TODO: to be deprecated?) */
  tab?: string;
  /** The text to replace the selected element with (use "$&" to replace the selected text). */
  replace?: string;
  /** Just search, don't replace with text. */
  optionSearchOnly?: boolean;
  /** Keep adjacent selected text nodes together. Example: "`<i>italic <b>bold</b></i>`"
   * are two text Nodes, the first with just the `Emph` Mark and the second with
   * both the `Emph` and `Strong` Marks; when the option is `true` they are kept
   * together as a single found text span.
   */
  optionMergeSameAdjacentMarks?: boolean;
  /** Actions to perform on selected elements or their replacements. */
  actions?: ActionNameWithProps[];
}

/** What to do with the result of a document transformation. */
export type WhatToDoWithResult =
  | 'replace' // replace the whole document (default)
  | 'append' // append to the document
  | 'prepend' // prepend to the blocks of the document
  | 'insert'; // insert the blocks of the document replacing a Div or Span with a certain id

/**
 * A trasformation of the whole document applying pandoc filters.
 */
export interface PandocFilterTransform extends Automation {
  type: 'pandoc-filter';
  /** Metadata to pass to the Pandoc filters. */
  metadata?: PandocParameter[];
  /** Variables to pass to the Pandoc filters. */
  variables?: PandocParameter[];
  /** The pandoc filters to be applied (in the order of the array) */
  filters: (string | PandocFilter)[];
  /** Which source to use as input. The current document if not specified. */
  sources?: string[];
  /** What to do with the output of the transformation. */
  withResult?: WhatToDoWithResult;
  /** Input format (default: json) */
  fromFormat?: string;
  /** Output format (default: json) */
  toFormat?: 'json' | 'markdown';
  /** Extra Pandoc options, each as [name, value?]. */
  pandocOptions?: PandocOption[];
}

/**
 * Returns only the automations of a configuration
 * of a certain type.
 * @param automationType
 * @param configuration
 * @returns
 */
function getAutomations(
  automationType: AutomationType,
  configuration?: PundokEditorConfig,
): Automation[] {
  return (configuration?.automations || []).filter(
    (a) => a.type === automationType,
  );
}

/**
 * Returns only the automations of a configuration
 * of type `search-replace`.
 * @param configuration
 * @returns
 */
export function getSearchAndReplaces(
  configuration?: PundokEditorConfig,
): SearchAndReplace[] {
  return getAutomations('search-replace', configuration) as SearchAndReplace[];
}

/**
 * Returns only the automations of a configuration
 * of type `elements-selection`.
 * @param configuration
 * @returns
 */
export function getElementsSelections(
  configuration?: PundokEditorConfig,
): ElementsSelection[] {
  return getAutomations(
    'elements-selection',
    configuration,
  ) as ElementsSelection[];
}

/**
 * Returns only the automations of a configuration
 * of type `pandoc-filter`.
 * @param configuration
 */
export function getPandocFilterTransforms(
  configuration?: PundokEditorConfig,
): PandocFilterTransform[] {
  return getAutomations(
    'pandoc-filter',
    configuration,
  ) as PandocFilterTransform[];
}
