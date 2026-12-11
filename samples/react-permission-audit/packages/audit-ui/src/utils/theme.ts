import {
  webDarkTheme,
  webLightTheme,
  type Theme,
} from "@fluentui/react-components";

function isDarkBackground(color: string): boolean {
  const match = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return false;
  const value = parseInt(match[1], 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return 0.299 * red + 0.587 * green + 0.114 * blue < 128;
}

/**
 * SharePoint themes reach Fluent UI 9 through the v8 palette shim, which maps
 * the neutral ramp to the much lighter v8 greys (colorNeutralForeground3
 * becomes neutralTertiary). Keep the site brand colours and use the default
 * Fluent UI 9 tokens for everything else.
 */
export function withDefaultFluentTokens(
  theme: Theme | undefined,
): Theme | undefined {
  if (!theme) return undefined;
  const base = isDarkBackground(theme.colorNeutralBackground1)
    ? webDarkTheme
    : webLightTheme;
  const merged: Record<string, string | number | undefined> = { ...base };
  for (const key of Object.keys(theme) as (keyof Theme)[]) {
    if (key.indexOf("Brand") !== -1) merged[key] = theme[key];
  }
  return merged as unknown as Theme;
}
