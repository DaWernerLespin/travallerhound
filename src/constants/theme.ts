/** Design tokens taken from the Click-Dummy (index.css). */
export const colors = {
  ink: '#142f36',
  muted: '#66797c',
  /** Screen background: white (was cream #fbf7ed until M4). */
  cream: '#ffffff',
  /** Cards and fields: light grey on the white screen, no visible border (was #fffdf8). */
  paper: '#f7f7f5',
  canvas: '#f7f7f5',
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
  /** Status badges (M4): final states filled, open states outlined. */
  statusRed: '#d6453a',
  statusYellowText: '#9a6b00',
  statusYellowLine: '#e2b33c',
  statusGreenText: '#2f7d5b',
  statusGreenLine: '#6fbf94',
  statusGreen: '#1f8a5b',
  statusScanLine: '#f0a39a',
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
