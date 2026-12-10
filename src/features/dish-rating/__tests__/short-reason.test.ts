import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { parseMenuText } from '@/features/menu-input/parse-menu';

import { buildRatingInput } from '../build-input';
import { rateDish } from '../rate-dish';
import { shortReason } from '../short-reason';
import { EMPTY_VERDICT } from '../types';

const reasonOf = (name: string, verdict = EMPTY_VERDICT) => {
  const item = parseMenuText(name, dishKnowledge)[0];
  return shortReason(rateDish(buildRatingInput(item, dishKnowledge), verdict), item);
};

describe('short reason on the dish card', () => {
  it('names the stated allergen', () => {
    expect(reasonOf('Poulet aux cacahuètes')).toBe('Enthält Erdnuss');
  });

  it('names the hidden ingredient for unclear dishes', () => {
    expect(reasonOf('Steak frites')).toMatch(/möglich$/);
  });

  it('says why the staff ruled a dish out', () => {
    expect(reasonOf('Steak frites', { ...EMPTY_VERDICT, crossContamination: 'present' })).toBe(
      'Laut Personal nicht ohne Erdnuss und Lupine möglich',
    );
    expect(reasonOf('Steak frites', { ...EMPTY_VERDICT, peanut: 'unknown' })).toBe('Personal kann es nicht garantieren');
  });
});
