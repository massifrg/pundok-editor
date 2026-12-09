import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CxDocument } from '../../packages/common/src';
import { BOOKMARKS_FILENAME } from '../../packages/backend/src/bookmarks';
import {
  bookmarksForDocument,
  openDocument,
} from '../../packages/backend/src/handlers/openDocument';
import type { BackendDirectories } from '../../packages/backend/src/resourceManager';

describe('bookmarksForDocument', () => {
  it('remembers a project without a root document using the opened document', () => {
    const bookmarks = bookmarksForDocument({
      path: '/projects/notes/notes.md',
      content: '',
      project: {
        name: 'Notes',
        path: '/projects/notes',
        rootDocument: '',
        editorConfig: {},
      },
    } satisfies CxDocument);

    expect(bookmarks).toContainEqual(
      expect.objectContaining({
        type: 'project',
        name: 'Notes',
        url: 'file:///projects/notes/notes.md',
      }),
    );
  });

  it('remembers a project with a root document using that document', () => {
    const bookmarks = bookmarksForDocument({
      path: '/projects/notes/chapter.md',
      content: '',
      project: {
        name: 'Notes',
        path: '/projects/notes',
        rootDocument: 'index.md',
        editorConfig: {},
      },
    } satisfies CxDocument);

    expect(bookmarks).toContainEqual(
      expect.objectContaining({
        type: 'project',
        name: 'Notes',
        url: 'file:///projects/notes/index.md',
      }),
    );
  });

  it('creates portable Windows bookmark paths', () => {
    const bookmarks = bookmarksForDocument({
      path: 'C:\\Projects\\notes\\chapter.md',
      content: '',
      project: {
        name: 'Notes',
        path: 'C:\\Projects\\notes',
        rootDocument: 'index.md',
        editorConfig: {},
      },
    } satisfies CxDocument);

    expect(bookmarks).toEqual([
      expect.objectContaining({
        type: 'document',
        url: 'file:///C:/Projects/notes/chapter.md',
      }),
      expect.objectContaining({
        type: 'project',
        url: 'file:///C:/Projects/notes/index.md',
      }),
    ]);
  });
});

describe('openDocument', () => {
  it('can open a document without changing recent bookmarks', async () => {
    const root = await mkdtemp(join(tmpdir(), 'pundok-open-document-'));
    const directories: BackendDirectories = {
      userDataDir: join(root, 'user'),
      configurationsDir: join(root, 'configs'),
      localConfigurationsDir: join(root, 'localconfigs'),
    };
    const bookmarkPath = join(directories.userDataDir, BOOKMARKS_FILENAME);
    const originalBookmarks = JSON.stringify([
      { type: 'document', url: 'file:///existing.md', timestamp: 10 },
    ]);
    const inputPath = join(root, 'input.json');
    const inputContent = '{"pandoc-api-version":[1,23],"meta":{},"blocks":[]}';

    try {
      await mkdir(directories.userDataDir, { recursive: true });
      await writeFile(bookmarkPath, originalBookmarks);
      await writeFile(inputPath, inputContent);

      const document = await openDocument(
        directories,
        { report: () => undefined },
        {
          path: inputPath,
          documentFormat: { ftype: 'format', name: 'json' },
          skipBookmarks: true,
        },
      );

      expect(document.content).toBe(inputContent);
      await expect(readFile(bookmarkPath, 'utf8')).resolves.toBe(
        originalBookmarks,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
