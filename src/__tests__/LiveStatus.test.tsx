import { render, screen } from "@testing-library/react";
import { LiveStatus } from "@/components/LiveStatus";

describe("LiveStatus", () => {
  it("renders a polite status live region by default", () => {
    render(<LiveStatus id="filter-status">Showing 5 drivers.</LiveStatus>);

    const status = screen.getByRole("status");
    expect(status).toBeInTheDocument();
    expect(status).toHaveAttribute("id", "filter-status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveAttribute("aria-atomic", "true");
    expect(status).toHaveTextContent("Showing 5 drivers.");
  });

  it("stays mounted in the DOM when empty and updates in place", () => {
    const { rerender } = render(<LiveStatus id="username-status" />);

    const status = screen.getByRole("status");
    expect(status).toBeInTheDocument();
    expect(status).toBeEmptyDOMElement();

    rerender(<LiveStatus id="username-status">Checking...</LiveStatus>);
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toHaveTextContent("Checking...");
  });

  it("renders an assertive alert live region when politeness is assertive", () => {
    render(<LiveStatus politeness="assertive">Passwords do not match.</LiveStatus>);

    const alert = screen.getByRole("alert");
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveAttribute("aria-live", "assertive");
    expect(alert).toHaveAttribute("aria-atomic", "true");
    expect(alert).toHaveTextContent("Passwords do not match.");
  });

  it("applies sr-only class when srOnly is true", () => {
    render(<LiveStatus srOnly>Showing 8 circuits.</LiveStatus>);

    const status = screen.getByRole("status");
    expect(status).toHaveClass("sr-only");
  });
});
