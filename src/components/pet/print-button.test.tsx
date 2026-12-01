import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PrintButton } from "./print-button";

it("asks the browser to print, without generating a file", () => {
  const print = vi.fn();
  vi.stubGlobal("print", print);
  render(<PrintButton />);
  fireEvent.click(screen.getByRole("button", { name: "Print or save PDF" }));
  expect(print).toHaveBeenCalledOnce();
  vi.unstubAllGlobals();
});
