import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { rateDish } from '@/features/dish-rating/rate-dish';
import type { DishRating } from '@/features/dish-rating/types';
import { DEMO_MENUS } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';
import { RESTAURANT_STAFF } from '@/features/staff-chat/demo-staff';
import { simulateDish } from '@/features/staff-chat/simulate';
import { personaDishAnswer } from '@/features/staff-chat/staff-answer';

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

  it('never for typed menus', () => {
    expect(guestsWhoAte(null, itemsOf('brasserie')[0])).toBeNull();
  });

  // Feedback must never contradict the conversation: only dishes the staff confirms as they are, without a change.
  it.each(['brasserie', 'chouchou', 'bistro-saison', 'tgv-bistro', 'desserts-marocains', 'grande-brasserie'])(
    '%s: feedback only on dishes the staff confirms without a change',
    (menuId) => {
      const persona = RESTAURANT_STAFF[menuId];
      for (const item of itemsOf(menuId)) {
        if (guestsWhoAte(menuId, item) === null) continue;
        const findings = rateDish(buildRatingInput(item, dishKnowledge)).findings;
        expect(personaDishAnswer(persona, item, findings).kind).toBe('safe');
      }
    },
  );

  // Each shown restaurant has every case, so the list doesn't give away what the staff will say.
  it.each(['brasserie', 'chouchou', 'bistro-saison'])('%s: all kinds of dishes', (menuId) => {
    const persona = RESTAURANT_STAFF[menuId];
    const kinds = new Set<string>();
    for (const item of itemsOf(menuId)) {
      const rating = rateDish(buildRatingInput(item, dishKnowledge));
      const guests = guestsWhoAte(menuId, item);
      if (rating.status === 'undefined' && guests) kinds.add('gute chance by feedback');
      else if (rating.status === 'likely_safe' && !guests) kinds.add('gute chance without feedback');
      else if (rating.status === 'undefined') kinds.add('geringe chance');
      if (simulateDish(item, persona) !== 'confirmed') kinds.add('not orderable');
    }
    expect([...kinds].sort()).toEqual(['geringe chance', 'gute chance by feedback', 'gute chance without feedback', 'not orderable']);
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
