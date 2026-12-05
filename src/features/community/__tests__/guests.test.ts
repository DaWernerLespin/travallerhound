import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import type { DishRating } from '@/features/dish-rating/types';
import { DEMO_MENUS } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';

import { guestsWhoAte, withGuestFeedback } from '../guests';

const itemsOf = (menuId: string) => parseMenuText(DEMO_MENUS.find((m) => m.id === menuId)!.text, dishKnowledge);

describe('feedback from other allergic guests (demo data)', () => {
  it('only for dishes the staff of that restaurant would confirm', () => {
    const items = itemsOf('bistro-saison');
    const risotto = items.find((i) => i.name === 'Risotto aux champignons')!;
    const moelleux = items.find((i) => i.name === 'Moelleux au chocolat')!;
    expect(guestsWhoAte('bistro-saison', risotto)).toBeGreaterThanOrEqual(3);
    expect(guestsWhoAte('bistro-saison', moelleux)).toBeNull();
  });

  it('is the same number every time', () => {
    const risotto = itemsOf('bistro-saison').find((i) => i.name === 'Risotto aux champignons')!;
    expect(guestsWhoAte('bistro-saison', risotto)).toBe(guestsWhoAte('bistro-saison', risotto));
  });

  it('never for the indifferent brasserie or typed menus', () => {
    for (const item of itemsOf('brasserie')) expect(guestsWhoAte('brasserie', item)).toBeNull();
    expect(guestsWhoAte(null, itemsOf('brasserie')[0])).toBeNull();
  });
});

describe('feedback lifts the status (coherence)', () => {
  const base: DishRating = { status: 'undefined', reason: 'Béchamelsauce: Lupine möglich.', findings: [], checks: [] };

  it('"Geringe Chance" with feedback becomes "Gute Chance", never "Bestellbar"', () => {
    expect(withGuestFeedback({ ...base }, 6).status).toBe('likely_safe');
  });

  it('no feedback, unsafe or confirmed dishes stay as they are', () => {
    expect(withGuestFeedback({ ...base }, null).status).toBe('undefined');
    expect(withGuestFeedback({ ...base, status: 'unsafe' }, 6).status).toBe('unsafe');
    expect(withGuestFeedback({ ...base, status: 'safe' }, 6).status).toBe('safe');
  });
});
