export const THEME_STORAGE_KEY = 'jms-theme';

export const THEMES = [
  { id: 'forest', label: 'Forest', icon: 'bi-tree' },
  { id: 'ocean', label: 'Ocean', icon: 'bi-water' },
  { id: 'slate', label: 'Slate', icon: 'bi-circle-half' },
  { id: 'dusk', label: 'Dusk', icon: 'bi-moon-stars' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

export const DEFAULT_THEME: ThemeId = 'forest';

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}
