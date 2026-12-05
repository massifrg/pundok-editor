# Pundok Editor 0.19.0

This release includes the changes made since version 0.17.0, including those
from version 0.18.1 and subsequent updates.

## Toolbar and interface customization

- Reorganized the menubar into semantically grouped, expandable button sets,
  that should make the editor usable also with smaller windows or resolutions.
- Shortcut hints in button tooltips.
- Toolbar button visibility can be customized and saved with the editor
  configuration. Use `Ctrl`-click on a button to toggle its visibility; hidden
  buttons can also be accessed from the expandable button set.
- The interface configuration editor now manages toolbar buttons and their
  visibility.
- Added custom inline toolbar buttons that apply configured custom styles or
  classes, with optional attributes and custom icons.
- Custom inline buttons can be reordered by dragging them in the interface
  configuration editor.
- Added `Ctrl-T` to show or hide Table Tools.

## Search and replace

- Search and replace now has clearer `Ctrl-F` and `Ctrl-H` behavior: `Ctrl-F`
  opens search-only mode, while `Ctrl-H` opens replacement mode.
- Added validation for regular expressions and CSS selectors.
- Added a progress dialog for long `replace all` operations, with controls to
  cancel or stop the operation. Canceling restores the document state from
  before the operation.
- CSS selection and text search now keep separate action lists.
- Search history remembers CSS searches and search settings without retaining
  non-serializable reactive values.
- Improved search filters, CSS selection, shortcut handling, and search-dialog
  behavior.

## CSS selection and document editing

- CSS-like selection now supports the `:cs` custom-style pseudo-class.
- CSS selectors accept equivalent camel-case and kebab-case attribute names,
  case-insensitive element names, and Pandoc, HTML, and ProseMirror names.
- Actions applied to selected classes or attributes are propagated correctly to
  child elements.
- Improved conversion of index terms, raw blocks, notes, custom styles, and node
  or mark attributes.
- The attributes editor remembers its last-used tab for each node or mark.
- Added and improved keyboard shortcuts, including shortcut filtering in the
  shortcut help window, and direct access to custom-style editing.
- Added a distinct **convert block action** for converting the current block
  directly to a selected target type.
- Fixed search-and-replace filters for custom and other marks, including marks
  with additional attributes.

## PDF preview and source navigation

- Rendering bookmarks now include timestamps and improved document and project
  information.
- Added page ranges to project structure information and improved bookmark
  sorting and display.
- Switching between related renderings preserves the current page position
  proportionally.
- Improved PDF viewer zoom controls, page handling, and error messages for
  renderings without SyncTeX support.
- Added a backend SyncTeX service and improved source navigation from PDF pages
  and editor paragraphs (only for XML typeset with ConTeXt)
- Fixed notes, page ranges, and bookmark behavior in several rendering and
  navigation edge cases.
- Page Up and Page Down now navigate pages in the PDF viewer.

## Projects, paths, and configurations

- Refactored project and document path handling across the desktop and web
  backends.
- Open and save dialogs can use resources from another configuration.
- Files and resources can be opened from a project using a foreign reader,
  writer, or format.
- Improved inherited configuration paths and changed missing or invalid
  inherited configurations to non-blocking warnings.
- Improved project configuration paths, resource lookup, and server-side path
  handling.
- Added documentation for path management and project configuration behavior.
- Configurations can specify main document formats, which are now included
  appropriately in the open-document dialog.
- When starting with `pundok-editor -c <config>`, the editor now opens a new
  document using that configuration if no filename is supplied, or uses its
  document template when one is configured.
- Pandoc XML format is now among the default formats.

## Pandoc and transformations

- Added types and user interface support for parametric transformations.
- Variables and metadata can be passed to Pandoc filters with improved typing.
- Transformation parameters can be configured to be requested every time or only
  once, with values remembered for subsequent uses.
- JSON transformation parameters now support nested objects, arrays, strings,
  numbers, booleans, and `null`.
- Added a structured editor for JSON transformation parameters, with a text
  editing mode, searching, and tree navigation.
- Improved Pandoc resource-path handling and support for resources inherited
  from projects and configurations.

## Server, backend, and platform support

- Improved the shared backend contracts and their Electron and web-server
  adapters.
- Improved browser/server project, document, resource, rendering, and event
  handling.
- Improved IPC value serialization for reactive renderer data.
- The desktop app and browser now handle close and quit requests with checks for
  unsaved changes.
- Added GitHub release publishing configuration for the Electron updater.
- Added packaging targets for Windows NSIS installers and macOS DMG and ZIP
  archives.
- Updated package metadata, build configuration, generated documentation, and
  TypeScript 7 migration documentation (not doable now).
- Updated application icons and improved compiled-app behavior.

## Fixes

- Fixed opening the updates dialog from the initial project dialog.
- Fixed saving, loading, project switching, document persistence, and
  secondary-editor interactions in several edge cases.
- Fixed empty selections, note insertion and styling, index-term class cleanup,
  raw-element defaults, and document conversion actions.
- Fixed table body header-cell handling.
- Fixed path handling on Windows and improved file and folder operations.
- Fixed various UI refresh, tooltip, notification, internationalization, and
  asynchronous-loading issues.
