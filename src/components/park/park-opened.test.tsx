import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ParkOpened } from "./park-opened";

const opened = vi.hoisted(() => vi.fn());
vi.mock("@/lib/analytics/events", () => ({ recordParkOpened: opened }));

it("counts a Park day once the page is there", () => {
  render(<ParkOpened />);
  expect(opened).toHaveBeenCalledOnce();
});
