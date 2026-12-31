import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogPage } from "./CatalogPage";

const products = [
  {
    id: "kefta-id",
    name: "Kefta",
    description: "Prepared fresh",
    variants: [
      { id: "ghenmi-id", name: "Ghenmi", pricePerKg: "100.00" },
      { id: "bekri-id", name: "Bekri", pricePerKg: "110.00" },
    ],
  },
];

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("CatalogPage", () => {
  it("loads products and updates the exact price when a variation changes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ products })),
    );
    const user = userEvent.setup();

    render(<CatalogPage />);

    expect(
      await screen.findByRole("heading", { name: "Kefta" }),
    ).toBeTruthy();
    expect(screen.getByText("100.00")).toBeTruthy();

    const selector = screen.getByRole("combobox", {
      name: "Choose meat type",
    });
    expect(selector.querySelectorAll("option")).toHaveLength(2);

    await user.selectOptions(selector, "bekri-id");
    expect(screen.getByText("110.00")).toBeTruthy();
  });

  it("shows an empty state when the API returns no products", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ products: [] })));

    render(<CatalogPage />);

    expect(
      await screen.findByText(
        "No products are available right now. Please check back soon.",
      ),
    ).toBeTruthy();
  });

  it("shows an error and retries the request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValueOnce(new Error("Network unavailable"))
        .mockResolvedValueOnce(jsonResponse({ products })),
    );
    const user = userEvent.setup();

    render(<CatalogPage />);

    expect(await screen.findByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Kefta" }),
    ).toBeTruthy();
  });
});
