import type { MenuItem } from '@/features/menu-input/types';

import { ALLERGEN_LABEL } from './rate-dish';
import type { DishRating, Finding } from './types';

const ALLERGENS_BOTH = 'Erdnuss oder Lupine';

const allergenOf = (finding: Finding) => (finding.allergen ? ALLERGEN_LABEL[finding.allergen] : ALLERGENS_BOTH);

/**
 * One short German line per dish: why it has its status. Shown on the dish card under the name,
 * and as the reason why a dish can't be ordered. The detail screen keeps the full explanation.
 */
export function shortReason(rating: DishRating, item: Pick<MenuItem, 'generic' | 'match'>): string {
  const { findings } = rating;
  switch (rating.status) {
    case 'safe':
      return 'Vom Personal bestätigt';
    case 'likely_safe': {
      // Lifted by feedback from similar users: the open risk stays visible (the shared question covers it).
      const hidden = rating.liftedByGuests ? findings.find((f) => f.level === 'hidden' && f.ingredient) : undefined;
      if (hidden?.ingredient) return `${hidden.ingredient.de}: ${allergenOf(hidden)} möglich`;
      return rating.liftedByGuests ? 'Zutaten offen' : 'Keine typischen Risiken gefunden';
    }
    case 'unsafe': {
      if (rating.reason.startsWith('Du hast')) return 'Von dir als nicht sicher markiert';
      const stated = findings.find((f) => f.level === 'contains' && f.source !== 'staff');
      if (stated?.ingredient) {
        return stated.text.startsWith('Das Personal sagt')
          ? `Laut Personal: ${stated.ingredient.de} mit ${allergenOf(stated)}`
          : stated.ingredient.de === allergenOf(stated)
            ? `Enthält ${stated.ingredient.de}`
            : `Enthält ${stated.ingredient.de} (${allergenOf(stated)})`;
      }
      if (stated) return `Enthält ${allergenOf(stated)}`;
      const staffSays = findings.find((f) => f.source === 'staff' && f.level === 'contains');
      if (staffSays) {
        return staffSays.allergen ? `Laut Personal mit ${allergenOf(staffSays)}` : 'Laut Personal nicht ohne Erdnuss und Lupine möglich';
      }
      if (findings.some((f) => f.source === 'staff' && f.level === 'unknown')) return 'Personal kann es nicht garantieren';
      return 'Nicht sicher';
    }
    case 'undefined': {
      if (item.generic) return 'Oberbegriff: welches Gericht genau, ist offen';
      const hidden = findings.find((f) => f.level === 'hidden' && f.ingredient);
      if (hidden?.ingredient) return `${hidden.ingredient.de}: ${allergenOf(hidden)} möglich`;
      if (!item.match) return 'Gericht unbekannt, Zutaten offen';
      if (findings.some((f) => f.level === 'unknown')) return 'Unbekannte Zutat auf der Karte';
      return 'Noch offen';
    }
  }
}
