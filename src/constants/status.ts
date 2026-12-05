import type { DishStatus } from '@/features/dish-rating/types';

import { colors } from './theme';

/**
 * `color`: text and dots on a white or grey surface (reason lines, explainer).
 * `background` / `foreground` / `border`: the badge. Final states (unsafe, safe) are filled, open states outlined.
 */
type StatusLook = { label: string; short: string; color: string; background: string; foreground: string; border?: string };

/**
 * One wording everywhere (badge, detail, explainer). Labels say what the traveller can do next and stay hopeful
 * wherever a dish can still be ordered: red = not for you, yellow = low chance, light green = good chance
 * (still ask), strong green = orderable, only once the staff confirmed it.
 */
export const STATUS_LOOK: Record<DishStatus, StatusLook> = {
  unsafe: { label: 'Nicht geeignet für dich', short: 'Nicht geeignet', color: colors.statusRed, background: colors.statusRed, foreground: colors.white },
  undefined: {
    label: 'Geringe Chance, mit dem Personal klären',
    short: 'Geringe Chance',
    color: colors.statusYellowText,
    background: colors.white,
    foreground: colors.statusYellowText,
    border: colors.statusYellowLine,
  },
  likely_safe: {
    label: 'Gute Chance, kurz bestätigen lassen',
    short: 'Gute Chance',
    color: colors.statusGreenText,
    background: colors.white,
    foreground: colors.statusGreenText,
    border: colors.statusGreenLine,
  },
  safe: { label: 'Bestellbar, vom Personal bestätigt', short: 'Bestellbar', color: colors.statusGreen, background: colors.statusGreen, foreground: colors.white },
};

/** Shown while a dish is still being checked: everything starts red. */
export const SCANNING_LOOK: StatusLook = {
  label: 'Wird geprüft',
  short: 'Prüfe …',
  color: colors.statusRed,
  background: colors.white,
  foreground: colors.statusRed,
  border: colors.statusScanLine,
};
