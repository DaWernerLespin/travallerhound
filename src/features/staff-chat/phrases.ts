import type { Language, Phrase, Translator } from './types';

type Params = Record<string, string>;
type Template = Record<Language, (p: Params) => string>;

/** Offline phrase table (DE ↔ FR). Add phrases here; ids are referenced by questions and replies. */
const PHRASES: Record<string, Template> = {
  // --- traveler ---
  /** Sent once per restaurant visit, before the first question: severity + a friendly, grateful tone. */
  intro: {
    de: () =>
      'Guten Tag! Ihre Karte sieht köstlich aus und ich würde sehr gerne bei Ihnen essen. Ich habe eine schwere Allergie gegen Erdnüsse und Lupinen: Schon kleinste Spuren können bei mir einen lebensbedrohlichen allergischen Schock auslösen. Ich habe ein Notfallmedikament dabei. Ich stelle Ihnen ein paar kurze Fragen zu den Gerichten. Vielen Dank für Ihre Hilfe!',
    fr: () =>
      'Bonjour ! Votre carte a l’air délicieuse et j’aimerais beaucoup manger chez vous. J’ai une allergie grave aux arachides et au lupin : même des traces infimes peuvent provoquer chez moi un choc allergique mortel. J’ai un médicament d’urgence sur moi. Je vais vous poser quelques questions rapides sur les plats. Merci beaucoup pour votre aide !',
  },
  // General questions, once per visit.
  ask_kitchen_peanut: {
    de: () => 'Verwenden Sie in Ihrer Küche Erdnüsse oder Erdnussöl, zum Beispiel in der Fritteuse oder in Saucen?',
    fr: () => 'Utilisez-vous des arachides ou de l’huile d’arachide dans votre cuisine, par exemple dans la friteuse ou les sauces ?',
  },
  ask_kitchen_lupin: {
    de: () => 'Verwenden Sie Lupinen oder Lupinenmehl, zum Beispiel in Brot, Teig oder Gebäck?',
    fr: () => 'Utilisez-vous du lupin ou de la farine de lupin, par exemple dans le pain, la pâte ou les pâtisseries ?',
  },
  ask_kitchen_cross: {
    de: () =>
      'Kommt bei Ihnen irgendein Gericht jemals mit Erdnüssen oder Lupinenmehl in Kontakt, zum Beispiel über dasselbe Öl, Brett oder Besteck?',
    fr: () =>
      'Est-ce qu’un plat entre parfois en contact avec des arachides ou de la farine de lupin, par exemple par la même huile, la même planche ou les mêmes ustensiles ?',
  },
  ask_allergens: {
    de: (p) => `Enthält „${p.dish}“ Erdnüsse, Erdnussöl, Lupinen oder Lupinenmehl?`,
    fr: (p) => `Le plat « ${p.dish} » contient-il des arachides, de l’huile d’arachide, du lupin ou de la farine de lupin ?`,
  },
  ask_cross: {
    de: (p) =>
      `Ist „${p.dish}“ jemals mit Erdnüssen oder Lupinenmehl in Kontakt gekommen, zum Beispiel über dasselbe Öl, Brett oder Besteck?`,
    fr: (p) =>
      `Le plat « ${p.dish} » a-t-il déjà été en contact avec des arachides ou de la farine de lupin, par exemple par la même huile, la même planche ou les mêmes ustensiles ?`,
  },
  ask_ingredient_peanut: {
    de: (p) => `Wird „${p.ingredientDe}“ mit Erdnüssen oder Erdnussöl zubereitet?`,
    fr: (p) => `Est-ce que « ${p.ingredientFr} » est préparé avec des arachides ou de l’huile d’arachide ?`,
  },
  ask_ingredient_lupin: {
    de: (p) => `Enthält „${p.ingredientDe}“ Lupinenmehl?`,
    fr: (p) => `Est-ce que « ${p.ingredientFr} » contient de la farine de lupin ?`,
  },
  ask_ingredient_both: {
    de: (p) => `Enthält „${p.ingredientDe}“ Erdnüsse, Erdnussöl oder Lupinenmehl?`,
    fr: (p) => `Est-ce que « ${p.ingredientFr} » contient des arachides, de l’huile d’arachide ou de la farine de lupin ?`,
  },
  order_list: {
    de: (p) => `Vielen Dank für Ihre Hilfe! Ich bestelle gerne: ${p.listDe}`,
    fr: (p) => `Merci beaucoup pour votre aide ! Je voudrais commander : ${p.listFr}`,
  },
  order: {
    de: () => 'Vielen Dank für Ihre Hilfe! Dann nehme ich sehr gerne dieses Gericht.',
    fr: () => 'Merci beaucoup pour votre aide ! Je prends ce plat avec plaisir.',
  },
  decline: {
    de: () => 'Vielen Dank für Ihre Ehrlichkeit! Ich wähle ein anderes Gericht.',
    fr: () => 'Merci beaucoup pour votre franchise ! Je vais choisir un autre plat.',
  },

  // --- staff ---
  reply_none: {
    de: () => 'Nein, das Gericht enthält weder Erdnüsse noch Lupinen.',
    fr: () => 'Non, ce plat ne contient ni arachide ni lupin.',
  },
  reply_peanut: {
    de: () => 'Ja, es enthält Erdnüsse oder Erdnussöl.',
    fr: () => 'Oui, il contient de l’arachide ou de l’huile d’arachide.',
  },
  reply_lupin: {
    de: () => 'Ja, es enthält Lupinen oder Lupinenmehl.',
    fr: () => 'Oui, il contient du lupin ou de la farine de lupin.',
  },
  reply_yes: {
    de: () => 'Ja.',
    fr: () => 'Oui.',
  },
  reply_no: {
    de: () => 'Nein.',
    fr: () => 'Non.',
  },
  reply_ask_chef: {
    de: () => 'Ich frage beim Küchenchef nach. Einen Moment bitte.',
    fr: () => 'Je vais demander au chef. Un instant, s’il vous plaît.',
  },
  reply_unknown: {
    de: () => 'Das weiß ich nicht, ich kann es nicht garantieren.',
    fr: () => 'Je ne sais pas, je ne peux pas le garantir.',
  },
  reply_cross_none: {
    de: () => 'Nein, nie. Wir verwenden saubere Utensilien und Öl ohne Erdnüsse.',
    fr: () => 'Non, jamais. Nous utilisons des ustensiles propres et une huile sans arachide.',
  },
  reply_cross_possible: {
    de: () => 'Ja, ein Kontakt ist in unserer Küche möglich.',
    fr: () => 'Oui, un contact est possible dans notre cuisine.',
  },
  reply_cross_with_change: {
    de: (p) => `Nein, wenn wir es so zubereiten: ${p.noteDe}.`,
    fr: (p) => `Non, si nous le préparons ainsi : ${p.noteFr}.`,
  },
  reply_kitchen_no: {
    de: () => 'Nein, das verwenden wir in unserer Küche nie.',
    fr: () => 'Non, nous n’en utilisons jamais dans notre cuisine.',
  },
  reply_kitchen_yes: {
    de: () => 'Ja, bei manchen Gerichten.',
    fr: () => 'Oui, pour certains plats.',
  },
  reply_kitchen_cross_no: {
    de: () => 'Nein, nie. Kein Gericht kommt damit in Kontakt.',
    fr: () => 'Non, jamais. Aucun plat n’entre en contact avec ces produits.',
  },
  reply_kitchen_cross_yes: {
    de: () => 'Ja, bei manchen Gerichten ist ein Kontakt möglich.',
    fr: () => 'Oui, un contact est possible pour certains plats.',
  },
  reply_ingredient_no: {
    de: () => 'Nein, ohne Erdnüsse und ohne Lupinen.',
    fr: () => 'Non, sans arachide et sans lupin.',
  },
  reply_traces: {
    de: () => 'Auf der Verpackung steht: „Kann Spuren von Erdnüssen enthalten“.',
    fr: () => 'L’emballage indique : « peut contenir des traces d’arachide ».',
  },
  reply_with_change: {
    de: (p) => `Ja, mit einer Änderung: ${p.noteDe}.`,
    fr: (p) => `Oui, avec une modification : ${p.noteFr}.`,
  },
  reply_ingredient_yes: {
    de: () => 'Ja, das ist enthalten.',
    fr: () => 'Oui, il en contient.',
  },
};

export class PhraseTableTranslator implements Translator {
  async render(phrase: Phrase, language: Language): Promise<string> {
    const template = PHRASES[phrase.id];
    if (!template) throw new Error(`Unknown phrase: ${phrase.id}`);
    return template[language](phrase.params ?? {});
  }
}
