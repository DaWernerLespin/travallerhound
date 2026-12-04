import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { DEMO_MENUS } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';
import type { WishState } from '@/features/order/order-state';

import { RESTAURANT_STAFF } from '../demo-staff';
import { simulateDish, simulateKitchen } from '../simulate';

/** Plays the whole conversation for every dish of a demo menu with the prepared staff answers. */
function simulate(menuId: string): Record<string, WishState> {
  const menu = DEMO_MENUS.find((m) => m.id === menuId)!;
  const persona = RESTAURANT_STAFF[menuId];
  const kitchen = simulateKitchen(persona);
  const result: Record<string, WishState> = {};
  for (const item of parseMenuText(menu.text, dishKnowledge)) result[item.name] = simulateDish(item, persona, kitchen);
  return result;
}

const count = (result: Record<string, WishState>, state: WishState) => Object.values(result).filter((s) => s === state).length;

describe('demo restaurant staff', () => {
  it('has prepared answers for every demo menu', () => {
    for (const menu of DEMO_MENUS) expect(RESTAURANT_STAFF[menu.id]).toBeDefined();
  });

  // Same results as before the general kitchen questions (M4): asking once per visit must not change any outcome.
  it.each([
    ['brasserie', 0],
    ['chouchou', 22],
    ['bistro-saison', 10],
    ['tgv-bistro', 8],
    ['desserts-marocains', 7],
    ['grande-brasserie', 52],
  ])('%s: %i orderable dishes', (menuId, orderable) => {
    expect(count(simulate(menuId), 'confirmed')).toBe(orderable);
  });

  it('Brasserie (indifferent): nothing can be ordered', () => {
    expect(count(simulate('brasserie'), 'confirmed')).toBe(0);
  });

  it('Chouchou (very helpful): every dish without a stated allergen can be ordered', () => {
    const result = simulate('chouchou');
    expect(count(result, 'dropped')).toBe(0);
  });

  it('Bistro de saison (cross-contamination in desserts): mains yes, desserts no', () => {
    const result = simulate('bistro-saison');
    expect(result['Risotto aux champignons']).toBe('confirmed');
    expect(result['Moelleux au chocolat']).toBe('dropped');
  });

  it('TGV bistro (packaged): savoury yes, sweets and snacks no', () => {
    const result = simulate('tgv-bistro');
    expect(result['Quiche Lorraine']).toBe('confirmed');
    expect(result['Fondant au chocolat']).toBe('dropped');
    expect(result['Chips cuites au chaudron']).toBe('dropped');
  });

  it('Moroccan desserts (nut kitchen): fruit yes, pastry no', () => {
    const result = simulate('desserts-marocains');
    expect(result['Ananas frais']).toBe('confirmed');
    expect(result['Pâtisserie orientale']).toBe('dropped');
  });

  it('Grande brasserie (peanut-oil fryer): fries swapped for salad, other fried food out', () => {
    const result = simulate('grande-brasserie');
    expect(result['Moules frites']).toBe('confirmed');
    expect(result['Calamars frits']).toBe('dropped');
  });
});
