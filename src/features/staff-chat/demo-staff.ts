import type { Finding } from '@/features/dish-rating/types';
import type { MenuItem } from '@/features/menu-input/types';
import { normalizeFrench } from '@/lib/text';

import type { Question } from './types';

/**
 * Demo only: how the staff of each demo restaurant answers (prepared in advance, as agreed with Jana).
 * Each restaurant has its own attitude, so all paths of the app show up in a test.
 * In the demo the staff is virtual: it answers by itself as prepared here. Real staff answer in their own words
 * (for now typed and translated, later spoken); then the traveller decides per dish.
 */
export type ScriptedAnswer = { replyId: string; noteId?: string };

export type StaffContext = { question: Question; item: MenuItem; findings: Finding[] };

export type StaffPersona = {
  /** Short German description, shown in the demo hint. */
  label: string;
  /** Says "I'll ask in the kitchen" before answering (helpful staff); the indifferent staff doesn't. */
  checksKitchen: boolean;
  /**
   * Changes the staff doesn't offer by itself: it only says which part can't be used (e.g. the fries),
   * and names the replacement when the traveller asks for one.
   */
  withholdsReplacement?: string[];
  /** Answer to one of the dish's detail questions; used to derive the answer for the whole dish (staff-answer.ts). */
  answer: (context: StaffContext) => ScriptedAnswer;
};

type Category = 'fries' | 'fried' | 'dressing' | 'flour' | 'nut';

const FRIES = new Set(['frites', 'pommes-sarladaises', 'chips']);
const FRIED = new Set(['friture', 'pommes-dauphines', 'nuggets-ing', 'cordon-bleu-ing', 'banane-plantain']);
const DRESSING = new Set([
  'huile', 'vinaigrette', 'mayonnaise', 'sauce-cesar', 'aioli-ing', 'remoulade', 'gribiche', 'sauce-mayo-epicee',
  'vinaigrette-moutarde', 'sauce-tartare', 'sauce-cocktail', 'rouille', 'pistou', 'huile-noix',
]);

/** What kind of hidden risk a dish has, from its rating findings (before any staff answer). */
export function riskCategories(findings: Finding[]): Set<Category> {
  const categories = new Set<Category>();
  for (const finding of findings) {
    const id = finding.ingredient?.id;
    if (!id || finding.level !== 'hidden') continue;
    if (FRIES.has(id)) categories.add('fries');
    else if (FRIED.has(id)) categories.add('fried');
    else if (DRESSING.has(id)) categories.add('dressing');
    else if (finding.allergen === 'lupin') categories.add('flour');
    else categories.add('nut');
  }
  return categories;
}

const SWEET_SECTIONS = ['dessert', 'glace', 'coupe', 'gateau', 'brioche', 'gourmandise', 'encas', 'douceur', 'patisserie'];
const isSweetOrSnack = (item: MenuItem) => {
  const section = normalizeFrench(item.section ?? '');
  return SWEET_SECTIONS.some((word) => section.includes(word));
};

const byTopic = (
  context: StaffContext,
  answers: { allergens: () => ScriptedAnswer; cross: () => ScriptedAnswer; ingredient: () => ScriptedAnswer },
) => {
  return answers[context.question.topic]();
};

/**
 * Doesn't care much: confirms only what it knows for sure (dishes without hidden risks, homemade desserts
 * without flour), says "je ne sais pas" to everything else.
 */
const INDIFFERENT: StaffPersona = {
  label: 'gleichgültig, bestätigt nur Einfaches',
  checksKitchen: false,
  answer: (context) => {
    const categories = riskCategories(context.findings);
    const knows = categories.size === 0 || (isSweetOrSnack(context.item) && !categories.has('flour'));
    return byTopic(context, {
      allergens: () => ({ replyId: knows ? 'none' : 'unknown' }),
      cross: () => ({ replyId: knows ? 'cross-none' : 'unknown' }),
      ingredient: () => ({ replyId: knows ? 'ingredient-no' : 'unknown' }),
    });
  },
};

/** Parts that are the dish itself (pastry, gratin crust, charcuterie): can't be left out, so the dish is out. */
const CORE_FLOUR = new Set(['charcuterie', 'pate-feuilletee', 'chapelure']);
/** Bread on the side can simply be left out. */
const BREAD_NOTE: Record<string, string> = { pain: 'sans-pain', toast: 'sans-pain', croutons: 'sans-croutons' };

/** The changes a dish needs to be safe in the very helpful kitchen, or null if it can't be made safe. */
function helpfulChanges(findings: Finding[]): string[] | null {
  const ids = new Set(findings.filter((f) => f.level === 'hidden').map((f) => f.ingredient?.id ?? ''));
  if ([...ids].some((id) => CORE_FLOUR.has(id))) return null;
  const changes = new Set<string>();
  for (const id of ids) if (BREAD_NOTE[id]) changes.add(BREAD_NOTE[id]);
  if (ids.has('noix')) changes.add('sans-fruits-coque');
  const categories = riskCategories(findings);
  if (categories.has('fries')) changes.add('salade-frites');
  else if (categories.has('fried')) changes.add('huile-propre');
  // Two changes at once would leave a different dish (e.g. chèvre chaud without toast and nuts): not offered.
  return changes.size > 1 ? null : [...changes];
}

/**
 * Very helpful and realistic: oil and dressings are made in house (no peanut oil), bread can be left out,
 * nuts too. Bought-in charcuterie, pastry and gratin crusts can't be guaranteed: "non".
 */
const VERY_HELPFUL: StaffPersona = {
  label: 'sehr hilfsbereit, lässt Brot oder Nüsse weg, Wurstwaren und Teig nicht möglich',
  checksKitchen: true,
  withholdsReplacement: ['salade-frites'],
  answer: (context) => {
    const changes = helpfulChanges(context.findings);
    const change = changes?.[0];
    const asked = context.question.ingredientId;
    const askedNeedsChange = asked !== undefined && (BREAD_NOTE[asked] === change || (asked === 'noix' && change === 'sans-fruits-coque'));
    return byTopic(context, {
      allergens: () => (changes === null ? { replyId: 'unknown' } : change ? { replyId: 'with-change', noteId: change } : { replyId: 'none' }),
      cross: () => ({ replyId: changes === null ? 'cross-possible' : 'cross-none' }),
      ingredient: () =>
        changes === null
          ? { replyId: 'unknown' }
          : askedNeedsChange || (change === 'salade-frites' && asked !== undefined)
            ? { replyId: 'with-change', noteId: change }
            : { replyId: 'ingredient-no' },
    });
  },
};

/** Helpful, but the pastry and the ice cream are made next to nuts: desserts can be cross-contaminated. */
const HELPFUL_CROSS: StaffPersona = {
  label: 'hilfsbereit, aber Desserts und Gebäck mit Kreuzkontamination',
  checksKitchen: true,
  answer: (context) => {
    const categories = riskCategories(context.findings);
    const risky = isSweetOrSnack(context.item) || categories.has('nut') || categories.has('flour');
    return byTopic(context, {
      allergens: () => ({ replyId: 'none' }),
      cross: () => ({ replyId: risky ? 'cross-possible' : 'cross-none' }),
      ingredient: () => ({ replyId: 'ingredient-no' }),
    });
  },
};

/** Ready-made products from packages: sweets and snacks "may contain traces of peanuts". */
const PACKAGED: StaffPersona = {
  label: 'Fertigprodukte: Süßes und Snacks mit Spurenhinweis',
  checksKitchen: true,
  answer: (context) => {
    const sweet = isSweetOrSnack(context.item);
    return byTopic(context, {
      allergens: () => ({ replyId: sweet ? 'traces' : 'none' }),
      cross: () => ({ replyId: sweet ? 'traces' : 'cross-none' }),
      ingredient: () => ({ replyId: sweet ? 'unknown' : 'ingredient-no' }),
    });
  },
};

/** Nut kitchen: oriental pastry with peanuts, nuts everywhere; only fruit is clean. */
const NUT_KITCHEN: StaffPersona = {
  label: 'Nussküche: Gebäck mit Erdnüssen, nur Obst ohne Kontakt',
  checksKitchen: true,
  answer: (context) => {
    const categories = riskCategories(context.findings);
    const pastry = context.findings.some((f) => f.ingredient?.id === 'patisserie');
    return byTopic(context, {
      allergens: () => ({ replyId: pastry && categories.has('nut') ? 'peanut' : categories.has('nut') ? 'traces' : 'none' }),
      cross: () => ({ replyId: categories.size > 0 ? 'cross-possible' : 'cross-none' }),
      ingredient: () => ({ replyId: categories.has('nut') ? 'ingredient-yes' : 'ingredient-no' }),
    });
  },
};

/** Helpful, but the fryer uses peanut oil: fries can be swapped for salad, other fried food is out. */
const PEANUT_FRYER: StaffPersona = {
  label: 'hilfsbereit, Fritteuse mit Erdnussöl: Pommes werden ersetzt',
  checksKitchen: true,
  withholdsReplacement: ['salade-frites'],
  answer: (context) => {
    const categories = riskCategories(context.findings);
    return byTopic(context, {
      allergens: () =>
        categories.has('fried')
          ? { replyId: 'peanut' }
          : categories.has('fries')
            ? { replyId: 'with-change', noteId: 'salade-frites' }
            : { replyId: 'none' },
      cross: () => ({ replyId: categories.has('fried') ? 'cross-possible' : 'cross-none' }),
      ingredient: () =>
        categories.has('fried')
          ? { replyId: 'ingredient-yes' }
          : categories.has('fries')
            ? { replyId: 'with-change', noteId: 'salade-frites' }
            : { replyId: 'ingredient-no' },
    });
  },
};

/** Demo menu id (= QR menu id) → how that restaurant's staff answers. */
export const RESTAURANT_STAFF: Record<string, StaffPersona> = {
  brasserie: INDIFFERENT,
  chouchou: VERY_HELPFUL,
  'bistro-saison': HELPFUL_CROSS,
  'tgv-bistro': PACKAGED,
  'desserts-marocains': NUT_KITCHEN,
  'grande-brasserie': PEANUT_FRYER,
};

export function staffPersona(menuId: string | null): StaffPersona | null {
  return menuId ? (RESTAURANT_STAFF[menuId] ?? null) : null;
}
