export const CHART_THEMES = { light: "", dark: ".dark" } as const;

export type ChartThemeName = keyof typeof CHART_THEMES;

export type ChartStyleConfig = Record<
  string,
  {
    color?: string;
    theme?: Partial<Record<ChartThemeName, string>>;
  }
>;

const SAFE_IDENTIFIER_REGEX = /^[A-Za-z0-9_-]+$/;
const FORBIDDEN_CSS_PATTERN =
  /[<>;"'{}\\\r\n]|url\s*\(|expression\s*\(|@import|\/\*|\*\//i;
const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const NAMED_COLOR_REGEX = /^[a-zA-Z]{1,32}$/;
const VAR_EXACT_REGEX = /^var\(\s*--[A-Za-z0-9_-]+\s*\)$/;
const VAR_WITH_FALLBACK_PREFIX = /^var\(\s*--[A-Za-z0-9_-]+\s*,\s*([\s\S]+)\)$/;
const COLOR_FUNCTION_REGEX = /^(?:rgba?|hsla?|oklch)\(([\s\S]+)\)$/i;
const INLINE_VAR_TOKEN_REGEX = /var\(\s*--[A-Za-z0-9_-]+\s*\)/g;
const SAFE_FUNCTION_ARG_TOKEN_REGEX =
  /^(?:none|[+-]?(?:\d+\.?\d*|\.\d+)(?:%|deg|rad|grad|turn)?)$/i;

export function sanitizeChartId(id: string): string {
  return id.replace(/[^A-Za-z0-9_-]/g, "");
}

export function isSafeCssColor(color: string, depth = 0): boolean {
  if (typeof color !== "string" || depth > 2) {
    return false;
  }

  const trimmed = color.trim();
  if (!trimmed || trimmed.length > 200) {
    return false;
  }

  if (FORBIDDEN_CSS_PATTERN.test(trimmed)) {
    return false;
  }

  if (HEX_COLOR_REGEX.test(trimmed) || NAMED_COLOR_REGEX.test(trimmed)) {
    return true;
  }

  if (VAR_EXACT_REGEX.test(trimmed)) {
    return true;
  }

  const varFallbackMatch = VAR_WITH_FALLBACK_PREFIX.exec(trimmed);
  if (varFallbackMatch) {
    return isSafeCssColor(varFallbackMatch[1], depth + 1);
  }

  const fnMatch = COLOR_FUNCTION_REGEX.exec(trimmed);
  if (fnMatch) {
    const argsWithoutVars = fnMatch[1].replace(INLINE_VAR_TOKEN_REGEX, " 0 ");
    if (argsWithoutVars.includes("(") || argsWithoutVars.includes(")")) {
      return false;
    }

    const tokens = argsWithoutVars
      .split(/[\s,/]+/)
      .map((token) => token.trim())
      .filter(Boolean);

    if (tokens.length === 0) {
      return false;
    }

    return tokens.every((token) => SAFE_FUNCTION_ARG_TOKEN_REGEX.test(token));
  }

  return false;
}

export function buildChartStyleCss(
  id: string,
  config: ChartStyleConfig,
): string | null {
  if (!SAFE_IDENTIFIER_REGEX.test(id)) {
    return null;
  }

  const entries = Object.entries(config).filter(
    ([key, itemConfig]) =>
      SAFE_IDENTIFIER_REGEX.test(key) &&
      Boolean(itemConfig && (itemConfig.theme || itemConfig.color)),
  );

  if (entries.length === 0) {
    return null;
  }

  const blocks: string[] = [];

  for (const [theme, prefix] of Object.entries(CHART_THEMES) as [
    ChartThemeName,
    string,
  ][]) {
    const declarations: string[] = [];

    for (const [key, itemConfig] of entries) {
      const rawColor = itemConfig.theme?.[theme] || itemConfig.color;
      if (typeof rawColor === "string" && isSafeCssColor(rawColor)) {
        declarations.push(`  --color-${key}: ${rawColor.trim()};`);
      }
    }

    if (declarations.length > 0) {
      const selector = prefix
        ? `${prefix} [data-chart=${id}]`
        : `[data-chart=${id}]`;
      blocks.push(`${selector} {\n${declarations.join("\n")}\n}`);
    }
  }

  if (blocks.length === 0) {
    return null;
  }

  return blocks.join("\n");
}
