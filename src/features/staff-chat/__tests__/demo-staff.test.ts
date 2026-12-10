import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { DEMO_MENUS } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';
import type { WishState } from '@/features/order/order-state';

import { RESTAURANT_STAFF } from '../demo-staff';
import { simulateDish } from '../simulate';

/** Plays the whole conversation for every dish of a demo menu with the prepared staff answers. */
function simulate(menuId: string): Record<string, WishState> {
  const menu = DEMO_MENUS.find((m) => m.id === menuId)!;
  const persona = RESTAURANT_STAFF[menuId];
  const result: Record<string, WishState> = {};
  for (const item of parseMenuText(menu.text, dishKnowledge)) result[item.name] = simulateDish(item, persona);
  return result;
}

const count = (result: Record<string, WishState>, state: WishState) => Object.values(result).filter((s) => s === state).length;

describe('demo restaurant staff', () => {
  it('has prepared answers for every demo menu', () => {
    for (const menu of DEMO_MENUS) expect(RESTAURANT_STAFF[menu.id]).toBeDefined();
  });

  it.each([
    ['brasserie', 5],
    ['chouchou', 16],
    ['bistro-saison', 12],
    ['tgv-bistro', 8],
    ['desserts-marocains', 7],
    ['grande-brasserie', 52],
  ])('%s: %i orderable dishes', (menuId, orderable) => {
    expect(count(simulate(menuId), 'confirmed')).toBe(orderable);
  });

  it('Brasserie (indifferent): only simple dishes and homemade desserts without flour', () => {
    const result = simulate('brasserie');
    expect(result['Moules marinières']).toBe('confirmed');
    expect(result['Mousse au chocolat']).toBe('confirmed');
    expect(result['Steak frites maison']).toBe('dropped');
    expect(result['Crêpe sans gluten au sucre']).toBe('dropped');
  });

  it('Chouchou (very helpful): bread or nuts left out, charcuterie and pastry not possible', () => {
    const result = simulate('chouchou');
    expect(result['Les escargots coquilles']).toBe('confirmed');
    expect(result['Salade Cesar']).toBe('confirmed');
    expect(result['Assiette de charcuterie']).toBe('dropped');
    expect(result['Croustillant de chèvre noix et basilic, salade verte']).toBe('dropped');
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
