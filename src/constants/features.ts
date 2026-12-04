/**
 * Switches for features that are built but not finished.
 * Off = hidden or greyed out in the UI; the code stays in place.
 */
export const FEATURES = {
  /** Read a menu photo with the camera (needs OCR, not built yet). Off = shown greyed out. */
  menuPhoto: false,
  /** Upload a menu image or PDF (needs OCR, not built yet). Off = hidden. */
  menuUpload: false,
  /** Free text in the staff chat (both directions), translated with DeepL via /api/translate. Off = field shown greyed out. */
  freeChat: true,
  /** Demo restaurants: the staff screen offers the answer prepared for that restaurant (features/staff-chat/demo-staff.ts). */
  demoStaff: true,
  /** Per dish: how many other allergic travellers ate it here. Demo data only (features/community/guests.ts). */
  communityFeedback: true,
} as const;
