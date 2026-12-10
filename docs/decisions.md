# Decisions & known limits (MVP build, 16–17 Nov 2026)

Decisions made while building without the team present. Each one is easy to change.

## Scope / platform
- **Expo Go, fully offline, no backend.** All data and logic run on the phone. The FastAPI backend from the first plan was dropped.
- **No real OCR.** Expo Go can't run on-device OCR and cloud APIs are out of scope. `MenuTextSource` is an interface;
  the MVP version recognises the bundled demo menu (by file size or "chouchou" in the file name). Any other photo/file
  is shown as a preview and the user types the dishes. To add OCR later: implement `MenuTextSource` and change
  `src/features/menu-input/index.ts` (on-device OCR needs a development build, not Expo Go).
- **PDF:** no preview in Expo Go → file name + icon, then typed text.
- **Second demo menu** ("Beispielkarte Brasserie", text only) added because the real Chouchou menu has no dish with
  stated peanuts, so it never shows red.
- **Expo starter template removed** (tabs, explore screen, example components, `reset-project` script). Still in git history.

## Rating
- Statuses: `unsafe` (red), `undefined` "Unklar" (orange), `likely_safe` "Wahrscheinlich sicher – nachfragen" (light green, since 19 Nov),
  `safe` (strong green + "Vom Personal bestätigt"). Strong green only after staff confirmation; light green never means confirmed.
- **Safe** = staff confirmed no peanut AND no lupin AND no cross-contamination, and was not unsure about any ingredient.
- **A stated allergen ("contains") can never be overridden**, not even by the staff.
- Unknown dish → always `undefined`, even if the listed ingredients look harmless (menus omit ingredients).
- Ingredients found in the **dish name** count too (helps unknown dishes like "Tarte au beurre de cacahuète").
- Unknown listed ingredient → `undefined` with "Zutat kenne ich nicht".
- Tree nuts (noix, noisette, amande), praliné, chocolate, ice cream → peanut `hidden` (traces / shared processing). Conservative on purpose.

## Data – please review before the demo
- ~110 dishes and ~95 ingredients in `src/features/dish-db/data/`. The risk notes (peanut oil for frying, vinaigrette,
  mayonnaise; lupin flour in bread, pastry, croûtons, processed meat) come from Claude's general knowledge,
  **not from checked sources**. The app labels them as "typisch", never as fact.
- Ambiguous one-word aliases (tartare, quiche, fondue, sorbet, éclair, omelette) were removed so e.g.
  "Fondue bourguignonne" (meat in hot oil) is not mistaken for cheese fondue.

## Menu parsing
- One dish per line, optional price; a following comma-separated line counts as ingredients if ≥ 50 % of the items are known.
- ALL-CAPS lines with ≤ 3 words are section headers. Lines that are ≥ 40 % English words are skipped (bilingual menus).
- `(V)`, 🌿, "végétarien" → vegetarian tag (not safety-relevant).
- Matching: exact name/alias → token overlap → "all words of a known dish appear in the menu line" (for "Quiche lorraine, salade verte"). Below 0.6 → unknown.

## Chat
- Same phone, handed over. Traveler picks German question buttons; app shows the French text. Staff screen is French only.
- Questions: allergens, cross-contamination, plus one per hidden-risk ingredient (e.g. "Werden die Pommes in Erdnussöl frittiert?").
- "Je vais demander au chef" keeps the staff screen open so they can answer after checking.
- Translation is a phrase table behind `Translator`; staff answers come from `StaffReplySource`. Both swap in `staff-chat/index.ts`.
- Free text works both ways (traveller in German, staff in French), translated with DeepL behind `TextTranslator`. DeepL blocks browser calls and the key must stay secret, so the app calls our own `/api/translate`: the Metro dev server (`metro.config.js`) locally, the Vercel function (`api/translate.js`) when deployed. Key: `DEEPL_API_KEY`.
- Free-text messages are marked "maschinell übersetzt" and never change the rating. After a free-text answer from the staff, the traveller marks the dish "Sicher" or "Nicht sicher" themselves. "Sicher" never overrides a dish that the menu or the dish database says contains peanut or lupin.
- A free-text question always hands the phone to the staff, also in demo restaurants (the virtual staff can't understand free text).
- If the staff couldn't confirm everything and no question is left, the app recommends choosing another dish.

## Order notice
- Same text as the Click-Dummy, marked "Die Überwachung ist nicht aktiv."

## Not verified
- Not tested on a real phone (built and checked via Android bundle export, TypeScript, lint, unit tests,
  and screenshots of the web build). Camera and file upload were not tested on a device.

## M4: interface and experience (branch `m4-ui`)
Based on Jana's feedback on M3 and Daniel's list (see project doc `claude/M4_context.md`).
- **German first** everywhere except the chat and the "Pour le personnel" card (the staff reads those): dish list, dish detail, section names ("Vorspeisen · Entrées"), result cards.
- **Dish list like a delivery app:** search (German or French), section tabs that jump and follow the scroll, filter sheet (sort: "Beste Chancen zuerst" or "Wie auf der Karte"; hide unsuitable dishes). Sections are no longer collapsible.
- **Labels** (one place: `constants/status.ts`): Nicht geeignet / Geringe Chance / Gute Chance / Bestellbar ("Erst klären" was misleading: almost every dish needs clarification). Every dish card shows one short line why (`dish-rating/short-reason.ts`).
- **Feedback from similar users** ("14 ähnliche Nutzer haben das hier gegessen", "similar" so users without these allergies don't inflate it): DEMO DATA, flag `FEATURES.communityFeedback`. Only for dishes the demo staff of that restaurant would confirm, fixed number per dish (`features/community/guests.ts`). Feedback lifts "Geringe Chance" to "Gute Chance" (`withGuestFeedback`), never to "Bestellbar": the staff still has to confirm.
- **Dish check as a wheel** (`components/scan-wheel.tsx`): like the iOS time picker, the dish being checked in the middle, neighbours smaller and faded, not scrollable, one explaining line on top, counters per status below. Same duration as before.
- **Section tabs** (`components/section-tabs.tsx`): fade + arrow button at the edge where more tabs are hidden.
- **How it works:** 3-step explanation, opened only by tapping "So funktioniert TravAllerHound" on the start screen. **First use:** the Wunschliste tip on the dish list, remembered in localStorage on the web, in memory on native (`lib/first-use.ts`).
- **Profile:** each allergy pill says "inkl. Spuren und Kreuzkontamination" (cross-contamination belongs to an allergy, not a separate item).
- **Staff conversation (6 Dec), like a spoken conversation, no forms:** intro (unchanged), then one question for all Wunschliste dishes ("Ich möchte gerne A, B und C. Können Sie diese ganz ohne Erdnüsse und Lupinen zubereiten, auch ohne Erdnussöl oder Lupinenmehl? Wenn Sie unsicher sind, sagen Sie bitte lieber Nein."). The staff answers once, per dish (`DishAnswer`: safe / change / without / no / unsure). A change waits for the traveller ("X: Salat statt Pommes, passt das für dich?" Ja / Lieber nicht). "Without" (a part ruled out, no replacement named) gets "Gibt es für … einen Ersatz?". "Nein" and "weiß nicht" are final. Dishes added later get "Ich würde noch … dazunehmen. Geht das auch ohne Erdnüsse und Lupinen?". End: "Merci beaucoup pour votre aide !" and "Alle Gerichte geklärt. Weiter zur Bestellliste." Removed: kitchen questions, per-dish questions, the closing summary card. Demo staff: answers derived from the old per-question scripts (`staff-answer.ts`), every demo restaurant still ends with the same orderable dishes (test). Real staff type their answer (translated), then the traveller decides per dish.
- **Chat and order flow (10 Dec):** about 2 s between chat messages (typing dots for the staff). The shared question also asks about contact: "also auch ohne Erdnussöl oder Lupinenmehl, und ohne Kontakt über Besteck oder Oberflächen". Helpful staff first says "Je demande en cuisine." as its own message. "Lieber nicht" on a suggested change: Alex tells the staff ("X lasse ich dann lieber weg."). At the end "Alle Gerichte geklärt." and "Bist du fertig mit Bestellen?" (Fertig bestellt / Mehr hinzufügen); "Fertig bestellt" → monitoring notice → Bestellt. No order message in the chat (the staff knows the dishes from the conversation). "Bestellliste" renamed "Übersicht": summary only, no order button, no note buttons. "Neu starten" on the end screen. The app never says it's a demo.
- **Bistro de saison = original menu (10 Dec):** demo text matches the original PDF (carte-ok-1.pdf) dish by dish: wording, half Saint Marcelin, "8 Escargots", "Café des gourmands", full ice cream descriptions. Left out on purpose: "Formule du jour" and "Coupes au choix" (prices and flavours, not dishes). New dishes "Coupe tarte citron" and "Coupe fraisier Melba"; an exact name or alias now beats a fuzzy match with the same score, so "Tarte citron" is the ice cream coupe, not the lemon meringue tart. Orderable with the demo staff: 11 (was 10, the half Saint Marcelin).
- **Review fixes (10 Dec):** every shown demo restaurant has each kind of dish: "Gute Chance" by feedback, "Gute Chance" without, "Geringe Chance", and not orderable (test). Brasserie staff confirms simple dishes and flour-free homemade desserts, "je ne sais pas" otherwise (5 orderable). Chouchou staff leaves out bread or croûtons ("sans pain", "sans croûtons") or nuts, says "non" to charcuterie, pastry, gratin crusts and dishes needing two changes (16 orderable). "Ähnliche Nutzer" only on about every second dish the staff confirms as it is, never on one it refuses or changes (test). List lines name the risk ("Vinaigrette: Erdnuss möglich") instead of "kurz nachfragen"; detail heading "Darauf achtet Bruno". Declined change: "Nur mit Änderung sicher, die hast du abgelehnt". Whole-euro prices at the line end are read as prices. Data: "velouté" no longer means béchamel, "haricots coco" are beans (not coconut), "purée de céleri" is a vegetable, a side named on the menu replaces the typical side, "tarte" alone no longer means pastry, "Enthält Erdnuss" without repeat, one lupin note per dish, half and whole portions in German.
- **Not orderable:** result card dish first, "X: nicht bestellbar · Aus Sicherheitsgründen. <reason>"; the Bestellliste lists them with reasons.
- **Ordering ends the MVP:** order flow as before (Bestellliste → Alles bestellen → order notice), then the final screen `/bestellt` replaces the Bestellliste: "Bestellt. Guten Appetit!", recap ("Wir haben zusammen N Gerichte geprüft …") and the ordered dishes. No way back, no further step.
- **Demo menus in the app list:** only Beispielkarte Brasserie (nothing orderable), Chouchou (everything, with changes) and Bistro de saison (some, cross-contamination in desserts) via `SHOWN_DEMO_MENUS`. TGV bistro, Moroccan desserts and Grande brasserie stay in `DEMO_MENUS`: their `/karte/<id>` links, QR codes and tests still work.
- **Colours (5 Dec, variant A):** white screen background, white cards and fields with a thin border (`colors.cardLine` #E2E2DF); no grey surfaces. Status badges: light tint with dark text (Nicht geeignet red, Geringe Chance yellow, Gute Chance green), only "Bestellbar" is filled green. Tokens in `constants/theme.ts` (`status*`), looks in `constants/status.ts`.
- **Dish screen (5 Dec):** status badge above the German title, French name + price below. Risks grouped by allergen instead of by source ("Darauf fragt Bruno nach" / "Darum nicht geeignet" / "Vom Personal geklärt"), each ingredient and explanation once (`dish-rating/group-findings.ts`, `components/risk-groups.tsx`). Removed: status box with the long reason, "So komme ich darauf" source groups, "Auf der Karte" line, section eyebrow. Kept: feedback from similar users, ingredient chips, "Wie bewerte ich?" (creates trust).
