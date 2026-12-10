import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SeasonFilterGroup } from "@/components/SeasonFilterGroup";

describe("SeasonFilterGroup", () => {
  it("renders a labeled group with radio items, valid aria-checked states, and no aria-controls", () => {
    render(
      <SeasonFilterGroup
        value="2025"
        onValueChange={jest.fn()}
        options={["2024", "2025"]}
      />,
    );

    const group = screen.getByRole("group", { name: "Select season" });
    expect(group).toBeInTheDocument();

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);

    const option2024 = screen.getByRole("radio", { name: "2024" });
    const option2025 = screen.getByRole("radio", { name: "2025" });

    expect(option2024).toHaveAttribute("aria-checked", "false");
    expect(option2025).toHaveAttribute("aria-checked", "true");

    for (const radio of radios) {
      expect(radio).not.toHaveAttribute("aria-controls");
    }
  });

  it("supports a custom ariaLabel", () => {
    render(
      <SeasonFilterGroup
        value="2026"
        onValueChange={jest.fn()}
        options={["2026", "2025", "2024"]}
        ariaLabel="Championship season"
      />,
    );

    expect(screen.getByRole("group", { name: "Championship season" })).toBeInTheDocument();
  });

  it("switches selection on click and prevents deselecting the active season", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();

    function ControlledWrapper() {
      const [season, setSeason] = useState("2025");
      return (
        <SeasonFilterGroup
          value={season}
          onValueChange={(next) => {
            onValueChange(next);
            setSeason(next);
          }}
          options={["2024", "2025"]}
        />
      );
    }

    render(<ControlledWrapper />);

    const option2024 = screen.getByRole("radio", { name: "2024" });
    const option2025 = screen.getByRole("radio", { name: "2025" });

    // Clicking the already active season does not deselect it
    await user.click(option2025);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(option2025).toHaveAttribute("aria-checked", "true");
    expect(option2024).toHaveAttribute("aria-checked", "false");

    // Clicking another season selects it
    await user.click(option2024);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("2024");
    expect(option2024).toHaveAttribute("aria-checked", "true");
    expect(option2025).toHaveAttribute("aria-checked", "false");

    // Clicking the newly active season keeps it selected
    await user.click(option2024);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(option2024).toHaveAttribute("aria-checked", "true");
  });

  it("supports keyboard Tab entry, ArrowRight/ArrowLeft navigation, and Space/Enter activation", async () => {
    const user = userEvent.setup();

    function ControlledWrapper() {
      const [season, setSeason] = useState<"2026" | "2025" | "2024">("2026");
      return (
        <SeasonFilterGroup
          value={season}
          onValueChange={setSeason}
          options={["2026", "2025", "2024"] as const}
        />
      );
    }

    render(<ControlledWrapper />);

    const option2026 = screen.getByRole("radio", { name: "2026" });
    const option2025 = screen.getByRole("radio", { name: "2025" });
    const option2024 = screen.getByRole("radio", { name: "2024" });

    // Tab enters the group on the currently active season
    await user.tab();
    expect(option2026).toHaveFocus();
    expect(option2026).toHaveAttribute("aria-checked", "true");

    // Pressing Space on the already active season keeps it selected
    await user.keyboard(" ");
    expect(option2026).toHaveAttribute("aria-checked", "true");

    // ArrowRight moves focus to 2025 and Space activates it
    await user.keyboard("{ArrowRight}");
    expect(option2025).toHaveFocus();
    await user.keyboard(" ");
    expect(option2025).toHaveAttribute("aria-checked", "true");
    expect(option2026).toHaveAttribute("aria-checked", "false");

    // ArrowRight moves focus to 2024 and Enter activates it
    await user.keyboard("{ArrowRight}");
    expect(option2024).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(option2024).toHaveAttribute("aria-checked", "true");
    expect(option2025).toHaveAttribute("aria-checked", "false");

    // ArrowLeft moves focus back to 2025
    await user.keyboard("{ArrowLeft}");
    expect(option2025).toHaveFocus();
  });
});
