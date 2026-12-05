export function localizedShortcut(
  shortcut: string | undefined,
  t: (key: string) => string,
  te: (key: string) => boolean,
): string {
  return (
    shortcut?.replace(/[^ /-]+/g, (part) => {
      const translationKey = `keyboardShortcuts.keys.${part}`;
      return te(translationKey) ? t(translationKey) : part;
    }) || ''
  );
}
