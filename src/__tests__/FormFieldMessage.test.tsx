import { render, screen } from "@testing-library/react";
import { FormFieldMessage } from "@/components/FormFieldMessage";

describe("FormFieldMessage", () => {
  it("renders inline error message with id and destructive styling", () => {
    render(<FormFieldMessage id="email-error" message="Please enter a valid email address" />);

    const message = screen.getByText("Please enter a valid email address");
    expect(message).toBeInTheDocument();
    expect(message).toHaveAttribute("id", "email-error");
    expect(message).toHaveClass("text-destructive");
  });

  it("renders nothing when message is empty or undefined", () => {
    const { container, rerender } = render(<FormFieldMessage id="email-error" />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FormFieldMessage id="email-error" message="" />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FormFieldMessage id="email-error" message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("merges custom className", () => {
    render(<FormFieldMessage id="password-error" message="Too short" className="mt-2" />);

    const message = screen.getByText("Too short");
    expect(message).toHaveClass("text-destructive");
    expect(message).toHaveClass("mt-2");
  });
});
