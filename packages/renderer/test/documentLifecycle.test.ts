// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vitest';
import {
  loadDocument,
  newDocument,
  openDocument,
} from '../src/components/editor/documentLifecycle';

describe('loadDocument', () => {
  it('keeps the previous DocState when loading is deferred for unsaved changes', async () => {
    const previousDocState = {
      documentName: 'current.md',
      workingFolder: '/documents',
      unsavedChanges: true,
    };
    const host = {
      documentLoading: false,
      askToSaveChanges: true,
      docState: () => previousDocState,
      setPendingBeforeLoadDoc: vi.fn(),
      updateEditorDocState: vi.fn(),
      editor: {
        destroy: vi.fn(),
      },
    };
    const doc = {
      path: '/documents/next.md',
      content: '{"pandoc-api-version":[1,23,1,2],"meta":{},"blocks":[]}',
    };

    await expect(loadDocument(host, doc)).rejects.toBe('operation pending...');

    expect(host.documentLoading).toBe(false);
    expect(host.docState()).toBe(previousDocState);
    expect(host.setPendingBeforeLoadDoc).toHaveBeenCalledWith({ doc });
    expect(host.editor.destroy).not.toHaveBeenCalled();
    expect(host.updateEditorDocState).not.toHaveBeenCalled();
  });
});

describe('openDocument', () => {
  it('creates an empty document with the requested configuration when no path is provided', async () => {
    const newDocument = vi.fn();
    const host = {
      docState: () => undefined,
      editorKey: () => 'main',
      newDocument,
    };

    await openDocument(host, { configurationName: 'custom' });

    expect(newDocument).toHaveBeenCalledWith('custom');
  });
});

describe('newDocument', () => {
  it('loads the configured document template without assigning it a path', async () => {
    const template = '{"pandoc-api-version":[1,23,1,2],"meta":{},"blocks":[]}';
    const updateDocState = vi.fn();
    const host = {
      askToSaveChanges: false,
      configuration: {
        name: 'custom',
        workingFormat: 'markdown',
        documentTemplate: 'template.md',
      },
      backend: {
        findResourceFiles: vi
          .fn()
          .mockResolvedValue([{ path: '/project/templates/template.md' }]),
        open: vi.fn().mockResolvedValue({ content: template }),
      },
      docState: () => ({ project: { path: '/project' } }),
      editor: {
        destroy: vi.fn(),
        commands: { updateDocState },
      },
      newEditor: vi.fn().mockResolvedValue(undefined),
      setConfiguration: vi.fn().mockResolvedValue(undefined),
      setMainEditorKey: vi.fn(),
      setContent: vi.fn(),
      setDocumentAsNativelySaved: vi.fn(),
      setWindowTitle: vi.fn(),
      $t: vi.fn().mockReturnValue('new document'),
      editorKey: vi.fn().mockReturnValue('main'),
    };

    await newDocument(host, 'custom');

    expect(host.backend.findResourceFiles).toHaveBeenCalledWith(
      /^template\.md$/,
      {
        kind: 'document',
        project: { path: '/project' },
        configurationName: 'custom',
      },
    );
    expect(host.backend.open).toHaveBeenCalledWith({
      path: '/project/templates/template.md',
      documentFormat: expect.objectContaining({
        name: 'markdown',
      }),
      project: { path: '/project' },
      configurationName: 'custom',
      editorKey: 'main',
    });
    expect(host.setContent).toHaveBeenCalledWith(template, false);
    expect(updateDocState).toHaveBeenCalledWith(
      expect.objectContaining({ documentName: null }),
    );
  });

  it('falls back to an empty document when the configured template is missing', async () => {
    const host = {
      askToSaveChanges: false,
      configuration: { name: 'custom', documentTemplate: 'missing.json' },
      backend: {
        findResourceFiles: vi.fn().mockResolvedValue([]),
        open: vi.fn(),
      },
      docState: () => ({}),
      editor: {
        destroy: vi.fn(),
        commands: { updateDocState: vi.fn() },
      },
      newEditor: vi.fn().mockResolvedValue(undefined),
      setConfiguration: vi.fn().mockResolvedValue(undefined),
      setMainEditorKey: vi.fn(),
      setContent: vi.fn(),
      setDocumentAsNativelySaved: vi.fn(),
      setWindowTitle: vi.fn(),
      $t: vi.fn().mockReturnValue('new document'),
      editorKey: vi.fn().mockReturnValue('main'),
    };

    await newDocument(host, 'custom');

    expect(host.setContent).toHaveBeenCalledWith(
      expect.stringContaining('"blocks":[{"t":"Para","c":[]}'),
      true,
    );
  });
});
