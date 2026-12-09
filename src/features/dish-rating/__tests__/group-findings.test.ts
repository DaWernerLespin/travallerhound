import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { BISTRO_SAISON_MENU } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';

import { buildRatingInput } from '../build-input';
import { groupFindings } from '../group-findings';
import { rateDish } from '../rate-dish';
import { EMPTY_VERDICT } from '../types';

const tarte = parseMenuText(BISTRO_SAISON_MENU.text, dishKnowledge).find((i) => i.name === 'Tarte citron')!;
const input = buildRatingInput(tarte, dishKnowledge);

describe('dish screen: risks grouped by allergen', () => {
  it('peanut first, then lupin, each ingredient and each explanation once', () => {
    const groups = groupFindings(rateDish(input).findings);
    expect(groups.map((g) => g.key)).toEqual(['peanut', 'lupin']);
    const lupin = groups[1];
    expect(new Set(lupin.items).size).toBe(lupin.items.length);
    expect(lupin.notes.length).toBe(1);
  });

  it('staff answers about contact get their own group', () => {
    const groups = groupFindings(rateDish(input, { ...EMPTY_VERDICT, crossContamination: 'present' }).findings);
    expect(groups.find((g) => g.key === 'contact')?.level).toBe('contains');
  });
});
