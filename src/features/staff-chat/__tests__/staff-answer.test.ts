import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';
import { rateDish } from '@/features/dish-rating/rate-dish';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { DEMO_MENUS } from '@/features/menu-input/demo-menus';
import { parseMenuText } from '@/features/menu-input/parse-menu';

import { applyDishAnswer, isFinalAnswer } from '../conversation';
import { RESTAURANT_STAFF } from '../demo-staff';
import { answerLine, joinNames, personaDishAnswer, roundAnswer } from '../staff-answer';

const findingsOf = (name: string) => {
  const [item] = parseMenuText(name, dishKnowledge);
  return { item, findings: rateDish(buildRatingInput(item, dishKnowledge)).findings };
};

describe('answer for a whole dish', () => {
  it('never makes a dish safe from "no" or "don\'t know"', () => {
    const { item, findings } = findingsOf('Steak frites');
    const input = buildRatingInput(item, dishKnowledge);
    expect(rateDish(input, applyDishAnswer(findings, { kind: 'no' })).status).toBe('unsafe');
    expect(rateDish(input, applyDishAnswer(findings, { kind: 'unsure' })).status).not.toBe('safe');
  });

  it('only safe, no and unsure are final; a change waits for the traveller, "without" for a replacement', () => {
    expect(isFinalAnswer({ kind: 'safe' })).toBe(true);
    expect(isFinalAnswer({ kind: 'no' })).toBe(true);
    expect(isFinalAnswer({ kind: 'unsure' })).toBe(true);
    expect(isFinalAnswer({ kind: 'change', noteId: 'sans-sauce' })).toBe(false);
    expect(isFinalAnswer({ kind: 'without', componentId: 'x' })).toBe(false);
    expect(isFinalAnswer(undefined)).toBe(false);
  });

  it('indifferent staff says yes only to dishes without hidden risks or flour-free desserts', () => {
    const menu = DEMO_MENUS.find((m) => m.id === 'brasserie');
    const persona = RESTAURANT_STAFF.brasserie;
    if (!menu || !persona) throw new Error('demo data missing');
    const answers = parseMenuText(menu.text, dishKnowledge).map((item) => {
      const findings = rateDish(buildRatingInput(item, dishKnowledge)).findings;
      return [item.name, personaDishAnswer(persona, item, findings).kind];
    });
    expect(Object.fromEntries(answers)['Steak frites maison']).toBe('unsure');
    expect(Object.fromEntries(answers)['Crème brûlée']).toBe('safe');
  });

  it('a declined change is final', () => {
    expect(isFinalAnswer({ kind: 'declined' })).toBe(true);
  });
});

describe('what the staff says', () => {
  it('answers dish first, one line per dish', () => {
    const { item, findings } = findingsOf('Steak frites');
    const line = answerLine(item, { kind: 'no' }, findings);
    expect(line.fr).toBe(`${item.name} : non, malheureusement pas.`);
    expect(roundAnswer([line, line]).de).toBe(`${line.de}\n${line.de}`);
  });

  it('lists dishes naturally', () => {
    expect(joinNames(['A'], 'und')).toBe('A');
    expect(joinNames(['A', 'B', 'C'], 'und')).toBe('A, B und C');
  });
});
