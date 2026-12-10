import type { DishKnowledge } from '@/features/dish-db/knowledge';
import type { Ingredient } from '@/features/dish-db/types';
import type { MenuItem } from '@/features/menu-input/types';

import type { RatingInput } from './types';

/** Side dishes: a typical side from the database only applies if the menu doesn't name its own. */
const SIDES = new Set(['frites', 'pommes-sarladaises', 'pomme-de-terre', 'puree-ing', 'riz', 'legumes', 'pates', 'salade']);

export function buildRatingInput(item: MenuItem, knowledge: DishKnowledge): RatingInput {
  const dbDish = item.match?.dish;
  const menuHasSide = item.menuIngredients.some((ingredient) => SIDES.has(ingredient.id));
  const dbIngredients = (dbDish?.ingredientIds ?? [])
    .map((id) => knowledge.ingredientById(id))
    .filter((ingredient): ingredient is Ingredient => ingredient !== undefined)
    // e.g. "Magret de canard: tatin de légumes": the menu's side replaces the typical fries.
    .filter((ingredient) => !menuHasSide || !SIDES.has(ingredient.id) || item.menuIngredients.some((m) => m.id === ingredient.id));
  return {
    dbDish,
    generic: item.generic,
    dbIngredients,
    menuIngredients: item.menuIngredients,
    unknownMenuItems: item.unknownMenuItems,
    nameIngredients: item.nameIngredients,
  };
}
