import { ALLERGEN_LABEL } from './rate-dish';
import type { Finding } from './types';

export type RiskGroupKey = 'peanut' | 'lupin' | 'contact' | 'other';

/** Findings of one dish, grouped by what the traveller has to look out for. */
export type RiskGroup = {
  key: RiskGroupKey;
  title: string;
  /** Worst level in the group. */
  level: Finding['level'];
  /** German ingredient names, each once. */
  items: string[];
  /** Explanations, each once (the same note used to repeat for every pastry ingredient). */
  notes: string[];
};

const ORDER: RiskGroupKey[] = ['peanut', 'lupin', 'contact', 'other'];
const TITLE: Record<RiskGroupKey, string> = {
  peanut: ALLERGEN_LABEL.peanut,
  lupin: ALLERGEN_LABEL.lupin,
  contact: 'Kontakt',
  other: 'Unklar',
};
const SEVERITY: Record<Finding['level'], number> = { none: 0, hidden: 1, unknown: 2, contains: 3 };

function keyOf(finding: Finding): RiskGroupKey {
  if (finding.allergen) return finding.allergen;
  return /Kreuzkontamination/.test(finding.text) ? 'contact' : 'other';
}

/**
 * Groups a dish's findings by allergen instead of by source, so each risk and each explanation appears once.
 * Order: peanut, lupin, contact (cross-contamination), other (e.g. unknown ingredients).
 */
export function groupFindings(findings: Finding[]): RiskGroup[] {
  const groups = new Map<RiskGroupKey, RiskGroup>();
  for (const finding of findings) {
    const key = keyOf(finding);
    const group = groups.get(key) ?? { key, title: TITLE[key], level: finding.level, items: [], notes: [] };
    if (SEVERITY[finding.level] > SEVERITY[group.level]) group.level = finding.level;
    if (finding.ingredient && !group.items.includes(finding.ingredient.de)) group.items.push(finding.ingredient.de);
    const note = finding.ingredient && !finding.text.startsWith('Das Personal') ? finding.ingredient.note : finding.text;
    if (note && !group.notes.includes(note)) group.notes.push(note);
    groups.set(key, group);
  }
  return ORDER.flatMap((key) => (groups.has(key) ? [groups.get(key)!] : []));
}
