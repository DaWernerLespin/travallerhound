import { useCallback, useState } from 'react';

/**
 * Hints shown only on the first use of the app (onboarding, Wunschliste tip).
 * Remembered in memory, and on the web also in localStorage (wrapped: storage can be blocked or missing).
 * Native apps forget after a restart, which is fine for the MVP.
 */
const PREFIX = 'travallerhound.seen.';
const seenInMemory = new Set<string>();

function readSeen(key: string): boolean {
  if (seenInMemory.has(key)) return true;
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PREFIX + key) === '1';
  } catch {
    return false;
  }
}

function writeSeen(key: string) {
  seenInMemory.add(key);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PREFIX + key, '1');
  } catch {
    // Storage blocked: remembered for this session only.
  }
}

/** `[show, dismiss, showAgain]` for a hint that appears until it was dismissed once. */
export function useFirstUse(key: string): [boolean, () => void, () => void] {
  const [show, setShow] = useState(() => !readSeen(key));
  const dismiss = useCallback(() => {
    writeSeen(key);
    setShow(false);
  }, [key]);
  const showAgain = useCallback(() => setShow(true), []);
  return [show, dismiss, showAgain];
}

/** Shows every first-use hint again (e.g. for the next tester after "Neu starten"). */
export function resetFirstUse() {
  seenInMemory.clear();
  try {
    if (typeof localStorage === 'undefined') return;
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage blocked: only the in-memory hints were reset.
  }
}
