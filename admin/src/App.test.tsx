import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

describe("Tailwind admin shell", () => {
  it("shows invalid credentials in the login page", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(401, { error: { message: "Unauthorized" } }))
      .mockResolvedValueOnce(jsonResponse(401, {
        error: { message: "Email or password is incorrect." },
      })));
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText("Email"), "admin@gezar.test");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Email or password is incorrect.",
    );
  });

  it("renders dashboard charts and KPIs from live management data", async () => {
    const now = new Date();
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        products: [{
          id: "product-1",
          name: "Kefta",
          description: null,
          isActive: true,
          categories: [],
          variants: [],
        }],
      }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { users: [] }))
      .mockResolvedValueOnce(jsonResponse(200, {
        orders: [{
          id: "order-1",
          status: "NEW",
          currencyCode: "MAD",
          totalAmount: "420.00",
          createdAt: now.toISOString(),
          items: [{
            id: "item-1",
            productNameSnapshot: "Kefta",
            variantNameSnapshot: "Ghenmi",
            quantityKg: 3,
            unitPricePerKg: "140.00",
            lineTotal: "420.00",
          }],
        }],
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        stock: [{
          id: "variant-1",
          name: "Ghenmi",
          isActive: true,
          product: { id: "product-1", name: "Kefta", isActive: true },
          inventory: { onHandKg: "8", reservedKg: "1", availableKg: "7" },
        }],
      })));
    window.history.replaceState({}, "", "/dashboard");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Sales performance" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Daily sales revenue for the last seven days" })).toBeTruthy();
    expect(screen.getAllByText("420 MAD").length).toBe(2);
    expect(screen.getByText("3 kg")).toBeTruthy();
    expect(screen.getByText("Kefta", { exact: true })).toBeTruthy();
  });

  it("lists categories in a table", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [] }))
      .mockResolvedValueOnce(jsonResponse(200, {
        categories: [{ id: "1", name: "Prepared meat", slug: "prepared-meat", isActive: true }],
      })));
    window.history.replaceState({}, "", "/categories/list");
    render(<App />);
    expect(await screen.findByRole("columnheader", { name: "Name" })).toBeTruthy();
    expect(screen.getByText("Prepared meat")).toBeTruthy();
  });

  it("shows the add category form", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] })));
    window.history.replaceState({}, "", "/categories/add");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Add category" })).toBeTruthy();
    expect(screen.getByText("Category name")).toBeTruthy();
  });

  it("creates a category with an auto-generated URL slug", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] }))
      .mockResolvedValueOnce(jsonResponse(201, {
        category: { id: "category-1", name: "Prepared cuts", slug: "prepared-cuts", isActive: true },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] }));
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState({}, "", "/categories/add");
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText(/Category name/), "Prepared cuts");
    expect((screen.getByLabelText(/URL slug/) as HTMLInputElement).value).toBe("prepared-cuts");
    await user.click(screen.getByRole("button", { name: "Create category" }));
    expect((await screen.findByRole("status")).textContent).toContain("Category created successfully.");
    const createCall = fetchMock.mock.calls.find(([url, options]) =>
      url === "/api/admin/manage/categories" && options?.method === "POST",
    );
    expect(createCall).toBeTruthy();
    expect(JSON.parse(String(createCall?.[1]?.body))).toEqual({
      name: "Prepared cuts",
      slug: "prepared-cuts",
    });
  });

  it("edits category details through the catalog editor", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [] }))
      .mockResolvedValueOnce(jsonResponse(200, {
        categories: [{ id: "category-1", name: "Old name", slug: "old-name", isActive: true }],
      }))
      .mockResolvedValueOnce(jsonResponse(200, {}))
      .mockResolvedValueOnce(jsonResponse(200, { products: [] }))
      .mockResolvedValueOnce(jsonResponse(200, {
        categories: [{ id: "category-1", name: "Fresh cuts", slug: "fresh-cuts", isActive: true }],
      }));
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState({}, "", "/categories/list");
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const nameInput = await screen.findByLabelText(/Category name/);
    await user.clear(nameInput);
    await user.type(nameInput, "Fresh cuts");
    expect((screen.getByLabelText(/URL slug/) as HTMLInputElement).value).toBe("fresh-cuts");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect((await screen.findByRole("status")).textContent).toContain("Changes saved successfully.");
    const updateCall = fetchMock.mock.calls.find(([url, options]) =>
      url === "/api/admin/manage/categories/category-1" && options?.method === "PATCH",
    );
    expect(JSON.parse(String(updateCall?.[1]?.body))).toEqual({
      name: "Fresh cuts",
      slug: "fresh-cuts",
      isActive: true,
    });
  });

  it("creates a product variation with its own price", async () => {
    const product = {
      id: "product-1",
      name: "Kefta",
      description: null,
      isActive: true,
      categories: [],
      variants: [],
    };
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [product] }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] }))
      .mockResolvedValueOnce(jsonResponse(201, {
        variant: { id: "variant-1", name: "Ghenmi", pricePerKg: "125.00", isActive: true },
      }))
      .mockResolvedValueOnce(jsonResponse(200, { products: [product] }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] }));
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState({}, "", "/products/add");
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("option", { name: "Kefta" });
    await user.selectOptions(await screen.findByLabelText("Parent product"), "product-1");
    await user.type(screen.getByLabelText("Variation name"), "Ghenmi");
    await user.type(screen.getByLabelText("Price per kilogram (MAD)"), "125");
    await user.click(screen.getByRole("button", { name: "Add variation" }));
    expect((await screen.findByRole("status")).textContent).toContain("Variation created");
    const createCall = fetchMock.mock.calls.find(([url, options]) =>
      url === "/api/admin/manage/products/product-1/variants" && options?.method === "POST",
    );
    expect(JSON.parse(String(createCall?.[1]?.body))).toEqual({
      name: "Ghenmi",
      pricePerKg: "125",
    });
  });

  it("lists products and variations", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        products: [{
          id: "1",
          name: "Kefta",
          description: "Prepared meat",
          isActive: true,
          categories: [],
          variants: [{
            id: "2",
            name: "Ghenmi",
            pricePerKg: "100.00",
            isActive: true,
            inventory: null,
          }],
        }],
      }))
      .mockResolvedValueOnce(jsonResponse(200, { categories: [] })));
    window.history.replaceState({}, "", "/products/list");
    render(<App />);
    expect(await screen.findByText("Kefta")).toBeTruthy();
    expect(screen.getByText("Ghenmi")).toBeTruthy();
  });

  it("lists clients and exposes activation", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        users: [{
          id: "1",
          email: "client@gezar.test",
          role: "customer",
          isActive: true,
          createdAt: "",
          updatedAt: "",
        }],
      })));
    window.history.replaceState({}, "", "/clients/list");
    render(<App />);
    expect(await screen.findByText("client@gezar.test")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Deactivate" })).toBeTruthy();
  });

  it("lists orders", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        orders: [{
          id: "00000000-0000-4000-8000-000000000401",
          status: "NEW",
          currencyCode: "MAD",
          totalAmount: "251.00",
          createdAt: "",
          items: [],
        }],
      })));
    window.history.replaceState({}, "", "/orders/list");
    render(<App />);
    expect(await screen.findByText("#00000000")).toBeTruthy();
  });

  it("shows order item snapshots on the order detail route", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        order: {
          id: "12345678-0000-4000-8000-000000000401",
          status: "PREPARED",
          currencyCode: "MAD",
          totalAmount: "251.00",
          createdAt: "2027-01-01T10:00:00.000Z",
          items: [{
            id: "item-1",
            productVariantId: "variant-1",
            productNameSnapshot: "Kefta at purchase",
            variantNameSnapshot: "Ghenmi at purchase",
            quantityKg: 2,
            unitPricePerKg: "125.50",
            lineTotal: "251.00",
          }],
        },
      })));
    window.history.replaceState({}, "", "/orders/12345678-0000-4000-8000-000000000401");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Order #12345678" })).toBeTruthy();
    expect(await screen.findByText("Kefta at purchase")).toBeTruthy();
    expect(screen.getByText("Ghenmi at purchase")).toBeTruthy();
    expect(screen.getByText("125.50 MAD")).toBeTruthy();
  });

  it("loads inventory controls", async () => {
    vi.stubGlobal("fetch", vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(200, {
        user: { id: "admin-1", email: "admin@gezar.test", role: "admin" },
      }))
      .mockResolvedValueOnce(jsonResponse(200, {
        stock: [{
          id: "2",
          name: "Ghenmi",
          isActive: true,
          product: { id: "1", name: "Kefta", isActive: true },
          inventory: { onHandKg: "8.000", reservedKg: "1.000", availableKg: "7.000" },
        }],
      })));
    window.history.replaceState({}, "", "/stock");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Inventory" })).toBeTruthy();
    expect(screen.getByLabelText("Variation")).toBeTruthy();
  });
});
