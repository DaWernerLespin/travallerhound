import type { MenuItem } from './types';

/** German line under the French dish name. */
export function germanLabel(item: MenuItem): string {
  if (item.generic) return `Oberbegriff: ${item.generic.meaning}`;
  return item.match?.dish.de ?? 'Unbekanntes Gericht';
}

/** Main name for the traveller (German first): the German dish name, the meaning of a category, else the menu name. */
export function germanTitle(item: MenuItem): string {
  if (item.match) return item.match.dish.de + portionOf(item.name);
  if (item.generic) return item.generic.meaning.replace(/^./, (c) => c.toUpperCase());
  return item.name;
}

/** The French original under the German name; empty when the German title already is the menu name. */
export function frenchOriginal(item: MenuItem): string {
  return germanTitle(item) === item.name ? '' : item.name;
}

/** Half or whole portion named on the menu ("1/2 Saint Marcelin", "… entier"), so both lines can be told apart. */
function portionOf(name: string): string {
  if (/^(1\/2|½|demi)\b/i.test(name.trim())) return ', halb';
  if (/\bentier\b/i.test(name)) return ', ganz';
  return '';
}
