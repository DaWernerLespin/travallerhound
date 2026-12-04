import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { rateDish } from '@/features/dish-rating/rate-dish';
import { EMPTY_VERDICT } from '@/features/dish-rating/types';
import { parseMenuText } from '@/features/menu-input/parse-menu';

import { buildQuestions, effectiveVerdict, isAnswered } from '../conversation';
import { PhraseTableTranslator } from '../phrases';
import { EMPTY_KITCHEN } from '../types';

const steakFrites = parseMenuText('Steak frites', dishKnowledge)[0];
const input = buildRatingInput(steakFrites, dishKnowledge);
const findings = rateDish(input).findings;
const questions = buildQuestions(steakFrites.name, findings);

describe('general kitchen questions (asked once per visit)', () => {
  it('"never" for peanut, lupin and contact answers every question of a dish', () => {
    const kitchen = { peanut: 'absent', lupin: 'absent', cross: 'absent' } as const;
    const verdict = effectiveVerdict(EMPTY_VERDICT, kitchen, findings);
    expect(questions.every((q) => isAnswered(q, verdict))).toBe(true);
    expect(rateDish(input, verdict).status).toBe('safe');
  });

  it('"yes" or "unknown" changes nothing: the dish questions stay', () => {
    const kitchen = { peanut: 'present', lupin: 'unknown', cross: 'present' } as const;
    expect(effectiveVerdict(EMPTY_VERDICT, kitchen, findings)).toEqual(EMPTY_VERDICT);
  });

  it('"no peanuts" alone still asks the dish about lupin', () => {
    const verdict = effectiveVerdict(EMPTY_VERDICT, { ...EMPTY_KITCHEN, peanut: 'absent' }, findings);
    const allergens = questions.find((q) => q.topic === 'allergens')!;
    expect(verdict.peanut).toBe('absent');
    expect(isAnswered(allergens, verdict)).toBe(false);
  });

  it('a dish answer wins over the general answer', () => {
    const kitchen = { peanut: 'absent', lupin: 'absent', cross: 'absent' } as const;
    const verdict = effectiveVerdict({ ...EMPTY_VERDICT, crossContamination: 'present' }, kitchen, findings);
    expect(rateDish(input, verdict).status).toBe('unsafe');
  });

  it('asks about contact in plain words, not "cross-contamination"', async () => {
    const translator = new PhraseTableTranslator();
    const cross = questions.find((q) => q.topic === 'cross')!;
    expect(await translator.render(cross.phrase, 'de')).toContain('jemals mit Erdnüssen oder Lupinenmehl in Kontakt');
    expect(await translator.render(cross.phrase, 'fr')).not.toContain('contamination');
  });
});
