export const mobileTokens = {
  spacing: [0, 4, 8, 12, 16, 20, 24, 32],
  radius: { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 },
  minTouchTarget: 48,
  status: {
    onRoute: 'green',
    full: 'red',
    onBreak: 'amber',
    offline: 'slate',
  },
} as const;
