import { renderBootFallback } from "@/lib/bootFallback";

describe("renderBootFallback", () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    root = document.createElement("div");
    root.id = "root";
    document.body.appendChild(root);
  });

  afterEach(() => {
    root.remove();
  });

  it("returns early without throwing when root is null", () => {
    expect(() => renderBootFallback(null, new Error("boom"), true)).not.toThrow();
    expect(() => renderBootFallback(null, "boom", false)).not.toThrow();
  });

  it("renders error stack in DEV mode as escaped text without injecting HTML or XSS payloads", () => {
    const xssPayload = '<img src="x" onerror="alert(1)"><script>window.__xss = true;</script>';
    const err = new Error(xssPayload);
    err.stack = `Error: ${xssPayload}\n    at bootstrap (src/main.tsx:32:5)`;

    renderBootFallback(root, err, true);

    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("script")).toBeNull();

    const heading = root.querySelector("h2");
    expect(heading?.textContent).toBe("Failed to boot the application");

    const pre = root.querySelector("pre");
    expect(pre).not.toBeNull();
    expect(pre?.textContent).toContain(xssPayload);
    expect(pre?.textContent).toContain("at bootstrap");
  });

  it("hides error details and stack traces in production mode", () => {
    const err = new Error("Sensitive internal token xyz123");
    err.stack = "Error: Sensitive internal token xyz123\n    at secretFn (/app/src/secret.ts:10:2)";

    renderBootFallback(root, err, false);

    expect(root.querySelector("h2")?.textContent).toBe("Failed to boot the application");
    expect(root.querySelector("pre")).toBeNull();
    expect(root.textContent).not.toContain("Sensitive internal token");
    expect(root.textContent).not.toContain("secretFn");
  });

  it("handles non-Error thrown values safely", () => {
    renderBootFallback(root, "<b>plain string failure</b>", true);
    expect(root.querySelector("b")).toBeNull();
    expect(root.querySelector("pre")?.textContent).toBe("<b>plain string failure</b>");

    renderBootFallback(root, { code: 500 }, true);
    expect(root.querySelector("pre")?.textContent).toBe("[object Object]");

    const nullProto = Object.create(null);
    renderBootFallback(root, nullProto, true);
    expect(root.querySelector("pre")?.textContent).toBe("Unknown error");
  });

  it("replaces existing children and avoids hardcoded inline color styles", () => {
    const stale = document.createElement("span");
    stale.textContent = "stale content";
    root.appendChild(stale);

    renderBootFallback(root, new Error("boot failure"), true);

    expect(root.textContent).not.toContain("stale content");
    const container = root.firstElementChild as HTMLElement;
    expect(container.getAttribute("style")).toBeNull();
    expect(container.className).toContain("bg-background");
    expect(container.className).toContain("text-foreground");
  });
});
