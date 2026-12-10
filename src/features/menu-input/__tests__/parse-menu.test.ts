import { describe, expect, it } from '@jest/globals';

import { dishKnowledge } from '@/features/dish-db';

import { germanTitle } from '../german-label';
import { parseMenuText } from '../parse-menu';

describe('typed menus', () => {
  it('reads a whole-euro price at the end of a line, the same as one with cents', () => {
    const [steak, salad] = parseMenuText('Steak frites 18\nSalade niçoise 14,50 €', dishKnowledge);
    expect(steak.name).toBe('Steak frites');
    expect(steak.price).toBe('18,00');
    expect(salad.price).toBe('14,50');
  });

  it('keeps a number at the start of the name ("8 Escargots")', () => {
    const [snails] = parseMenuText('8 Escargots: chorizo 12,00', dishKnowledge);
    expect(snails.name).toBe('8 Escargots');
  });

  it('tells a half and a whole portion apart in German', () => {
    const [half, whole] = parseMenuText('1/2 Saint Marcelin 4,50\nSaint Marcelin entier 8,00', dishKnowledge);
    expect(germanTitle(half)).toMatch(/, halb$/);
    expect(germanTitle(whole)).toMatch(/, ganz$/);
  });
});
