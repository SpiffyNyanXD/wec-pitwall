function formatBootError(error: unknown): string {
  if (error instanceof Error) {
    return error.stack || error.message || String(error);
  }

  try {
    return String(error);
  } catch {
    return "Unknown error";
  }
}

export function renderBootFallback(
  root: HTMLElement | null,
  error: unknown,
  isDev: boolean,
): void {
  if (!root) {
    return;
  }

  const doc = root.ownerDocument;
  root.replaceChildren();

  const container = doc.createElement("div");
  container.setAttribute("role", "alert");
  container.className =
    "min-h-screen bg-background text-foreground flex items-center justify-center p-4 sm:p-6 overflow-auto";

  const card = doc.createElement("div");
  card.className =
    "w-full max-w-lg rounded-lg border border-border bg-card text-card-foreground p-6 space-y-4";

  const heading = doc.createElement("h2");
  heading.className = "text-lg font-semibold text-destructive";
  heading.textContent = "Failed to boot the application";

  const description = doc.createElement("p");
  description.className = "text-sm text-muted-foreground";
  description.textContent =
    "An unexpected error occurred while starting the application. Please try reloading the page.";

  const reloadButton = doc.createElement("button");
  reloadButton.type = "button";
  reloadButton.className =
    "min-h-[44px] inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90";
  reloadButton.textContent = "Reload page";
  reloadButton.addEventListener("click", () => {
    window.location.reload();
  });

  card.append(heading, description, reloadButton);

  if (isDev) {
    const pre = doc.createElement("pre");
    pre.className =
      "mt-4 max-h-64 overflow-auto rounded-md border border-border bg-muted p-4 font-mono text-xs text-muted-foreground whitespace-pre-wrap break-words";
    pre.textContent = formatBootError(error);
    card.append(pre);
  }

  container.append(card);
  root.append(container);
}
