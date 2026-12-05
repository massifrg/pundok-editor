import { PundokEditorProject } from './config';
import { CxDocument } from './document';
import { EditorKeyType } from './editorKey';
import { FeedbackMessage } from './feedback';
import { ViewerSetup } from './viewer';

/**
 * The direction of messages between Main and Renderer in an IPC channel.
 */
export type IpcDirection = 'm2r' | 'r2m' | 'both';

/**
 * The description of an IPC channel of communication between Main and Renderer.
 */
export interface IpcChannelDescription {
  /** The direction of messages */
  dir: IpcDirection;
  /** The description of the channel */
  description: string;
}

/** Types of IPC channels in the communication from Main to Renderer. */
export type IpcMainToRendererChannel =
  | 'feedback'
  | 'document'
  | 'new-empty-document'
  | 'content'
  | 'set-configuration'
  | 'set-project'
  | 'ask-value'
  | 'show-in-viewer';

/** Types of IPC channels in the communication from Renderer to Main. */
export type IpcRendererToMainChannel =
  | 'debug-info'
  | 'get-folder-contents'
  | 'create-folder'
  | 'open-document'
  | 'save-document'
  | 'get-bookmarks'
  | 'get-value'
  | 'available-configurations'
  | 'editor-ready'
  | 'load-configuration'
  | 'file-contents'
  | 'pdf-page-count'
  | 'find-resource-files'
  | 'new-project'
  | 'get-project'
  | 'get-inclusion-tree'
  | 'transform-json'
  | 'pandoc-feature'
  | 'set-value'
  | 'query'
  | 'get-source-file'
  | 'get-pdf-location'
  | 'show-rendered-again'
  | 'render-again'
  | 'stop-rendering'
  | 'stop-transformation'
  | 'get-rendering-job'
  | 'update-config'
  | 'list-git-repositories'
  | 'clone-git-project'
  | 'git-default-branch-name'
  | 'publish-git-project'
  | 'connect-git-project'
  | 'git-project-status'
  | 'init-git-project'
  | 'stage-git-project'
  | 'unstage-git-project'
  | 'discard-git-project'
  | 'update-gitignore'
  | 'commit-git-project'
  | 'git-project-updates'
  | 'check-git-merge'
  | 'merge-git-project'
  | 'push-git-project'
  | 'scan-git-projects';

export type IpcChannel = IpcMainToRendererChannel | IpcRendererToMainChannel;

/** The available IPC channels. */
export const IPC_CHANNELS: Record<IpcChannel, IpcChannelDescription> = {
  feedback: {
    dir: 'm2r',
    description: 'feedback about pandoc conversions',
  },
  'debug-info': {
    dir: 'r2m',
    description: 'info about program and configuration directories',
  },
  document: {
    dir: 'm2r',
    description:
      'main tells the renderer to ask for an action on the document (open, save, save-as, import, render)',
  },
  'get-folder-contents': {
    dir: 'r2m',
    description: 'the renderer asks main the contents of a folder',
  },
  'create-folder': {
    dir: 'r2m',
    description: 'the renderer asks main to create a folder',
  },
  'open-document': {
    dir: 'r2m',
    description: 'the renderer asks main to show the open file dialog',
  },
  'save-document': {
    dir: 'r2m',
    description: 'the renderer asks main to show the save file dialog',
  },
  'new-empty-document': {
    dir: 'm2r',
    description: 'main asks the renderer to show a new empty editor',
  },
  'get-bookmarks': {
    dir: 'r2m',
    description:
      'the renderer asks main the list of bookmarks (projects and documents)',
  },
  'get-value': {
    dir: 'r2m',
    description: 'the renderer asks main for a stored backend value',
  },
  content: {
    dir: 'm2r',
    description: 'sets the content of the editor after a file open',
  },
  'available-configurations': {
    dir: 'r2m',
    description:
      'the renderer asks main for for available configurations on the filesystem',
  },
  'set-configuration': {
    dir: 'm2r',
    description: 'main sets the startup configuration for the renderer',
  },
  'editor-ready': {
    dir: 'r2m',
    description:
      'the renderer tells main that the editor is mounted and set up',
  },
  'load-configuration': {
    dir: 'r2m',
    description:
      'the renderer asks main to load a configuration from the filesystem',
  },
  'file-contents': {
    dir: 'r2m',
    description:
      'the renderer asks main to send the contents of a file (i.e. a CSS file)',
  },
  'pdf-page-count': {
    dir: 'r2m',
    description: 'the renderer asks main for the number of pages in a PDF',
  },
  'find-resource-files': {
    dir: 'r2m',
    description:
      'the renderer asks main for resource files with names matching a regular expression',
  },
  'new-project': {
    dir: 'r2m',
    description: 'same as menu File|New Project in main window',
  },
  'get-project': {
    dir: 'r2m',
    description: 'the renderer asks main to load a project from the storage',
  },
  'get-inclusion-tree': {
    dir: 'r2m',
    description: 'the renderer asks the inclusion tree of a document',
  },
  'set-project': {
    dir: 'm2r',
    description: 'main sends the project configuration to the renderer',
  },
  'pandoc-feature': {
    dir: 'r2m',
    description:
      'the renderer asks main to run pandoc for features like --list-input-formats, --list-output-formats, --list-extensions=...',
  },
  'transform-json': {
    dir: 'r2m',
    description:
      'the renderer asks main to apply some pandoc filters to a (Pandoc JSON) fragment or a document',
  },
  'set-value': {
    dir: 'r2m',
    description:
      'the renderer sets the value of a parameter in the main process (es. window-title)',
  },
  'ask-value': {
    dir: 'm2r',
    description:
      'main asks the value of a parameter to the renderer (which could show an interactive GUI to obtain it)',
  },
  query: {
    dir: 'r2m',
    description: 'the renderer queries main for e.g. an index term',
  },
  // 'open-viewer': {
  //   dir: 'r2m',
  //   description: 'the renderer tells main to open a result document viewer (tipically PDF)',
  // },
  'show-in-viewer': {
    dir: 'm2r',
    description: 'show some content in the viewer',
  },
  'show-rendered-again': {
    dir: 'r2m',
    description:
      'show a rendered job (a PDF) again in the viewer, without recompiling it',
  },
  'render-again': {
    dir: 'r2m',
    description: 'render the document again (recompile PDF)',
  },
  'stop-rendering': {
    dir: 'r2m',
    description: 'stop an ongoing rendering process',
  },
  'stop-transformation': {
    dir: 'r2m',
    description: 'stop an ongoing whole-document transformation',
  },
  'get-rendering-job': {
    dir: 'r2m',
    description:
      'retrieve information about a rendering job (e.g. a PDF instance of a document)',
  },
  'get-source-file': {
    dir: 'r2m',
    description:
      'open the source file corresponding to a point in a page of a result (PDF) file',
  },
  'get-pdf-location': {
    dir: 'r2m',
    description:
      'find the page and box corresponding to a source file line in a result (PDF) file',
  },
  'update-config': {
    dir: 'r2m',
    description:
      'update a configuration or project JSON file adding/updating an object (e.g. automation, custom style)',
  },
  'clone-git-project': {
    dir: 'r2m',
    description: 'clone a Git project and create the user branch',
  },
  'list-git-repositories': {
    dir: 'r2m',
    description: 'list configured remote Git repositories',
  },
  'publish-git-project': {
    dir: 'r2m',
    description: 'create a remote repository and publish a local project',
  },
  'connect-git-project': {
    dir: 'r2m',
    description: 'add an existing remote to a local project',
  },
  'git-default-branch-name': {
    dir: 'r2m',
    description: 'get the default local Git branch name',
  },
  'git-project-status': {
    dir: 'r2m',
    description: 'read the Git status of a project',
  },
  'init-git-project': {
    dir: 'r2m',
    description: 'initialize Git in a project directory',
  },
  'stage-git-project': {
    dir: 'r2m',
    description: 'stage project files in Git',
  },
  'unstage-git-project': {
    dir: 'r2m',
    description: 'unstage project files in Git',
  },
  'discard-git-project': {
    dir: 'r2m',
    description: 'discard selected project changes in Git',
  },
  'update-gitignore': {
    dir: 'r2m',
    description: 'append project paths to .gitignore',
  },
  'commit-git-project': {
    dir: 'r2m',
    description: 'commit staged project files',
  },
  'git-project-updates': {
    dir: 'r2m',
    description: 'find remote Git branches ahead of the current branch',
  },
  'check-git-merge': {
    dir: 'r2m',
    description: 'check whether a remote Git branch can be merged',
  },
  'merge-git-project': {
    dir: 'r2m',
    description: 'merge a remote Git branch into the current branch',
  },
  'push-git-project': {
    dir: 'r2m',
    description: 'push the active Git branch to its remote',
  },
  'scan-git-projects': {
    dir: 'r2m',
    description: 'find remote repositories containing a project file',
  },
};

export function isMainToRendererChannel(channel: IpcChannel) {
  const cdesc: IpcChannelDescription = IPC_CHANNELS[channel as IpcChannel];
  const dir = cdesc?.dir;
  return dir === 'm2r' || dir === 'both';
}

// export function isRendererToMainChannel(channel: IpcChannel) {
//   const cdesc: IpcChannelDescription = IPC_CHANNELS[channel as IpcChannel]
//   const dir = cdesc?.dir
//   return dir === 'r2m' || dir === 'both'
// }

export const IPC_VALUE_NEW_PROJECT_NAME = 'new-project-name';
export const IPC_VALUE_WINDOW_TITLE = 'window-title';
export const IPC_VALUE_APP_QUIT = 'app-quit';
export const IPC_VALUE_CLOSE_WINDOW = 'close-window';
export const IPC_MAIN_EDITOR_KEY = 'main-editor-key';

/** Types of messages from Main to Renderer. */
export type ServerMessageType =
  'command' | 'configuration' | 'content' | 'feedback' | 'project' | 'viewer';

/** A message from Main to Renderer. */
export interface ServerMessage extends Record<string, any> {
  type: ServerMessageType;
  /** The identifier key of the recipient editor instance */
  editorKey?: EditorKeyType;
}

/** A message from Main to Renderer to configure the editor with a certain configuration. */
export interface ServerMessageSetConfiguration extends ServerMessage {
  type: 'configuration';
  configurationName: string;
}

/** A feedback message from Main to Renderer.*/
export interface ServerMessageFeedback extends ServerMessage {
  type: 'feedback';
  feedback: FeedbackMessage;
}

/** A message from Main to Renderer with the content of a document. */
export interface ServerMessageContent extends ServerMessage {
  type: 'content';
  content: CxDocument;
  project?: PundokEditorProject;
}

/** A message from Main to Renderer to configure the editor according to a certain project. */
export interface ServerMessageSetProject extends ServerMessage {
  type: 'project';
  project: PundokEditorProject;
}

/** Kind of command to be executed in the Renderer. */
export type CommandToRenderer =
  | 'open'
  | 'save'
  | 'save-as'
  | 'import'
  | 'export'
  | 'new-project'
  | 'close'
  | 'quit';

/** A message from Main to Renderer to issue a command inside the editor. */
export interface ServerMessageCommand extends ServerMessage {
  type: 'command';
  command: CommandToRenderer;
  project?: PundokEditorProject;
}

/** A message from Main to the document (pre)viewer. */
export interface ServerMessageForViewer extends ServerMessage {
  type: 'viewer';
  setup: ViewerSetup;
}

export type IpcRendererListener = (
  e: Electron.IpcRendererEvent,
  ...args: any[]
) => void;
