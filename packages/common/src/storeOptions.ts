/** Options describing the intent of a document storage operation. */
export interface StoreOptions {
  isCopy?: boolean;
  isRendering?: boolean;
  /** Skip adding the stored document to recent bookmarks. */
  skipBookmarks?: boolean;
}
