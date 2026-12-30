import { max } from 'lodash-es';
import {
  Alignment,
  ColSpec,
  TableBody,
  TableFoot,
  TableHead,
  type PandocJson,
} from '../../pandoc';
import type { PandocColSpec } from '@massifrg/prosemirror-tables-sections/pandoc';
import { pandocAlignmentToTextAlign } from './alignments';

/** The min frequency of an alignment in a column to set the colSpec value different from AlignDefault */
export const COLSPEC_ALIGNMENT_FREQ_THRESHOLD = 50.0;

function pandocColWidthToWidth(colWidth: PandocJson): number {
  if (colWidth.t === 'ColWidthDefault') return 0;
  else if (colWidth.t === 'ColWidth') return colWidth.c;
  throw new Error(`Wrong ColWidth: ${JSON.stringify(colWidth)}`);
}

export type PmColSpec = PandocColSpec;

export function pmColSpecsToString(cs: PmColSpec[]) {
  return JSON.stringify(cs);
}

export function fillPmColSpecs(length: number): PmColSpec[] {
  return Array.from({ length }, () => ({
    alignment: 'AlignDefault',
    colwidth: 0,
  }));
}

export function pandocColSpecToPmColSpec(pColSpec: PandocJson[][]) {
  const colspecs: PmColSpec[] = pColSpec.map((cs) => ({
    alignment: cs[0].t as Alignment,
    colwidth: pandocColWidthToWidth(cs[1]),
  }));
  return { colspecs };
}

export function pmColSpecToPandoc(pmColSpec: PmColSpec[]): ColSpec[] {
  return pmColSpec.map((p) => new ColSpec(p.alignment, p.colwidth));
}

type AlignmentFrequency = Record<Alignment, number>;
export function colAlignmentsFromSections(
  bodies: TableBody[],
  head?: TableHead,
  foot?: TableFoot,
): Alignment[] {
  let columnsPerRow: number[] = [];
  columnsPerRow = columnsPerRow
    .concat(bodies.map((body) => body.columns()))
    .concat(head ? head.columns() : [])
    .concat(foot ? foot.columns() : []);
  const maxColumns = max(columnsPerRow) || 1; //.reduce((max, c) => (c > max ? c : max), 0);
  const colAlignStat: AlignmentFrequency[] = Array(maxColumns);
  for (let i = 0; i < maxColumns; i++) {
    colAlignStat[i] = {
      AlignDefault: 0,
      AlignLeft: 0,
      AlignRight: 0,
      AlignCenter: 0,
    };
  }
  let rows = 0;
  bodies.forEach((body) => {
    body.rows.forEach((row) => {
      rows++;
      let col = 0;
      row.cells.forEach((cell) => {
        const { alignment, colspan } = cell;
        const align = alignment || 'AlignDefault';
        const span = colspan || 1;
        for (let c = 0; c < span; c++) {
          const colIndex = col + c;
          try {
            if (colIndex < colAlignStat.length)
              colAlignStat[colIndex][align] += 1 / span;
          } catch {
            console.log(colIndex);
          }
        }
        col = col + span;
      });
    });
  });
  if (rows > 0) {
    colAlignStat.forEach((stat) => {
      stat.AlignDefault /= rows;
      stat.AlignCenter /= rows;
      stat.AlignLeft /= rows;
      stat.AlignRight /= rows;
    });
  }
  const colAlignments: Alignment[] = colAlignStat.map((cs, c) => {
    let maxFreq = 0;
    let alignment: Alignment = 'AlignDefault';
    Object.entries(colAlignStat[c]).forEach(([align, freq]) => {
      if (freq > maxFreq) {
        alignment = align as Alignment;
        maxFreq = freq;
      }
    });
    return alignment;
  });
  return colAlignments;
}

export function colSpecToString(colSpec: PmColSpec): string {
  const alignment = colSpec.alignment || 'AlignDefault';
  const colwidth =
    colSpec.colwidth === 0 ? 'ColWidthDefault' : colSpec.colwidth;
  return `{alignment: ${alignment}, colwidth: ${colwidth}}`;
}

export function colSpecToCompactString(colSpec: PmColSpec): string {
  const align = pandocAlignmentToTextAlign(colSpec.alignment) || 'def';
  const colWidth =
    colSpec.colwidth === 0 ? 'def' : Math.round(colSpec.colwidth * 100) + '%';
  return `(${align},${colWidth})`;
}

export function pmColSpecsToPandoc(colspecs: PmColSpec[]): ColSpec[] {
  return colspecs
    ? colspecs.map(
      (cs) => new ColSpec((cs.alignment || 'AlignDefault') as Alignment, cs.colwidth),
    )
    : [];
}

export function pmColSpecsToWidths(
  colspecs: PmColSpec[],
  tableWidth: number,
): number[] {
  let freeShare = colspecs.reduce(
    (freeshare, cs) => freeshare - cs.colwidth,
    1,
  );
  freeShare = freeShare <= 0 ? 0.1 : freeShare;
  const freeColumns = colspecs.reduce(
    (freecols, cs) => (cs.colwidth > 0 ? freecols : freecols + 1),
    0,
  );
  const freeColAutoWidth =
    freeColumns > 0 ? Math.round((freeShare * tableWidth) / freeColumns) : 0;
  return colspecs.map(({ colwidth: w }) =>
    w > 0 ? w * tableWidth : freeColAutoWidth,
  );
}
