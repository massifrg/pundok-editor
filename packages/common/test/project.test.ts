import { describe, expect, it } from 'vitest';
import {
  computeProjectConfiguration,
  getNextProjectComponent,
  getNextProjectComponentAcrossContainers,
  getParentProjectComponent,
  getProjectComponentChildren,
  isProjectComponentOrDescendant,
  isProjectDocumentOrDescendant,
  projectSourceVariants,
  getPreviousProjectComponent,
  getPreviousProjectComponentAcrossContainers,
  type PundokEditorProject,
  type ProjectComponent,
} from '../src/config/project';
import {
  pageRangesFromSynctex,
  projectComponentForSource,
  widestPageRangeFromRanges,
  withPageRangesFromSynctex,
} from '../src/config/pageRanges';
import { PundokEditorConfig } from '../src/config/editorConfiguration';
import type { ConfigurationPruning } from '../src/config/editorConfigInit';
import { serializeProject } from '../src/config/jsonStringify';

const structure: ProjectComponent = {
  id: 'root',
  children: [
    { src: 'introduction.md' },
    {
      id: 'part-one',
      children: [
        { src: 'chapter-one.md' },
        { src: 'chapter-two.md' },
        { src: 'chapter-three.md' },
      ],
    },
    {
      id: 'part-two',
      children: [{ src: 'chapter-four.md' }],
    },
    { src: 'appendix.md' },
  ],
};

describe('project document ancestry', () => {
  it('matches a project document and its descendants', () => {
    const tree: ProjectComponent = {
      src: 'book.md',
      children: [{ src: 'chapters/one.md' }, { src: 'chapters/two.md' }],
    };
    expect(isProjectDocumentOrDescendant(tree, 'book.md', 'book.md', '/project', '/project')).toBe(true);
    expect(isProjectDocumentOrDescendant(tree, 'book.md', 'chapters/two.md', '/project', '/project')).toBe(true);
    expect(isProjectDocumentOrDescendant(tree, 'chapters/one.md', 'chapters/two.md', '/project', '/project')).toBe(false);
    expect(isProjectDocumentOrDescendant(tree, 'book.md', 'chapters/two.md', '/project', '/other')).toBe(false);
  });

  it('matches equivalent absolute and project-relative sources', () => {
    const tree: ProjectComponent = {
      src: '/project/book.md',
      children: [{ src: '/project/chapters/one.md' }],
    };
    expect(isProjectDocumentOrDescendant(
      tree,
      'book.md',
      '/project/chapters/one.md',
      '/project',
      '/project',
    )).toBe(true);
  });

  it('matches URL-encoded sources', () => {
    const tree: ProjectComponent = {
      src: '/project/My Book/book.md',
      children: [{ src: '/project/My Book/chapters/one.md' }],
    };
    expect(isProjectDocumentOrDescendant(
      tree,
      'file:///project/My%20Book/book.md',
      'file:///project/My%20Book/chapters/one.md',
      'file:///project/My%20Book',
      'file:///project/My%20Book',
    )).toBe(true);
  });

  it('determines ancestry from component relationships', () => {
    const article: ProjectComponent = { src: 'article.md' };
    const tree: ProjectComponent = {
      src: 'book.md',
      children: [{ src: 'chapter.md', children: [article] }],
    };
    const container = tree.children?.[0];
    const descendant = container?.children?.[0];
    expect(container && descendant &&
      isProjectComponentOrDescendant(container, descendant)).toBe(true);
    expect(container && descendant &&
      isProjectComponentOrDescendant(descendant, container)).toBe(false);
  });
});

describe('project utilities', () => {
  it('gets ordered and merged page ranges from SyncTeX output', () => {
    const synctex = [
      'begin page: 4',
      '[0 0 0 0]: 12: chapters/one.md',
      'begin page: 1',
      '[0 0 0 0]: 4: chapters/one.md',
      'begin page: 2',
      '[0 0 0 0]: 5: chapters/one.md',
      'begin page: 3',
      '[0 0 0 0]: 8: chapters/two.md',
    ].join('\n');

    expect(pageRangesFromSynctex(synctex, 'chapters/one.md')).toEqual([
      [1, 2],
      [4, 4],
    ]);
  });

  it('writes page ranges to project components', () => {
    const synctex = [
      'begin page: 1',
      '[0 0 0 0]: 4: /project/book.md',
      'begin page: 2',
      '[0 0 0 0]: 5: /project/chapters/one.md',
    ].join('\n');
    const tree: ProjectComponent = {
      src: '/project/book.md',
      children: [{ src: 'chapters/one.md' }],
    };

    expect(withPageRangesFromSynctex(tree, synctex, '/project')).toEqual({
      src: '/project/book.md',
      pageRanges: [[1, 1]],
      children: [{ src: 'chapters/one.md', pageRanges: [[2, 2]] }],
    });
  });

  it('matches URL-encoded SyncTeX sources and keeps the first widest range', () => {
    const synctex = [
      'begin page: 10',
      '[0 0 0 0]: 1: /project/My%20Book/book.md',
      'begin page: 11',
      '[0 0 0 0]: 2: /project/My%20Book/book.md',
      'begin page: 20',
      '[0 0 0 0]: 3: /project/My%20Book/book.md',
      'begin page: 21',
      '[0 0 0 0]: 4: /project/My%20Book/book.md',
    ].join('\n');
    const tree: ProjectComponent = {
      src: '/project/My Book/book.md',
    };

    expect(withPageRangesFromSynctex(
      tree,
      synctex,
      '/project/My%20Book',
    ).pageRanges).toEqual([[10, 11], [20, 21]]);
    expect(widestPageRangeFromRanges([[10, 11], [20, 20], [30, 31]])).toEqual([
      10,
      11,
    ]);
    expect([...projectSourceVariants(
      'file:///project/My%20Book/book.md',
      'file:///project/My%20Book',
    )]).toEqual(['/project/My Book/book.md', 'book.md']);
  });

  it('returns the previous and next sibling in a nested children array', () => {
    expect(getPreviousProjectComponent(structure, 'chapter-two.md')).toEqual({
      src: 'chapter-one.md',
    });

    expect(getNextProjectComponent(structure, 'chapter-two.md')).toEqual({
      src: 'chapter-three.md',
    });
  });

  it('serializes project editorConfig fields and items in the defined order', () => {
    const project = {
      name: 'project',
      path: '/projects/test',
      rootDocument: 'index.md',
      editorConfig: {
        outputConverters: [
          { name: 'z-output', type: 'pandoc', format: 'html' },
        ],
        inputConverters: [{ name: 'z-input', type: 'pandoc', format: 'html' }],
        rawBlocks: [{ format: 'html', title: 'z-block', content: 'x' }],
        rawInlines: [{ format: 'html', title: 'z-inline', content: 'x' }],
        defaultRawFormat: 'html',
        automations: [
          { name: 'z-filter', type: 'pandoc-filter' },
          { name: 'a-search', type: 'search-replace' },
          { name: 'z-selection', type: 'elements-selection' },
          { name: 'a-search-later', type: 'search-replace' },
        ],
        customMetadata: [{ name: 'z-metadata' }],
        customAttributes: [{ name: 'z-attribute' }],
        customClasses: [{ name: 'z-class' }],
        customStyles: [{ name: 'z-style', appliesTo: ['span'] }],
        customCss: ['z.css'],
        indices: [{ indexName: 'z-index', refClass: 'z-index-ref' }],
        noteStyles: [{ noteType: 'z-note' }],
        autoDelimiters: {
          SingleQuote: ['“', '”'],
          DoubleQuote: ['„', '“'],
        },
        documentTemplate: 'template.json',
        mainFormats: ['html'],
        copyFormat: 'html',
        workingFormat: 'markdown',
        toolbar: {
          buttons: [
            {
              name: 'markdown',
              group: 'document',
              visible: true,
              props: { mode: 'preview' },
            },
          ],
        },
      },
    } as PundokEditorProject;

    const serialized = JSON.parse(serializeProject(project));

    expect(Object.keys(serialized.editorConfig)).toEqual([
      'workingFormat',
      'copyFormat',
      'mainFormats',
      'documentTemplate',
      'autoDelimiters',
      'noteStyles',
      'indices',
      'customCss',
      'customStyles',
      'customClasses',
      'customAttributes',
      'customMetadata',
      'automations',
      'defaultRawFormat',
      'rawInlines',
      'rawBlocks',
      'inputConverters',
      'outputConverters',
      'toolbar',
    ]);
    expect(
      serialized.editorConfig.customStyles.map(
        (item: { name: string }) => item.name,
      ),
    ).toEqual(['z-style']);
    expect(
      serialized.editorConfig.automations.map(
        (item: { name: string }) => item.name,
      ),
    ).toEqual(['a-search', 'a-search-later', 'z-selection', 'z-filter']);
    expect(serialized.editorConfig.toolbar.buttons[0].props).toEqual({
      mode: 'preview',
    });
  });

  describe('project configuration computation', () => {
    it('merges toolbar buttons by name with inherited definitions taking precedence', async () => {
      const baseConfiguration = new PundokEditorConfig({
        name: 'base',
        version: [1],
        toolbar: {
          buttons: [
            { name: 'base-only', group: 'document', visible: true },
            { name: 'overridden', group: 'inline', visible: true },
          ],
        },
      });
      const project: PundokEditorProject = {
        name: 'project',
        path: '/projects/test',
        rootDocument: 'index.md',
        configurations: ['base'],
        editorConfig: {
          toolbar: {
            buttons: [
              { name: 'overridden', group: 'insert', visible: false },
              { name: 'project-only', group: 'block', visible: false },
            ],
          },
          remove: {},
        },
      };

      const computedProject = await computeProjectConfiguration(
        project,
        async () => baseConfiguration,
      );

      expect(computedProject.computedConfig?.toolbar?.buttons).toEqual([
        { name: 'overridden', group: 'inline', visible: true },
        { name: 'project-only', group: 'block', visible: false },
        { name: 'base-only', group: 'document', visible: true },
      ]);
    });

    it('keeps whichever toolbar is defined when the other configuration has none', () => {
      const toolbar = {
        buttons: [{ name: 'markdown', group: 'document' as const }],
      };
      const withoutToolbar = new PundokEditorConfig({
        name: 'without',
        version: [1],
      });
      const withToolbar = new PundokEditorConfig({
        name: 'with',
        version: [1],
        toolbar,
      });

      expect(withoutToolbar.addConfiguration(withToolbar).toolbar).toEqual(
        toolbar,
      );
      expect(withToolbar.addConfiguration(withoutToolbar).toolbar).toEqual(
        toolbar,
      );
    });

    it('keeps toolbar buttons absent when neither configuration defines them', () => {
      const base = new PundokEditorConfig({
        name: 'base',
        version: [1],
        toolbar: {},
      });
      const enriching = new PundokEditorConfig({
        name: 'enriching',
        version: [1],
        toolbar: {},
      });

      expect(base.addConfiguration(enriching).toolbar).toEqual({});
    });

    it('merges inherited configurations and removes the requested inherited elements', async () => {
      const baseConfiguration = new PundokEditorConfig({
        name: 'base',
        version: [1],
        customStyles: [
          { name: 'kept-style', appliesTo: ['span'] },
          { name: 'removed-style', appliesTo: ['span'] },
        ],
        customCss: ['kept.css', 'removed.css'],
        indices: [
          { indexName: 'kept-index', refClass: 'kept-index-ref' },
          { indexName: 'removed-index', refClass: 'removed-index-ref' },
        ],
        inputConverters: [
          {
            name: 'kept-input',
            type: 'pandoc',
            format: 'markdown',
            extensions: [],
          },
          {
            name: 'removed-input',
            type: 'pandoc',
            format: 'html',
            extensions: [],
          },
        ],
        outputConverters: [
          {
            name: 'kept-output',
            type: 'pandoc',
            format: 'markdown',
            extension: 'md',
          },
          {
            name: 'removed-output',
            type: 'pandoc',
            format: 'html',
            extension: 'html',
          },
        ],
        automations: [
          { name: 'kept-automation', type: 'search-replace' },
          { name: 'removed-automation', type: 'search-replace' },
        ],
      });
      const pruning = {
        customStyles: ['removed-style'],
        customCss: ['removed.css'],
        indices: ['removed-index'],
        inputConverters: ['removed-input'],
        outputConverters: ['removed-output'],
        automations: ['removed-automation'],
      } as ConfigurationPruning;
      const project: PundokEditorProject = {
        name: 'project',
        description: 'A test project',
        path: '/projects/test',
        rootDocument: 'index.md',
        configurations: ['base'],
        editorConfig: { remove: pruning },
      };

      const computedProject = await computeProjectConfiguration(
        project,
        async (configurationName) =>
          configurationName === 'base' ? baseConfiguration : undefined,
      );

      expect(computedProject.computedConfig?.customStyles).toEqual([
        { name: 'kept-style', appliesTo: ['span'] },
      ]);
      expect(computedProject.computedConfig?.customCss).toEqual(['kept.css']);
      expect(computedProject.computedConfig?.indices).toEqual([
        { indexName: 'kept-index', refClass: 'kept-index-ref' },
      ]);
      expect(
        computedProject.computedConfig?.inputConverters?.map(
          (converter) => converter.name,
        ),
      ).toEqual(['kept-input']);
      expect(
        computedProject.computedConfig?.outputConverters?.map(
          (converter) => converter.name,
        ),
      ).toEqual(['kept-output']);
      expect(
        computedProject.computedConfig?.automations?.map(
          (automation) => automation.name,
        ),
      ).toEqual(['kept-automation']);
    });

    it('retains project-defined values while pruning inherited values', async () => {
      const inheritedConfiguration = new PundokEditorConfig({
        name: 'base',
        version: [1],
        customClasses: [
          { name: 'inherited-class' },
          { name: 'overridden-class' },
        ],
        noteStyles: [
          { noteType: 'inherited-note' },
          { noteType: 'overridden-note' },
        ],
      });
      const project: PundokEditorProject = {
        name: 'project',
        path: '/projects/test',
        rootDocument: 'index.md',
        configurations: ['base'],
        editorConfig: {
          customClasses: [
            { name: 'project-class' },
            { name: 'overridden-class' },
          ],
          noteStyles: [
            { noteType: 'project-note' },
            { noteType: 'overridden-note', textColor: 'blue' },
          ],
          remove: {
            customClasses: ['inherited-class'],
            noteStyles: ['inherited-note'],
          } as ConfigurationPruning,
        },
      };

      const computedProject = await computeProjectConfiguration(
        project,
        async () => inheritedConfiguration,
      );

      expect(computedProject.computedConfig?.customClasses).toEqual(
        expect.arrayContaining([
          { name: 'project-class' },
          { name: 'overridden-class' },
        ]),
      );
      expect(computedProject.computedConfig?.customClasses).toHaveLength(2);
      expect(computedProject.computedConfig?.noteStyles).toEqual(
        expect.arrayContaining([
          { noteType: 'project-note' },
          { noteType: 'overridden-note', textColor: 'blue' },
        ]),
      );
      expect(computedProject.computedConfig?.noteStyles).toHaveLength(2);
    });

    it('warns and skips missing or invalid inherited configurations', async () => {
      const validConfiguration = new PundokEditorConfig({
        name: 'valid',
        version: [1],
        customClasses: [{ name: 'valid-class' }],
      });
      const warnings: string[] = [];
      const project: PundokEditorProject = {
        name: 'project',
        path: '/projects/test',
        rootDocument: 'index.md',
        configurations: ['missing', 'invalid', 'valid'],
        editorConfig: {},
      };

      const computedProject = await computeProjectConfiguration(
        project,
        async (configurationName) => {
          if (configurationName === 'missing') return undefined;
          if (configurationName === 'invalid')
            throw new Error('invalid JSON');
          return validConfiguration;
        },
        (message) => warnings.push(message),
      );

      expect(warnings).toEqual([
        `can't use inherited configuration "missing": can't read configuration "missing"`,
        `can't use inherited configuration "invalid": invalid JSON`,
      ]);
      expect(computedProject.computedConfig?.customClasses).toEqual([
        { name: 'valid-class' },
      ]);
    });
  });

  it('returns undefined at the boundaries of a children array', () => {
    expect(
      getPreviousProjectComponent(structure, 'introduction.md'),
    ).toBeUndefined();
    expect(getNextProjectComponent(structure, 'appendix.md')).toBeUndefined();
  });

  it('uses the top configuration as the only default note style', () => {
    const base = new PundokEditorConfig({
      name: 'base',
      version: [1],
      noteStyles: [
        { noteType: 'footnote', default: true },
        { noteType: 'endnote' },
      ],
    });
    const top = new PundokEditorConfig({
      name: 'top',
      version: [1],
      noteStyles: [
        { noteType: 'endnote', default: true },
        { noteType: 'sidenote' },
      ],
    });

    expect(base.addConfiguration(top).noteStyles).toEqual([
      { noteType: 'endnote', default: true },
      { noteType: 'sidenote' },
      { noteType: 'footnote', default: false },
    ]);
  });

  it('returns undefined when the source is not a child document', () => {
    expect(
      getPreviousProjectComponent(structure, 'missing.md'),
    ).toBeUndefined();
    expect(getNextProjectComponent(structure, 'root')).toBeUndefined();
  });

  it('returns the direct parent of a nested document', () => {
    expect(getParentProjectComponent(structure, 'chapter-two.md')).toEqual({
      id: 'part-one',
      children: [
        { src: 'chapter-one.md' },
        { src: 'chapter-two.md' },
        { src: 'chapter-three.md' },
      ],
    });
    expect(getParentProjectComponent(structure, 'introduction.md')).toBe(
      structure,
    );
  });

  it('returns undefined for the root or an unknown source', () => {
    expect(getParentProjectComponent(structure, 'root')).toBeUndefined();
    expect(getParentProjectComponent(structure, 'missing.md')).toBeUndefined();
  });

  it('returns the children of a container document', () => {
    const containerStructure: ProjectComponent = {
      id: 'root',
      children: [
        {
          src: 'part.md',
          children: [{ src: 'chapter-one.md' }, { src: 'chapter-two.md' }],
        },
      ],
    };

    expect(getProjectComponentChildren(containerStructure, 'part.md')).toEqual([
      { src: 'chapter-one.md' },
      { src: 'chapter-two.md' },
    ]);
    expect(
      getProjectComponentChildren(containerStructure, 'chapter-one.md'),
    ).toEqual([]);
    expect(
      getProjectComponentChildren(containerStructure, 'missing.md'),
    ).toBeUndefined();
  });

  it('crosses to the first child of the next container', () => {
    expect(
      getNextProjectComponentAcrossContainers(structure, 'chapter-three.md'),
    ).toEqual({ src: 'chapter-four.md' });
    expect(
      getNextProjectComponentAcrossContainers(structure, 'chapter-four.md'),
    ).toEqual({
      src: 'appendix.md',
    });
  });

  it('keeps navigation at the same level for container documents', () => {
    const containerStructure: ProjectComponent = {
      id: 'root',
      children: [
        {
          id: 'part-one',
          src: 'part-one.md',
          children: [{ src: 'chapter-one.md' }],
        },
        {
          id: 'part-two',
          src: 'part-two.md',
          children: [{ src: 'chapter-two.md' }],
        },
      ],
    };

    expect(
      getNextProjectComponentAcrossContainers(
        containerStructure,
        'part-one.md',
      ),
    ).toEqual({
      id: 'part-two',
      src: 'part-two.md',
      children: [{ src: 'chapter-two.md' }],
    });
    expect(
      getPreviousProjectComponentAcrossContainers(
        containerStructure,
        'part-two.md',
      ),
    ).toEqual({
      id: 'part-one',
      src: 'part-one.md',
      children: [{ src: 'chapter-one.md' }],
    });
  });

  it('crosses to the last child of the previous container', () => {
    expect(
      getPreviousProjectComponentAcrossContainers(structure, 'chapter-one.md'),
    ).toEqual({ src: 'introduction.md' });
    expect(
      getPreviousProjectComponentAcrossContainers(
        structure,
        'chapter-three.md',
      ),
    ).toEqual({ src: 'chapter-two.md' });
    expect(
      getPreviousProjectComponentAcrossContainers(structure, 'chapter-four.md'),
    ).toEqual({ src: 'chapter-three.md' });
  });

  it('returns undefined when no component exists in the requested direction', () => {
    expect(
      getPreviousProjectComponentAcrossContainers(structure, 'introduction.md'),
    ).toBeUndefined();
    expect(
      getNextProjectComponentAcrossContainers(structure, 'appendix.md'),
    ).toBeUndefined();
    expect(
      getNextProjectComponentAcrossContainers(structure, 'missing.md'),
    ).toBeUndefined();
  });
});
