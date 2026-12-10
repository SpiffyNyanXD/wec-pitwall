import React from "react";
import { render } from "@testing-library/react";
import {
  buildChartStyleCss,
  isSafeCssColor,
  sanitizeChartId,
} from "@/lib/chartStyle";
import { ChartStyle } from "@/components/ui/chart";

describe("sanitizeChartId", () => {
  it("preserves safe identifier characters", () => {
    expect(sanitizeChartId("chart-lap_times-2026")).toBe("chart-lap_times-2026");
  });

  it("strips unsafe characters including colons, brackets, and HTML tags", () => {
    expect(sanitizeChartId(":r0:")).toBe("r0");
    expect(sanitizeChartId('id] { display: none; } <script>')).toBe(
      "iddisplaynonescript",
    );
    expect(sanitizeChartId("<>{};\"'")).toBe("");
  });
});

describe("isSafeCssColor", () => {
  it("accepts valid hex, named, var(), and functional CSS colors", () => {
    const validColors = [
      "#fff",
      "#ffff",
      "#E8002D",
      "#11223344",
      "crimson",
      "transparent",
      "var(--primary)",
      "var(--chart-1, #E8002D)",
      "hsl(var(--chart-1))",
      "hsl(var(--chart-1) / 0.5)",
      "hsl(217 91% 60%)",
      "hsl(217, 91%, 60%)",
      "hsla(217, 91%, 60%, 0.5)",
      "rgb(255, 0, 128)",
      "rgb(255 0 128 / 50%)",
      "rgba(255, 0, 128, 0.25)",
      "oklch(0.65 0.2 250)",
      "oklch(65% 0.2 250 / 80%)",
    ];

    for (const color of validColors) {
      expect(isSafeCssColor(color)).toBe(true);
    }
  });

  it("rejects CSS injection payloads and disallowed constructs", () => {
    const invalidColors = [
      "",
      "   ",
      "red; } body { display: none",
      "red</style><script>alert(1)</script>",
      "url(https://evil.example/leak.png)",
      "rgb(0, 0, 0) url(https://evil.example)",
      "expression(alert(1))",
      '"#fff"',
      "'#fff'",
      "hsl(217, 91%, 60%) /* comment */",
      "hsl(217, 91%, 60%)\nbody { color: red }",
      "#12345",
      "hsl()",
      "rgb(notanumber, 0, 0)",
    ];

    for (const color of invalidColors) {
      expect(isSafeCssColor(color)).toBe(false);
    }
  });
});

describe("buildChartStyleCss", () => {
  it("builds CSS rules for valid single colors and theme overrides", () => {
    const css = buildChartStyleCss("chart-standings", {
      ferrari: { color: "#E8002D" },
      toyota: {
        theme: {
          light: "hsl(var(--chart-1))",
          dark: "oklch(0.65 0.2 250 / 80%)",
        },
      },
    });

    expect(css).not.toBeNull();
    expect(css).toContain("[data-chart=chart-standings] {");
    expect(css).toContain("  --color-ferrari: #E8002D;");
    expect(css).toContain("  --color-toyota: hsl(var(--chart-1));");
    expect(css).toContain(".dark [data-chart=chart-standings] {");
    expect(css).toContain("  --color-toyota: oklch(0.65 0.2 250 / 80%);");
  });

  it("returns null when chart id is malicious or empty", () => {
    const config = { ferrari: { color: "#E8002D" } };

    expect(buildChartStyleCss("", config)).toBeNull();
    expect(
      buildChartStyleCss("chart-1] { display: none; } [x=", config),
    ).toBeNull();
    expect(
      buildChartStyleCss("chart</style><script>alert(1)</script>", config),
    ).toBeNull();
  });

  it("skips malicious keys and colors while keeping valid sibling entries", () => {
    const css = buildChartStyleCss("chart-pace", {
      validKey: { color: "hsl(var(--primary))" },
      "bad; } body { color: red } --x": { color: "#fff" },
      injectedColor: { color: "red; } body { display: none; }" },
      urlColor: { color: "url(https://evil.example/a)" },
      scriptBreakout: { color: "</style><script>alert(1)</script>" },
    });

    expect(css).not.toBeNull();
    expect(css).toContain("--color-validKey: hsl(var(--primary));");
    expect(css).not.toContain("body");
    expect(css).not.toContain("url(");
    expect(css).not.toContain("<script>");
  });

  it("returns null when all entries fail validation or have no color", () => {
    expect(buildChartStyleCss("chart-empty", {})).toBeNull();
    expect(
      buildChartStyleCss("chart-invalid", {
        "bad<key>": { color: "#fff" },
        badColor: { color: "url(javascript:alert(1))" },
      }),
    ).toBeNull();
  });
});

describe("ChartStyle component", () => {
  it("renders a style element with sanitized CSS for valid config", () => {
    const { container } = render(
      React.createElement(ChartStyle, {
        id: "chart-test",
        config: {
          pace: { color: "hsl(var(--primary))" },
        },
      }),
    );

    const styleEl = container.querySelector("style");
    expect(styleEl).not.toBeNull();
    expect(styleEl?.textContent).toContain("[data-chart=chart-test]");
    expect(styleEl?.textContent).toContain("--color-pace: hsl(var(--primary));");
  });

  it("returns null when all config entries or id fail validation", () => {
    const { container } = render(
      React.createElement(ChartStyle, {
        id: "bad]</style><script>alert(1)</script>",
        config: {
          pace: { color: "#fff" },
        },
      }),
    );

    expect(container.querySelector("style")).toBeNull();
  });
});
