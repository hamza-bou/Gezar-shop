import { useEffect, useState } from "react";
import {
  fetchCatalogCategories,
  fetchCatalogProducts,
} from "../api/catalog-api";
import type { CatalogCategory, CatalogProduct } from "../types";
import { ProductCard } from "../components/ProductCard";
import "./CatalogPage.css";

type CatalogState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "empty" }
  | { status: "success"; products: CatalogProduct[] };

type CategoryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; categories: CatalogCategory[] };

export function CatalogPage() {
  const [retryCount, setRetryCount] = useState(0);
  const [categoryRetryCount, setCategoryRetryCount] = useState(0);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState("");
  const [catalogState, setCatalogState] = useState<CatalogState>({
    status: "loading",
  });
  const [categoryState, setCategoryState] = useState<CategoryState>({
    status: "loading",
  });

  useEffect(() => {
    const controller = new AbortController();

    void fetchCatalogCategories(controller.signal)
      .then((categories) => {
        setCategoryState({ status: "success", categories });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Unable to load catalog categories:", error);
        setCategoryState({ status: "error" });
      });

    return () => controller.abort();
  }, [categoryRetryCount]);

  useEffect(() => {
    const controller = new AbortController();

    void fetchCatalogProducts(
      controller.signal,
      selectedCategorySlug || undefined,
    )
      .then((products) => {
        setCatalogState(
          products.length > 0
            ? { status: "success", products }
            : { status: "empty" },
        );
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Unable to load the store catalog:", error);
        setCatalogState({ status: "error" });
      });

    return () => controller.abort();
  }, [retryCount, selectedCategorySlug]);

  return (
    <div className="store-page">
      <header className="store-header">
        <div className="store-brand">
          <span className="store-brand__mark" aria-hidden="true">
            G
          </span>
          <span>Gezar</span>
        </div>
        <p className="store-header__note">Your local butcher shop</p>
      </header>

      <main className="store-content">
        <section className="catalog-intro" aria-labelledby="catalog-title">
          <p className="catalog-intro__eyebrow">Carefully prepared, freshly cut</p>
          <h1 id="catalog-title">Choose your cut.</h1>
          <p className="catalog-intro__description">
            Explore our preparations and choose the meat type that suits your
            table.
          </p>
        </section>

        <section className="catalog-section" aria-labelledby="selection-title">
          <div className="catalog-section__heading">
            <div>
              <p className="catalog-section__eyebrow">From our counter</p>
              <h2 id="selection-title">Today&apos;s selection</h2>
            </div>
            {catalogState.status === "success" ? (
              <p className="catalog-section__count">
                {catalogState.products.length}{" "}
                {catalogState.products.length === 1 ? "preparation" : "preparations"}
              </p>
            ) : null}
          </div>

          {categoryState.status === "loading" ? (
            <p className="catalog-message" role="status" aria-live="polite">
              Loading categories…
            </p>
          ) : null}

          {categoryState.status === "error" ? (
            <div className="catalog-message catalog-message--error" role="alert">
              <p>We couldn&apos;t load categories. Products are still shown.</p>
              <button
                className="catalog-retry"
                type="button"
                onClick={() => {
                  setCategoryRetryCount((count) => count + 1);
                }}
              >
                Try categories again
              </button>
            </div>
          ) : null}

          {categoryState.status === "success" ? (
            <div className="catalog-category-filter">
              <label htmlFor="catalog-category">Browse by category</label>
              <select
                id="catalog-category"
                value={selectedCategorySlug}
                onChange={(event) => {
                  setCatalogState({ status: "loading" });
                  setSelectedCategorySlug(event.currentTarget.value);
                }}
              >
                <option value="">All products</option>
                {categoryState.categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {catalogState.status === "loading" ? (
            <p className="catalog-message" role="status" aria-live="polite">
              Loading our selection…
            </p>
          ) : null}

          {catalogState.status === "error" ? (
            <div className="catalog-message catalog-message--error" role="alert">
              <p>We couldn&apos;t load the catalog. Please try again.</p>
              <button
                className="catalog-retry"
                type="button"
                onClick={() => {
                  setCatalogState({ status: "loading" });
                  setRetryCount((count) => count + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : null}

          {catalogState.status === "empty" ? (
            <p className="catalog-message" role="status">
              {selectedCategorySlug
                ? "No available products in this category right now."
                : "No products are available right now. Please check back soon."}
            </p>
          ) : null}

          {catalogState.status === "success" ? (
            <div className="product-grid">
              {catalogState.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : null}
        </section>
      </main>

      <footer className="store-footer">
        <p>Gezar · Fresh choices for your table</p>
      </footer>
    </div>
  );
}
