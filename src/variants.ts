import { VariantProp } from "./elements";

export interface DisplayedVariant {
  end: number;
  id: string;
  insertionStart: number;
  name: string;
  start: number;
}

const byEnd = (variants: VariantProp[]) => [...variants].sort((a, b) => a.end - b.end);

export const toDisplayIndex = (variants: VariantProp[], index: number, isEnd = false) =>
  variants.reduce(
    (shifted, v) => (v.end < index || (v.end === index && !isEnd) ? shifted + v.alt.length : shifted),
    index,
  );

export const toReferenceIndex = (variants: VariantProp[], index: number) => {
  let shift = 0;
  for (const v of byEnd(variants)) {
    const insertionStart = v.end + shift;
    if (index <= insertionStart) break;
    if (index <= insertionStart + v.alt.length) return v.end;
    shift += v.alt.length;
  }
  return index - shift;
};

export const applyVariants = (seq: string, variants: VariantProp[]) =>
  byEnd(variants).reduceRight((edited, v) => edited.slice(0, v.end) + v.alt + edited.slice(v.end), seq);

const describe = (v: VariantProp, removedBases: string) => {
  if (v.start === v.end) return `Insertion after ${v.start}: ${v.alt}`;
  const positions = v.end - v.start === 1 ? `${v.end}` : `${v.start + 1}-${v.end}`;
  if (!v.alt) return `Deletion of ${positions}: ${removedBases}`;
  return `Replacement of ${positions}: ${removedBases} → ${v.alt}`;
};

export const displayVariants = (variants: VariantProp[], displayedSeq: string): DisplayedVariant[] =>
  variants.map((v, i) => {
    const insertionStart = toDisplayIndex(variants, v.end, true);
    const start = insertionStart - (v.end - v.start);
    return {
      end: insertionStart + v.alt.length,
      id: `variant-${i}-${v.start}-${v.end}`,
      insertionStart,
      name: describe(v, displayedSeq.slice(start, insertionStart)),
      start,
    };
  });
