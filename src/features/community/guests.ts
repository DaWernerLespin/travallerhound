import { FEATURES } from '@/constants/features';
import type { DishRating } from '@/features/dish-rating/types';
import type { MenuItem } from '@/features/menu-input/types';
import { dishKnowledge } from '@/features/dish-db';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { rateDish } from '@/features/dish-rating/rate-dish';
import { RESTAURANT_STAFF } from '@/features/staff-chat/demo-staff';
import { simulateDish } from '@/features/staff-chat/simulate';
import { personaDishAnswer } from '@/features/staff-chat/staff-answer';

/**
 * Feedback from similar users (same allergies): "14 ähnliche Nutzer haben das hier gegessen".
 * "Similar" on purpose: users of the app without a peanut or lupin allergy must not inflate the number.
 *
 * DEMO DATA. The MVP has no users and stores nothing, so the numbers are simulated for the demo restaurants only:
 * a dish gets a number only if that restaurant's prepared staff confirms it as it is, without a change (so the
 * feedback never contradicts the conversation), and only about every second such dish has feedback (so the list
 * doesn't give away what the staff will say). Both are fixed pseudo-random per dish (same in every run).
 * The real product would count confirmed orders of other users in the same restaurant.
 */
const cache = new Map<string, number | null>();

/** Stable number between 3 and 40 for the same restaurant and dish. */
function stableCount(key: string): number {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return 3 + (hash % 38);
}

/**
 * About every second dish the staff confirms has feedback. The seed is chosen so each demo restaurant shows
 * both "Gute Chance" thanks to feedback and "Gute Chance" without it (checked by a test).
 */
const FEEDBACK_SEED = '2';
function hasFeedback(key: string): boolean {
  let hash = 0;
  for (const char of `${FEEDBACK_SEED}|${key}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ((hash >>> 5) & 1) === 0;
}

/** How many other allergic travellers ate this dish here, or null if there is no feedback. */
export function guestsWhoAte(menuId: string | null, item: MenuItem): number | null {
  if (!FEATURES.communityFeedback || !menuId) return null;
  const persona = RESTAURANT_STAFF[menuId];
  if (!persona) return null;
  const key = `${menuId}/${item.id}`;
  if (!cache.has(key)) {
    const findings = rateDish(buildRatingInput(item, dishKnowledge)).findings;
    const confirmedAsIs = personaDishAnswer(persona, item, findings).kind === 'safe' && simulateDish(item, persona) === 'confirmed';
    cache.set(key, confirmedAsIs && hasFeedback(key) ? stableCount(key) : null);
  }
  return cache.get(key) ?? null;
}

export function guestsText(count: number): string {
  return `${count} ähnliche Nutzer haben das hier gegessen`;
}

/**
 * Feedback lifts an unclear dish ("Geringe Chance") to "Gute Chance": if similar users ate it here, it is likely fine.
 * It never makes a dish orderable (the staff still has to confirm it) and never touches unsafe or confirmed dishes.
 */
export function withGuestFeedback(rating: DishRating, guests: number | null): DishRating {
  if (!guests || rating.status !== 'undefined') return rating;
  return {
    ...rating,
    status: 'likely_safe',
    reason: `${rating.reason} ${guestsText(guests)}, deshalb gute Chance. Das Personal muss es trotzdem für dich bestätigen.`,
    liftedByGuests: true,
  };
}
