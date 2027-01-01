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

const categories = [
  {
    id: "demo-category-id",
    name: "Demo - Prepared meat",
    slug: "demo-prepared-meat",
  },
  {
    id: "second-demo-category-id",
    name: "Demo - Grill",
    slug: "demo-grill",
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
      vi.fn((url: string) =>
        Promise.resolve(
          url.includes("/categories")
            ? jsonResponse({ categories })
            : jsonResponse({ products }),
        ),
      ),
    );
    const user = userEvent.setup();

    render(<CatalogPage />);

    expect(
      await screen.findByRole("heading", { name: "Kefta" }),
    ).toBeTruthy();
    expect(screen.getByText("100.00")).toBeTruthy();
    expect(
      await screen.findByRole("option", { name: "Demo - Prepared meat" }),
    ).toBeTruthy();

    const selector = screen.getByRole("combobox", {
      name: "Choose meat type",
    });
    expect(selector.querySelectorAll("option")).toHaveLength(2);

    await user.selectOptions(selector, "bekri-id");
    expect(screen.getByText("110.00")).toBeTruthy();
  });

  it("requests products for the selected category from the loaded category list", async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url.includes("/categories")
          ? jsonResponse({ categories })
          : url.includes("?category=demo-grill")
            ? jsonResponse({ products: [] })
            : jsonResponse({ products }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<CatalogPage />);

    const selector = await screen.findByRole("combobox", {
      name: "Browse by category",
    });
    await user.selectOptions(selector, "demo-grill");

    expect(
      await screen.findByText("No available products in this category right now."),
    ).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/catalog/products?category=demo-grill",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("shows an empty state when the API returns no products", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve(
          url.includes("/categories")
            ? jsonResponse({ categories })
            : jsonResponse({ products: [] }),
        ),
      ),
    );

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
        .mockImplementationOnce(() => Promise.resolve(jsonResponse({ categories })))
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

  it("allows retrying when categories fail to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const categoryFetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("Category service unavailable"))
      .mockResolvedValueOnce(jsonResponse({ categories }));
    const fetchMock = vi.fn((url: string) =>
      url.includes("/categories")
        ? categoryFetch()
        : Promise.resolve(jsonResponse({ products })),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<CatalogPage />);

    expect(
      await screen.findByText(
        "We couldn't load categories. Products are still shown.",
      ),
    ).toBeTruthy();
    await user.click(
      screen.getByRole("button", { name: "Try categories again" }),
    );

    expect(
      await screen.findByRole("option", { name: "Demo - Prepared meat" }),
    ).toBeTruthy();
  });
});
