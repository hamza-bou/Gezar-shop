import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { apiRequest } from "../lib/api";
import type { Category, Product, Variant } from "../types/admin";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Table } from "../components/ui/Table";
import {
  FormCard,
  FormFeedback,
  FormField,
  formControlClassName,
  primaryButtonClassName,
} from "../components/ui/FormControls";

type EditingItem =
  | { kind: "category"; item: Category }
  | { kind: "product"; item: Product }
  | { kind: "variant"; item: Variant; product: Product };

const secondaryButtonClassName =
  "inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function EditDialog({
  editing,
  categories,
  saving,
  onClose,
  onSave,
}: {
  editing: EditingItem;
  categories: Category[];
  saving: boolean;
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const [name, setName] = useState(
    editing.kind === "category" ? editing.item.name : editing.kind === "product" ? editing.item.name : editing.item.name,
  );
  const [slug, setSlug] = useState(editing.kind === "category" ? editing.item.slug : "");
  const [description, setDescription] = useState(
    editing.kind === "product" ? editing.item.description ?? "" : "",
  );
  const [pricePerKg, setPricePerKg] = useState(
    editing.kind === "variant" ? editing.item.pricePerKg : "",
  );
  const [categoryIds, setCategoryIds] = useState(
    editing.kind === "product" ? editing.item.categories.map((category) => category.id) : [],
  );
  const title =
    editing.kind === "category"
      ? "Edit category"
      : editing.kind === "product"
        ? "Edit product"
        : "Edit variation";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/50 p-4" role="presentation">
      <section
        aria-labelledby="edit-dialog-title"
        aria-modal="true"
        className="my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        role="dialog"
      >
        <header className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 id="edit-dialog-title" className="text-base font-bold text-slate-950 dark:text-white">{title}</h2>
          {editing.kind === "variant" && (
            <p className="mt-1 text-xs text-slate-500">{editing.product.name}</p>
          )}
        </header>
        <form className="grid gap-4 p-5 sm:p-6" onSubmit={onSave}>
          <FormField label={editing.kind === "variant" ? "Variation name" : editing.kind === "product" ? "Product name" : "Category name"}>
            <input
              className={formControlClassName}
              name="name"
              onChange={(event) => {
                setName(event.target.value);
                if (editing.kind === "category") setSlug(slugify(event.target.value));
              }}
              required
              value={name}
            />
          </FormField>
          {editing.kind === "category" && (
            <FormField label="URL slug" hint="Use lowercase letters, numbers, and hyphens.">
              <input
                className={formControlClassName}
                name="slug"
                onChange={(event) => setSlug(event.target.value)}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                required
                value={slug}
              />
            </FormField>
          )}
          {editing.kind === "product" && (
            <>
              <FormField label="Description" hint="A short description shown with the product.">
                <textarea
                  className={formControlClassName}
                  name="description"
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  value={description}
                />
              </FormField>
              <fieldset className="grid gap-2">
                <legend className="mb-1 text-xs font-bold text-slate-700 dark:text-slate-300">Categories</legend>
                {categories.map((category) => (
                  <label key={category.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
                    <input
                      checked={categoryIds.includes(category.id)}
                      onChange={(event) =>
                        setCategoryIds((current) =>
                          event.target.checked
                            ? [...current, category.id]
                            : current.filter((id) => id !== category.id),
                        )
                      }
                      name="categoryIds"
                      type="checkbox"
                      value={category.id}
                    />
                    {category.name}
                  </label>
                ))}
              </fieldset>
            </>
          )}
          {editing.kind === "variant" && (
            <FormField label="Price per kilogram (MAD)">
              <input
                className={formControlClassName}
                min="0"
                name="pricePerKg"
                onChange={(event) => setPricePerKg(event.target.value)}
                required
                step="0.01"
                type="number"
                value={pricePerKg}
              />
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button className={secondaryButtonClassName} disabled={saving} onClick={onClose} type="button">Cancel</button>
            <button className={primaryButtonClassName} disabled={saving} type="submit">
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function CatalogPage({
  mode,
}: {
  mode: "products-list" | "products-add" | "categories-list" | "categories-add";
}) {
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [productName, setProductName] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productCategoryIds, setProductCategoryIds] = useState<string[]>([]);
  const [variantProductId, setVariantProductId] = useState("");
  const [variantName, setVariantName] = useState("");
  const [variantPrice, setVariantPrice] = useState("");
  const [editing, setEditing] = useState<EditingItem | null>(null);

  async function load(showLoading = false) {
    if (showLoading) setLoading(true);
    try {
      const [catalogPayload, categoryPayload] = await Promise.all([
        apiRequest<{ products: Product[] }>("/api/admin/manage/catalog"),
        apiRequest<{ categories: Category[] }>("/api/admin/manage/categories"),
      ]);
      setCatalog(catalogPayload.products);
      setCategories(categoryPayload.categories);
      setError("");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load catalog.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function showError(caughtError: unknown, fallback: string) {
    setError(caughtError instanceof Error ? caughtError.message : fallback);
  }

  async function createCategory(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await apiRequest("/api/admin/manage/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: categoryName, slug: categorySlug }),
      });
      setCategoryName("");
      setCategorySlug("");
      setSlugTouched(false);
      setNotice("Category created successfully.");
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to create category.");
    } finally {
      setSaving(false);
    }
  }

  async function createProduct(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const payload = await apiRequest<{ product: Product }>("/api/admin/manage/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: productName,
          description: productDescription || null,
          categoryIds: productCategoryIds,
        }),
      });
      setProductName("");
      setProductDescription("");
      setProductCategoryIds([]);
      setVariantProductId(payload.product.id);
      setNotice("Product created. Add one or more variations below.");
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to create product.");
    } finally {
      setSaving(false);
    }
  }

  async function createVariant(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await apiRequest(`/api/admin/manage/products/${variantProductId}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: variantName, pricePerKg: variantPrice }),
      });
      setVariantName("");
      setVariantPrice("");
      setNotice("Variation created with an empty stock record.");
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to create variation.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: Category) {
    setError("");
    try {
      await apiRequest(`/api/admin/manage/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: category.name,
          slug: category.slug,
          isActive: !category.isActive,
        }),
      });
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to update category status.");
    }
  }

  async function toggleProduct(product: Product) {
    setError("");
    try {
      await apiRequest(`/api/admin/manage/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          description: product.description,
          isActive: !product.isActive,
          categoryIds: product.categories.map((category) => category.id),
        }),
      });
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to update product status.");
    }
  }

  async function toggleVariant(variant: Variant) {
    setError("");
    try {
      await apiRequest(`/api/admin/manage/variants/${variant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: variant.name,
          pricePerKg: variant.pricePerKg,
          isActive: !variant.isActive,
        }),
      });
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to update variation status.");
    }
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "");
    setError("");
    setNotice("");
    setSaving(true);
    try {
      if (editing.kind === "category") {
        await apiRequest(`/api/admin/manage/categories/${editing.item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            slug: String(formData.get("slug") ?? ""),
            isActive: editing.item.isActive,
          }),
        });
      } else if (editing.kind === "product") {
        await apiRequest(`/api/admin/manage/products/${editing.item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            description: String(formData.get("description") ?? "") || null,
            isActive: editing.item.isActive,
            categoryIds: formData.getAll("categoryIds").map(String),
          }),
        });
      } else {
        await apiRequest(`/api/admin/manage/variants/${editing.item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            pricePerKg: String(formData.get("pricePerKg") ?? ""),
            isActive: editing.item.isActive,
          }),
        });
      }
      setEditing(null);
      setNotice("Changes saved successfully.");
      await load(true);
    } catch (caughtError) {
      showError(caughtError, "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  if (mode === "categories-add") {
    return (
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
        <PageHeader
          title="Add category"
          eyebrow="Catalog setup"
          action={<Link className={secondaryButtonClassName} to="/categories/list">Back to categories</Link>}
        />
        {error && <FormFeedback kind="error">{error}</FormFeedback>}
        {notice && <FormFeedback kind="success">{notice}</FormFeedback>}
        <FormCard
          className="max-w-3xl"
          description="Create a clear category so customers can browse related products in the shop."
          title="Category details"
        >
          <form className="grid gap-5" onSubmit={createCategory}>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Category name" hint="Use the name customers will see in the store.">
                <input
                  autoComplete="off"
                  className={formControlClassName}
                  maxLength={120}
                  onChange={(event) => {
                    setCategoryName(event.target.value);
                    if (!slugTouched) setCategorySlug(slugify(event.target.value));
                  }}
                  placeholder="e.g. Prepared cuts"
                  required
                  value={categoryName}
                />
              </FormField>
              <FormField label="URL slug" hint="Lowercase letters, numbers, and hyphens only.">
                <input
                  className={formControlClassName}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setCategorySlug(event.target.value);
                  }}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  placeholder="prepared-cuts"
                  required
                  value={categorySlug}
                />
              </FormField>
            </div>
            <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row">
              <Link className={secondaryButtonClassName} to="/categories/list">Cancel</Link>
              <button className={primaryButtonClassName} disabled={saving} type="submit">
                {saving ? "Creating..." : "Create category"}
              </button>
            </div>
          </form>
        </FormCard>
      </main>
    );
  }

  if (mode === "products-add") {
    return (
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
        <PageHeader
          title="Add product"
          eyebrow="Catalog setup"
          action={<Link className={secondaryButtonClassName} to="/products/list">Back to products</Link>}
        />
        {error && <FormFeedback kind="error">{error}</FormFeedback>}
        {notice && <FormFeedback kind="success">{notice}</FormFeedback>}
        <div className="grid max-w-6xl gap-4 2xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
          <FormCard
            description="Start with the product information customers will see in your catalog."
            title="Product details"
          >
            <form className="grid gap-5" onSubmit={createProduct}>
              <FormField label="Product name" hint="For example, Kefta or Cotlit.">
                <input
                  autoComplete="off"
                  className={formControlClassName}
                  maxLength={120}
                  onChange={(event) => setProductName(event.target.value)}
                  placeholder="Product name"
                  required
                  value={productName}
                />
              </FormField>
              <FormField label="Description" hint="Optional. Keep it short and useful for shoppers.">
                <textarea
                  className={formControlClassName}
                  maxLength={2000}
                  onChange={(event) => setProductDescription(event.target.value)}
                  placeholder="Describe this product..."
                  rows={5}
                  value={productDescription}
                />
              </FormField>
              <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                <button className={primaryButtonClassName} disabled={saving} type="submit">
                  {saving ? "Creating..." : "Create product"}
                </button>
              </div>
            </form>
          </FormCard>
          <div className="grid content-start gap-4">
            <FormCard
              description="Assign the product to one or more store categories."
              title="Categories"
            >
              {categories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center dark:border-slate-700">
                  <p className="text-xs text-slate-500">No categories available.</p>
                  <Link className="mt-2 inline-block text-xs font-bold text-blue-600" to="/categories/add">Create a category</Link>
                </div>
              ) : (
                <div className="grid gap-2">
                  {categories.map((category) => (
                    <label key={category.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-xs font-semibold text-slate-700 transition hover:border-blue-300 dark:border-slate-700 dark:text-slate-200">
                      <input
                        checked={productCategoryIds.includes(category.id)}
                        onChange={(event) =>
                          setProductCategoryIds((ids) =>
                            event.target.checked
                              ? [...ids, category.id]
                              : ids.filter((id) => id !== category.id),
                          )
                        }
                        type="checkbox"
                      />
                      <span className="min-w-0 flex-1">{category.name}</span>
                      {!category.isActive && <span className="text-[10px] font-medium text-amber-600">Inactive</span>}
                    </label>
                  ))}
                </div>
              )}
            </FormCard>
            <FormCard
              description="Variations hold their own price and stock; add the specific cuts or meat types you sell."
              title="Add a variation"
            >
              <form className="grid gap-4" onSubmit={createVariant}>
                <FormField label="Parent product">
                  <select
                    className={formControlClassName}
                    onChange={(event) => setVariantProductId(event.target.value)}
                    required
                    value={variantProductId}
                  >
                    <option value="">Select a product</option>
                    {catalog.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-1">
                  <FormField label="Variation name">
                    <input
                      className={formControlClassName}
                      maxLength={120}
                      onChange={(event) => setVariantName(event.target.value)}
                      placeholder="e.g. Ghenmi"
                      required
                      value={variantName}
                    />
                  </FormField>
                  <FormField label="Price per kilogram (MAD)">
                    <input
                      className={formControlClassName}
                      min="0"
                      onChange={(event) => setVariantPrice(event.target.value)}
                      placeholder="0.00"
                      required
                      step="0.01"
                      type="number"
                      value={variantPrice}
                    />
                  </FormField>
                </div>
                <button className={secondaryButtonClassName} disabled={saving || catalog.length === 0} type="submit">
                  {saving ? "Saving..." : "Add variation"}
                </button>
              </form>
            </FormCard>
          </div>
        </div>
      </main>
    );
  }

  const categoryRows = categories.map((category) => ({
    name: <strong className="text-slate-900 dark:text-white">{category.name}</strong>,
    slug: <span className="font-mono text-xs text-slate-500">{category.slug}</span>,
    status: <StatusBadge active={category.isActive} />,
    actions: (
      <div className="flex justify-end gap-2">
        <button className={secondaryButtonClassName} onClick={() => setEditing({ kind: "category", item: category })} type="button">Edit</button>
        <button className={secondaryButtonClassName} onClick={() => void toggleCategory(category)} type="button">
          {category.isActive ? "Deactivate" : "Activate"}
        </button>
      </div>
    ),
  }));

  const productRows = catalog.flatMap((product) => [
    {
      name: (
        <div>
          <strong className="text-slate-900 dark:text-white">{product.name}</strong>
          <p className="mt-1 max-w-md text-xs text-slate-500">{product.description || "No description"}</p>
        </div>
      ),
      detail: (
        <div className="text-xs text-slate-500">
          {product.categories.map((category) => category.name).join(", ") || "No categories"}
        </div>
      ),
      status: <StatusBadge active={product.isActive} />,
      actions: (
        <div className="flex justify-end gap-2">
          <button className={secondaryButtonClassName} onClick={() => setEditing({ kind: "product", item: product })} type="button">Edit</button>
          <button className={secondaryButtonClassName} onClick={() => void toggleProduct(product)} type="button">
            {product.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    },
    ...product.variants.map((variant) => ({
      name: <span><strong>{variant.name}</strong><span className="ml-2 text-xs text-slate-500">{variant.pricePerKg} MAD/kg</span></span>,
      detail: <span className="text-xs text-slate-500">{variant.inventory ? `${variant.inventory.onHandKg} kg on hand` : "No stock record"}</span>,
      status: <StatusBadge active={variant.isActive} />,
      actions: (
        <div className="flex justify-end gap-2">
          <button className={secondaryButtonClassName} onClick={() => setEditing({ kind: "variant", item: variant, product })} type="button">Edit</button>
          <button className={secondaryButtonClassName} onClick={() => void toggleVariant(variant)} type="button">
            {variant.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    })),
  ]);

  const categoryList = mode === "categories-list";
  const pageTitle = categoryList ? "Categories" : "Catalog";
  const pageAction = categoryList
    ? <Link className={primaryButtonClassName} to="/categories/add">+ Add category</Link>
    : <Link className={primaryButtonClassName} to="/products/add">+ Add product</Link>;

  return (
    <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">
      <PageHeader title={pageTitle} action={pageAction} />
      {error && <FormFeedback kind="error">{error}</FormFeedback>}
      {notice && <FormFeedback kind="success">{notice}</FormFeedback>}
      {loading ? (
        <p role="status" className="text-sm text-slate-500">Loading...</p>
      ) : (
        <Table
          columns={
            categoryList
              ? [
                  { key: "name", label: "Name" },
                  { key: "slug", label: "Slug" },
                  { key: "status", label: "Status" },
                  { key: "actions", label: "Actions", className: "text-right" },
                ]
              : [
                  { key: "name", label: "Product / Variation" },
                  { key: "detail", label: "Details" },
                  { key: "status", label: "Status" },
                  { key: "actions", label: "Actions", className: "text-right" },
                ]
          }
          rows={categoryList ? categoryRows : productRows}
          emptyText={categoryList ? "No categories yet." : "No products yet."}
        />
      )}
      {editing && (
        <EditDialog
          categories={categories}
          editing={editing}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(event) => void saveEdit(event)}
        />
      )}
    </main>
  );
}
