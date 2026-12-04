/**
 * Centralized Design System Tokens
 * Matches VisionGuard AI enterprise SaaS theme specifications.
 */
export const designTokens = {
  colors: {
    primary: '#123B32',
    primaryHover: '#0E2F28',
    primaryMuted: '#1A5246',
    secondary: '#16A36A',
    secondaryHover: '#128758',
    accent: '#0EA5E9',
    background: '#F8FAFC',
    card: '#FFFFFF',
    border: '#E2E8F0',
    sidebarBg: '#123B32',
    sidebarText: '#E2E8F0',
    sidebarActiveBg: '#1A5246',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    status: {
      online: '#16A36A',
      offline: '#DC2626',
      connecting: '#D97706',
      unknown: '#64748B',
    },
    severity: {
      critical: '#DC2626',
      warning: '#D97706',
      information: '#0EA5E9',
    },
  },
  typography: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
  },
  radii: {
    card: '12px',
    button: '8px',
    input: '8px',
    badge: '9999px',
  },
  shadows: {
    card: '0 1px 3px 0 rgb(15 23 42 / 0.05), 0 1px 2px -1px rgb(15 23 42 / 0.05)',
    elevated: '0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 4px -2px rgb(15 23 42 / 0.04)',
  },
  spacing: {
    sidebarWidth: '260px',
    sidebarCollapsedWidth: '72px',
    headerHeight: '64px',
  },
} as const;
