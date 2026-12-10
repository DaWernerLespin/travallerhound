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
    // The allergen itself ("Erdnuss" under "Erdnuss") isn't repeated as an ingredient.
    const name = finding.ingredient?.de;
    if (name && name !== group.title && !group.items.includes(name)) group.items.push(name);
    const note = finding.ingredient && !finding.text.startsWith('Das Personal') ? finding.ingredient.note : finding.text;
    // Lupin notes all say the same (flour may contain lupin flour): one is enough per dish.
    const repeatsLupin = key === 'lupin' && group.notes.some((n) => n.includes('Lupinenmehl')) && note?.includes('Lupinenmehl');
    if (note && !repeatsLupin && !group.notes.includes(note)) group.notes.push(note);
    groups.set(key, group);
  }
  return ORDER.flatMap((key) => (groups.has(key) ? [groups.get(key)!] : []));
}
