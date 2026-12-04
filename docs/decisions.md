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
- **Dish list like a delivery app:** search (German or French), section tabs that jump and follow the scroll, list button with all sections, filter sheet (sort: "Beste Chancen zuerst" or "Wie auf der Karte"; hide unsuitable dishes). Sections are no longer collapsible.
- **Labels** (one place: `constants/status.ts`): Nicht geeignet / Erst klären / Gute Chance / Bestellbar. Every dish card shows one short line why (`dish-rating/short-reason.ts`).
- **Feedback from other allergic guests** ("14 Allergiker:innen haben das hier gegessen"): DEMO DATA, flag `FEATURES.communityFeedback`. Only for dishes the demo staff of that restaurant would confirm, fixed number per dish (`features/community/guests.ts`).
- **First use:** 3-step onboarding on the start screen ("So hilft dir Bruno" opens it again) and the Wunschliste tip on the dish list. Remembered in localStorage on the web, in memory on native (`lib/first-use.ts`).
- **Profile:** "Auch Spuren und Kreuzkontamination" shown next to the two allergies.
- **General kitchen questions once per visit:** peanuts/peanut oil, lupin flour, any contact. Only "never" settles the matching dish questions for every dish (`effectiveVerdict`); "yes" or "don't know" leaves them open. A dish's own answer always wins. The demo staff answer them too (`persona.kitchen`); every demo restaurant still ends with exactly the same orderable dishes as before (test).
- **Contact instead of "cross-contamination":** the dish question is "Ist X jemals mit Erdnüssen oder Lupinenmehl in Kontakt gekommen?", answers worded so yes/no can't be misread.
- **Shorter intro** to the staff (no compliments, no emergency medicine sentence).
- **Not orderable:** result card "Nicht bestellbar: X · Aus Sicherheitsgründen. <reason>"; summary card when all dishes are checked; Bestellliste lists them with reasons.
- **Order from the chat:** once everything is checked, "Jetzt bestellen" sits in the chat; one sheet with a recap ("Wir haben zusammen N Gerichte geprüft …") and the monitoring notice (kept, shortened); then the order goes into the chat with a closing card "Bestellt. Guten Appetit!". The Bestellliste screen stays for notes.
