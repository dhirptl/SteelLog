export const colors = {
  background: {
    warm: '#F0EBE3',
    cool: '#E8EAF6',
    green: '#E8F5E9',
    card: '#FFFFFF',
  },
  text: {
    primary: '#111111',
    secondary: '#888888',
  },
  accent: {
    green: '#2ECC71',
    red: '#E74C3C',
    blue: '#3D5AFE',
  },
  button: {
    primary: '#111111',
    navDark: '#1A1A2E',
    navGreen: '#1B4332',
  },
  tag: {
    active: '#111111',
    activeText: '#FFFFFF',
    inactive: '#2D2D6B',
    inactiveText: '#C8C8FF',
  },
  border: '#DDDDDD',
};

export const typography = {
  display: {
    fontFamily: 'System',
    fontWeight: '800' as const,
  },
  body: {
    fontFamily: 'System',
    fontWeight: '400' as const,
  },
  screenHeading: { fontSize: 28, fontWeight: '800' as const, color: colors.text.primary },
  cardTitle: { fontSize: 15, fontWeight: '700' as const, color: colors.text.primary },
  bodyText: { fontSize: 13, fontWeight: '400' as const, color: colors.text.secondary },
  statValue: { fontSize: 20, fontWeight: '800' as const, color: colors.text.primary },
  tagText: { fontSize: 11, fontWeight: '700' as const },
};

export const spacing = {
  screenPadding: 14,
  cardPadding: 18,
  cardGap: 12,
  cardRadius: 24,
  buttonRadius: 14,
  iconButtonSize: 36,
  fabSize: 52,
};
