import { beforeEach, describe, expect, it, vi } from 'vitest';

const { setAction } = vi.hoisted(() => ({ setAction: vi.fn() }));

vi.mock('../src/stores', async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, useActions: () => ({ setAction }) };
});

import { ACTION_CLOSE_EDITOR } from '../src/actions/actions';
import { handleEditorEvent } from '../src/backend/editorEventHandlers';
import type { ConfigurationLoader } from '../src/backend/editorEventHandlers';
import type { ServerMessageCommand } from '../src/common';

describe('handleEditorEvent', () => {
  beforeEach(() => {
    setAction.mockClear();
  });

  it.each([
    ['close', { closeWindow: true }],
    ['quit', { quitApp: true }],
  ] as const)(
    'routes a %s request through the editor close action',
    async (command, props) => {
      const message: ServerMessageCommand = {
        type: 'command',
        command,
        editorKey: 1,
      };
      const loadConfiguration: ConfigurationLoader = async () => {
        throw new Error('Configuration loading is not used for quit requests');
      };

      await handleEditorEvent('document', message, loadConfiguration);

      expect(setAction).toHaveBeenCalledWith({
        ...ACTION_CLOSE_EDITOR,
        editorKey: 1,
        props,
      });
    },
  );
});
