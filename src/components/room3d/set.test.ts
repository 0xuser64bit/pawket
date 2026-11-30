import { expect, it } from "vitest";
import type { Object3D } from "three";
import { buildRoom } from "./set";

const named = (group: Object3D, name: string) => group.children.filter((child) => child.name === name);
const leaves = (group: Object3D) => named(group, "leaf");
const flakes = (group: Object3D) => named(group, "flake");

it("lets leaves fall past the window in autumn only, inside the glass", () => {
  const room = buildRoom();
  expect(leaves(room.group).length).toBeGreaterThan(0);
  room.tick(new Date(2026, 5, 21, 12));
  expect(leaves(room.group).every((leaf) => !leaf.visible)).toBe(true);
  room.tick(new Date(2026, 9, 21, 12));
  for (const leaf of leaves(room.group)) {
    expect(leaf.visible).toBe(true);
    expect(Math.abs(leaf.position.x - room.window.x)).toBeLessThan(0.45);
  }
});

it("lets snow drift past the window in winter only, and holds the leaves back", () => {
  const room = buildRoom();
  expect(flakes(room.group).length).toBeGreaterThan(0);
  room.tick(new Date(2026, 5, 21, 12));
  expect(flakes(room.group).every((flake) => !flake.visible)).toBe(true);
  room.tick(new Date(2026, 11, 21, 12));
  for (const flake of flakes(room.group)) {
    expect(flake.visible).toBe(true);
    expect(Math.abs(flake.position.x - room.window.x)).toBeLessThan(0.45);
    expect(flake.position.y).toBeLessThan(room.window.y + 1.0);
  }
  expect(leaves(room.group).every((leaf) => !leaf.visible)).toBe(true);
  room.tick(new Date(2026, 9, 21, 12));
  expect(flakes(room.group).every((flake) => !flake.visible)).toBe(true);
});
