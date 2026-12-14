// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DemoWorkspace from "../apps/web/src/pages/DemoWorkspace";

describe("Guest teacher demo workspace", () => {
  afterEach(() => cleanup());

  it("opens without an authenticated user and explains the temporary guest scope", () => {
    render(<MemoryRouter><DemoWorkspace /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Prepare your next class with confidence." })).toBeDefined();
    expect(screen.getByText(/Guest access is read-and-edit only/i)).toBeDefined();
    expect(screen.getByText(/Sample content · Not textbook-verified/i)).toBeDefined();
  });

  it("limits the built-in sample to Class 8 Science and supports editing the result", () => {
    render(<MemoryRouter><DemoWorkspace /></MemoryRouter>);
    const classSelect = screen.getByLabelText("Class") as HTMLSelectElement;
    fireEvent.change(classSelect, { target: { value: "7" } });
    expect(screen.getByRole("button", { name: "Generate sample" })).toHaveProperty("disabled", true);

    fireEvent.change(classSelect, { target: { value: "8" } });
    expect(screen.getByRole("button", { name: "Generate sample" })).toHaveProperty("disabled", false);
    fireEvent.click(screen.getByRole("button", { name: "Generate sample" }));

    expect(screen.getByRole("heading", { name: "Review your sample output" })).toBeDefined();
    expect(screen.getByText(/Sample fallback preview/i)).toBeDefined();
    const title = screen.getByLabelText("Editable title") as HTMLInputElement;
    fireEvent.change(title, { target: { value: "My edited lesson" } });
    expect(title.value).toBe("My edited lesson");
  });

  it("switches teaching tools and Kannada output language", () => {
    render(<MemoryRouter><DemoWorkspace /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Explain a concept/i }));
    fireEvent.change(screen.getByLabelText("Output language"), { target: { value: "ಕನ್ನಡ" } });
    fireEvent.click(screen.getByRole("button", { name: "Generate sample" }));
    expect(screen.getByDisplayValue("ಸೂಕ್ಷ್ಮಜೀವಿಗಳು — ಸರಳ ವಿವರಣೆ")).toBeDefined();
  });
});
