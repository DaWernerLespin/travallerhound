import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { DEMO_MENUS } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';

import { guestsWhoAte } from '../guests';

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
