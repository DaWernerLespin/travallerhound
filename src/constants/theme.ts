/** Design tokens taken from the Click-Dummy (index.css). */
export const colors = {
  ink: '#142f36',
  muted: '#66797c',
  /** Screen background: white (was cream #fbf7ed until M4). */
  cream: '#ffffff',
  /** Cards and fields: white like the screen, separated by a thin border (`cardLine`). */
  paper: '#ffffff',
  canvas: '#ffffff',
  cardLine: '#e2e2df',
  /** Logo orange: the one accent (small icons, arrow boxes, Bestellliste when ready). */
  brand: '#ed6119',
  yellow: '#f3b733',
  yellowSoft: '#fff0bf',
  coral: '#ed6119', // eyebrows and small links: same as the logo orange
  line: '#e8e8e5',
  green: '#31936a',
  greenSoft: '#dff2e9',
  /** "Wahrscheinlich sicher": friendlier than orange, clearly lighter than the confirmed green. */
  lightGreen: '#8cc56a',
  lightGreenText: '#4d7f2c',
  lightGreenSoft: '#eef7e4',
  red: '#e4523f',
  redSoft: '#fce7e2',
  orange: '#e9952d',
  orangeText: '#bc6d0e',
  orangeSoft: '#fff0da',
  welcomeText: '#c9d5d4',
  /** Status badges (M4): light tint + dark text; only "Bestellbar" is filled. */
  statusRed: '#c0392b',
  statusRedSoft: '#fdeaea',
  statusYellowText: '#8a6200',
  statusYellowSoft: '#fff4cc',
  statusGreenText: '#2f7d5b',
  statusGreenSoft: '#e6f4ec',
  statusGreen: '#1f8a5b',
  white: '#ffffff',
};

export const fonts = {
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
  display: 'Manrope_800ExtraBold',
  displayBold: 'Manrope_700Bold',
  /** App name (wordmark) on the start screen. */
  wordmark: 'Pattaya_400Regular',
};

export const radius = { card: 19, button: 18, pill: 30 };

export const shadow = {
  shadowColor: colors.ink,
  shadowOpacity: 0.12,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};
