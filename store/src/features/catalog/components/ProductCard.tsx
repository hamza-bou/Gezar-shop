import { useState } from "react";
import type { CatalogProduct } from "../types";
import "./ProductCard.css";

interface ProductCardProps {
  product: CatalogProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? "",
  );
  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) ??
    product.variants[0];
  const selectorId = `variant-${product.id}`;

  return (
    <article className="product-card">
      <div className="product-card__accent" aria-hidden="true" />
      <div className="product-card__content">
        <p className="product-card__eyebrow">Fresh selection</p>
        <h3 className="product-card__title">{product.name}</h3>
        {product.description ? (
          <p className="product-card__description">{product.description}</p>
        ) : null}

        <div className="product-card__choice">
          <label htmlFor={selectorId}>Choose meat type</label>
          <select
            id={selectorId}
            value={selectedVariant?.id ?? ""}
            onChange={(event) => setSelectedVariantId(event.currentTarget.value)}
          >
            {product.variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.name}
              </option>
            ))}
          </select>
        </div>

        {selectedVariant ? (
          <p className="product-card__price" aria-live="polite">
            <span>{selectedVariant.pricePerKg}</span>
            <span className="product-card__unit"> MAD / kg</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
