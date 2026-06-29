import { ReactNode } from 'react';
import { useModuleTheme, ModuleKey } from '../lib/moduleThemes';

const SHADOW_MAP: Record<string, string> = {
  none: 'none',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
};

const DENSITY_PADDING: Record<string, string> = {
  compact: '0.75rem',
  normal: '1.5rem',
  comfortable: '2rem',
};

const DENSITY_GAP: Record<string, string> = {
  compact: '0.5rem',
  normal: '1rem',
  comfortable: '1.5rem',
};

interface ThemeScopeProps {
  moduleKey: ModuleKey;
  children: ReactNode;
}

export function ThemeScope({ moduleKey, children }: ThemeScopeProps) {
  const theme = useModuleTheme(moduleKey);

  const padding = DENSITY_PADDING[theme.density] ?? theme.card_padding;
  const gap = DENSITY_GAP[theme.density] ?? theme.grid_gap;
  const shadow = SHADOW_MAP[theme.card_shadow] ?? SHADOW_MAP.sm;

  const styleVars: React.CSSProperties = {
    ['--mt-card-radius' as any]: theme.card_radius,
    ['--mt-card-padding' as any]: padding,
    ['--mt-card-border' as any]: theme.card_border_color,
    ['--mt-card-bg' as any]: theme.card_bg_color,
    ['--mt-card-shadow' as any]: shadow,
    ['--mt-grid-columns' as any]: theme.grid_columns,
    ['--mt-grid-gap' as any]: gap,
    ['--mt-heading-size' as any]: theme.heading_size,
    ['--mt-heading-color' as any]: theme.heading_color,
    ['--mt-text-size' as any]: theme.body_text_size,
    ['--mt-text-color' as any]: theme.body_text_color,
    ['--mt-accent' as any]: theme.accent_color,
    ['--mt-table-header-bg' as any]: theme.table_header_bg,
    ['--mt-table-hover-bg' as any]: theme.table_row_hover_bg,
  };

  return <div style={styleVars} className="mt-scope">{children}</div>;
}
