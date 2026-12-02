import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Address } from "@solana/kit";
import { ParkWaves, type ParkNeighbour } from "./park-waves";

const state = vi.hoisted(() => ({
  me: null as string | null,
  books: {} as Record<string, { recent: Array<{ visitor: string; at: number }> } | null | "error">,
  wave: vi.fn(),
  refresh: vi.fn(),
  waits: false,
}));
vi.mock("@solana/react", async () => {
  const React = await import("react");
  return {
    useRequest(fn: (() => Promise<unknown>) | null) {
      const [read, setRead] = React.useState<{ status: string; data?: unknown }>({ status: fn ? "fetching" : "idle" });
      const [tick, setTick] = React.useState(0);
      React.useEffect(() => {
        if (!fn) return;
        let live = true;
        setRead({ status: "fetching" });
        fn().then(
          (data) => live && setRead({ status: "success", data }),
          () => live && setRead({ status: "error" }),
        );
        return () => { live = false; };
      }, [fn, tick]);
      return { ...read, refresh: () => setTick((value) => value + 1) };
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: state.refresh }) }));
vi.mock("@/lib/solana/browser-client", () => ({
  useConnected: () => (state.me ? { account: { address: state.me }, signer: {} } : null),
  rpc: {},
}));
vi.mock("@/lib/solana/use-send", () => ({
  usePawketSend: () => ({ busy: false, act: vi.fn() }),
  useSponsor: () => ({ data: { available: !state.waits } }),
  rentWaits: () => state.waits,
}));
vi.mock("@/lib/solana/accounts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/solana/accounts")>()),
  fetchGuestbook: async (_rpc: unknown, pet: string) => {
    const book = state.books[pet];
    if (book === "error") throw new Error("Solana did not answer");
    return book ?? null;
  },
}));
vi.mock("@/components/pet/wave", () => ({ waveAt: state.wave }));

const TODAY = Math.floor(Date.now() / 86_400_000);
const neighbours: ParkNeighbour[] = [
  {
    address: "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf" as Address,
    name: "Miso",
    owner: "owner-miso" as Address,
    look: { form: "cat", temper: "curious", feeling: "happy", wearing: null, seed: "Miso" },
    level: 4,
    out: true,
  },
  {
    address: "G1rX7waSkiFWy4MpKBupo2iLqXMjmiDSHEaty4TtCMy" as Address,
    name: "Pepper",
    owner: "owner-pepper" as Address,
    look: { form: "cat", temper: "cozy", feeling: "happy", wearing: null, seed: "Pepper" },
    level: 3,
    out: false,
  },
];

beforeEach(() => {
  state.me = null;
  state.books = {};
  state.wave.mockReset();
  state.refresh.mockReset();
  state.waits = false;
});

it("shows neighbours and a way to connect before there is a wallet", () => {
  render(<ParkWaves neighbours={neighbours} today={TODAY} />);
  expect(screen.getByText("Miso")).toBeVisible();
  expect(screen.getByText("Pepper")).toBeVisible();
  expect(screen.getAllByRole("button", { name: "Wave" })).toHaveLength(2);
});

it("marks the visitor's own pet and a pet already waved at today", async () => {
  state.me = "owner-miso";
  state.books = { [`G1rX7waSkiFWy4MpKBupo2iLqXMjmiDSHEaty4TtCMy`]: { recent: [{ visitor: "owner-miso", at: TODAY * 86_400 }] } };
  render(<ParkWaves neighbours={neighbours} today={TODAY} />);
  expect(screen.getByText("Yours")).toBeVisible();
  await waitFor(() => expect(screen.getByText("Waved today")).toBeVisible());
  expect(screen.queryByRole("button", { name: "Wave" })).toBeNull();
});

it("waves once confirmed, and never claims it before", async () => {
  state.me = "visitor";
  state.books = {};
  state.wave.mockResolvedValue({ outcome: "confirmed" });
  render(<ParkWaves neighbours={neighbours} today={TODAY} />);
  await waitFor(() => expect(screen.getAllByRole("button", { name: /Wave at/ })).toHaveLength(2));
  fireEvent.click(screen.getAllByRole("button", { name: /Wave at/ })[0]);
  await waitFor(() => expect(screen.getByText("Waved today")).toBeVisible());
  expect(state.wave).toHaveBeenCalledWith(expect.anything(), neighbours[0].address, "Miso");
  expect(state.refresh).toHaveBeenCalled();
});

it("does not offer a wave while the guestbook read is unknown", async () => {
  state.me = "visitor";
  state.books = {
    [`4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf`]: "error",
    [`G1rX7waSkiFWy4MpKBupo2iLqXMjmiDSHEaty4TtCMy`]: null,
  };
  render(<ParkWaves neighbours={neighbours} today={TODAY} />);
  await waitFor(() => expect(screen.getByText(/Solana did not answer when this page asked/)).toBeVisible());
  await waitFor(() => expect(screen.getAllByRole("button", { name: /Wave at/ })).toHaveLength(2));
  for (const button of screen.getAllByRole("button", { name: /Wave at/ })) expect(button).toHaveAttribute("aria-disabled", "true");
});
