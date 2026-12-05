import type { DishStatus } from '@/features/dish-rating/types';

import { colors } from './theme';

type StatusLook = { label: string; short: string; color: string; background: string };

/**
 * One wording everywhere (badge, detail, explainer). Labels say what the traveller can do next and stay hopeful
 * wherever a dish can still be ordered: red = not for you, orange = low chance, light green = good chance
 * (still ask), strong green = orderable, only once the staff confirmed it.
 */
export const STATUS_LOOK: Record<DishStatus, StatusLook> = {
  unsafe: { label: 'Nicht geeignet für dich', short: 'Nicht geeignet', color: colors.red, background: colors.redSoft },
  undefined: { label: 'Geringe Chance, mit dem Personal klären', short: 'Geringe Chance', color: colors.orangeText, background: colors.orangeSoft },
  likely_safe: { label: 'Gute Chance, kurz bestätigen lassen', short: 'Gute Chance', color: colors.lightGreenText, background: colors.lightGreenSoft },
  safe: { label: 'Bestellbar, vom Personal bestätigt', short: 'Bestellbar', color: colors.green, background: colors.greenSoft },
};

/** Shown while a dish is still being checked: everything starts red. */
export const SCANNING_LOOK: StatusLook = { label: 'Wird geprüft', short: 'Prüfe …', color: colors.red, background: colors.redSoft };
