import { FEATURES } from '@/constants/features';
import type { DishRating } from '@/features/dish-rating/types';
import type { MenuItem } from '@/features/menu-input/types';
import { RESTAURANT_STAFF } from '@/features/staff-chat/demo-staff';
import { simulateDish, simulateKitchen } from '@/features/staff-chat/simulate';

/**
 * Feedback from similar users (same allergies): "14 ähnliche Nutzer haben das hier gegessen".
 * "Similar" on purpose: users of the app without a peanut or lupin allergy must not inflate the number.
 *
 * DEMO DATA. The MVP has no users and stores nothing, so the numbers are simulated for the demo restaurants only:
 * a dish gets a number only if that restaurant's prepared staff would confirm it as safe (so the feedback never
 * contradicts the conversation), and the number itself is a fixed pseudo-random value per dish (same in every run).
 * The real product would count confirmed orders of other users in the same restaurant.
 */
const cache = new Map<string, number | null>();

/** Stable number between 3 and 40 for the same restaurant and dish. */
function stableCount(key: string): number {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return 3 + (hash % 38);
}

/** How many other allergic travellers ate this dish here, or null if there is no feedback. */
export function guestsWhoAte(menuId: string | null, item: MenuItem): number | null {
  if (!FEATURES.communityFeedback || !menuId) return null;
  const persona = RESTAURANT_STAFF[menuId];
  if (!persona) return null;
  const key = `${menuId}/${item.id}`;
  if (!cache.has(key)) {
    const confirmed = simulateDish(item, persona, simulateKitchen(persona)) === 'confirmed';
    cache.set(key, confirmed ? stableCount(key) : null);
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
