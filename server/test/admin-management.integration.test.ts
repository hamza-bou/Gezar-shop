import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import bcrypt from "bcrypt";
import { after, test } from "node:test";
import { Prisma } from "../src/generated/prisma/client.ts";
import { prisma } from "../src/db/prisma.ts";

process.env["AUTH_ALLOWED_ORIGINS"] = "http://localhost:5174";

const { createApp } = await import("../src/app.ts");

const suffix = randomUUID();
const createdUserIds: string[] = [];
const createdProductIds: string[] = [];
const createdCategoryIds: string[] = [];
const createdVariantIds: string[] = [];
const createdOrderIds: string[] = [];
let server: Server | undefined;

after(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => (error ? reject(error) : resolve()));
    });
  }

  if (createdOrderIds.length > 0) {
    await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
  }
  if (createdVariantIds.length > 0) {
    await prisma.stockMovement.deleteMany({
      where: { variantId: { in: createdVariantIds } },
    });
    await prisma.inventoryStock.deleteMany({
      where: { productVariantId: { in: createdVariantIds } },
    });
    await prisma.productVariant.deleteMany({
      where: { id: { in: createdVariantIds } },
    });
  }
  if (createdProductIds.length > 0) {
    await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
  }
  if (createdCategoryIds.length > 0) {
    await prisma.category.deleteMany({ where: { id: { in: createdCategoryIds } } });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }

  await prisma.$disconnect();
});

test("admin catalog, stock, audit, and order management enforce invariants", async () => {
  const adminEmail = `t07-admin-${suffix}@gezar.test`;
  const password = "valid-admin-password";
  let admin = await prisma.user.findFirst({
    where: { role: "admin" },
    select: { id: true, email: true },
  });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(password, 10),
        role: "admin",
      },
      select: { id: true, email: true },
    });
    createdUserIds.push(admin.id);
  }
  let loginAdminId = admin.id;

  const customer = await prisma.user.create({
    data: {
      email: `t07-customer-${suffix}@gezar.test`,
      passwordHash: await bcrypt.hash("valid-customer-password", 10),
      role: "customer",
    },
  });
  createdUserIds.push(customer.id);

  server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server?.once("error", reject);
    server?.once("listening", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const customerLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      Origin: "http://localhost:5174",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: customer.email,
      password: "valid-customer-password",
      context: "admin",
    }),
  });
  assert.equal(customerLogin.status, 403);

  assert.equal(customerLogin.headers.get("set-cookie"), null);

  const unauthenticatedManagement = await fetch(
    `${baseUrl}/api/admin/manage/catalog`,
  );
  assert.equal(unauthenticatedManagement.status, 401);

  const customerStoreLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      Origin: "http://localhost:5174",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: customer.email,
      password: "valid-customer-password",
      context: "store",
    }),
  });
  assert.equal(customerStoreLogin.status, 200);
  const customerSetCookie = customerStoreLogin.headers.get("set-cookie");
  assert.ok(customerSetCookie);
  const customerCookieMatch = customerSetCookie.match(/gezar\.sid=([^;]+)/);
  assert.ok(customerCookieMatch);
  const customerToken = customerCookieMatch[1];
  assert.ok(customerToken);

  const customerDenied = await fetch(`${baseUrl}/api/admin/manage/catalog`, {
    headers: {
      Cookie: `gezar.sid=${customerToken}`,
    },
  });
  assert.equal(customerDenied.status, 403);

  let loginEmail = admin.email;
  let loginPassword = password;
  if (admin.email !== adminEmail) {
    const tempAdmin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(password, 10),
        role: "admin",
      },
    });
    createdUserIds.push(tempAdmin.id);
    loginAdminId = tempAdmin.id;
    loginEmail = tempAdmin.email;
  }

  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      Origin: "http://localhost:5174",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: loginEmail,
      password: loginPassword,
      context: "admin",
    }),
  });
  assert.equal(adminLogin.status, 200);
  const setCookie = adminLogin.headers.get("set-cookie");
  assert.ok(setCookie);
  const cookieMatch = setCookie.match(/gezar\.sid=([^;]+)/);
  assert.ok(cookieMatch);
  const cookie = `gezar.sid=${cookieMatch[1]}`;
  const adminHeaders = {
    Origin: "http://localhost:5174",
    Cookie: cookie,
    "Content-Type": "application/json",
  };

  const usersResponse = await fetch(`${baseUrl}/api/admin/manage/users`, {
    headers: adminHeaders,
  });
  assert.equal(usersResponse.status, 200);
  const usersPayload = (await usersResponse.json()) as {
    users: Array<{ id: string; role: string }>;
  };
  assert.equal(
    usersPayload.users.some((user) => user.id === customer.id),
    true,
  );

  const createClientResponse = await fetch(
    `${baseUrl}/api/admin/manage/users`,
    {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        email: `t07-client-${suffix}@gezar.test`,
        password: "valid-client-password",
      }),
    },
  );
  assert.equal(createClientResponse.status, 201);
  const createClientPayload = (await createClientResponse.json()) as {
    user: { id: string; role: string };
  };
  assert.equal(createClientPayload.user.role, "customer");
  createdUserIds.push(createClientPayload.user.id);

  const deactivateCustomer = await fetch(
    `${baseUrl}/api/admin/manage/users/${customer.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ isActive: false }),
    },
  );
  assert.equal(deactivateCustomer.status, 200);

  const categorySlug = `t07-category-${suffix}`;
  const categoryResponse = await fetch(`${baseUrl}/api/admin/manage/categories`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({ name: `T07 category ${suffix}`, slug: categorySlug }),
  });
  assert.equal(categoryResponse.status, 201);
  const categoryPayload: unknown = await categoryResponse.json();
  assert.ok(typeof categoryPayload === "object" && categoryPayload !== null);
  const categoryId = (
    categoryPayload as { category: { id: string } }
  ).category.id;
  createdCategoryIds.push(categoryId);

  const updateCategoryResponse = await fetch(
    `${baseUrl}/api/admin/manage/categories/${categoryId}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 renamed category ${suffix}`,
        slug: categorySlug,
        isActive: true,
      }),
    },
  );
  assert.equal(updateCategoryResponse.status, 200);

  const originalProductName = `T07 Kefta ${suffix}`;
  const editedProductName = `T07 Kefta edited ${suffix}`;
  const productResponse = await fetch(`${baseUrl}/api/admin/manage/products`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      name: originalProductName,
      description: "T07 integration product",
      categoryIds: [categoryId],
    }),
  });
  assert.equal(productResponse.status, 201);
  const productPayload = (await productResponse.json()) as {
    product: { id: string };
  };
  createdProductIds.push(productPayload.product.id);

  const updateProductResponse = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: editedProductName,
        description: "Updated T07 integration product",
        isActive: true,
        categoryIds: [categoryId],
      }),
    },
  );
  assert.equal(updateProductResponse.status, 200);

  const variantResponse = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}/variants`,
    {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ name: "Ghenmi", pricePerKg: "125.50" }),
    },
  );
  assert.equal(variantResponse.status, 201);
  const variantPayload = (await variantResponse.json()) as {
    variant: { id: string };
  };
  createdVariantIds.push(variantPayload.variant.id);
  const editedVariantName = "Ghenmi edited";
  const updateVariantResponse = await fetch(
    `${baseUrl}/api/admin/manage/variants/${variantPayload.variant.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: editedVariantName,
        pricePerKg: "125.50",
        isActive: true,
      }),
    },
  );
  assert.equal(updateVariantResponse.status, 200);

  const stockAdjust = await fetch(
    `${baseUrl}/api/admin/manage/stock/${variantPayload.variant.id}/adjust`,
    {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        onHandDeltaKg: "10.000",
        reservedDeltaKg: "0.000",
        reason: "Initial T07 integration stock",
      }),
    },
  );
  assert.equal(stockAdjust.status, 200);

  const invalidStockAdjust = await fetch(
    `${baseUrl}/api/admin/manage/stock/${variantPayload.variant.id}/adjust`,
    {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        onHandDeltaKg: "-11.000",
        reservedDeltaKg: "0.000",
        reason: "Invalid negative stock",
      }),
    },
  );
  assert.equal(invalidStockAdjust.status, 409);

  const fractionalOrderResponse = await fetch(`${baseUrl}/api/admin/manage/orders`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      items: [{ productVariantId: variantPayload.variant.id, quantityKg: 1.5 }],
    }),
  });
  assert.equal(fractionalOrderResponse.status, 400);
  const zeroQuantityOrderResponse = await fetch(`${baseUrl}/api/admin/manage/orders`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      items: [{ productVariantId: variantPayload.variant.id, quantityKg: 0 }],
    }),
  });
  assert.equal(zeroQuantityOrderResponse.status, 400);
  const oversellOrderResponse = await fetch(`${baseUrl}/api/admin/manage/orders`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      items: [{ productVariantId: variantPayload.variant.id, quantityKg: 11 }],
    }),
  });
  assert.equal(oversellOrderResponse.status, 409);

  const orderResponse = await fetch(`${baseUrl}/api/admin/manage/orders`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      items: [{ productVariantId: variantPayload.variant.id, quantityKg: 2 }],
    }),
  });
  assert.equal(orderResponse.status, 201);
  const orderPayload = (await orderResponse.json()) as {
    order: { id: string; status: string; totalAmount: Prisma.Decimal };
  };
  createdOrderIds.push(orderPayload.order.id);

  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderPayload.order.id },
    include: { items: true },
  });
  assert.equal(order.status, "NEW");
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0]?.quantityKg, 2);
  assert.equal(order.items[0]?.productNameSnapshot, editedProductName);
  assert.equal(order.items[0]?.variantNameSnapshot, editedVariantName);
  assert.equal(order.items[0]?.unitPricePerKg.toFixed(2), "125.50");
  assert.equal(order.items[0]?.lineTotal.toFixed(2), "251.00");

  const renameProductResponse = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 Kefta renamed ${suffix}`,
        description: "Renamed after the order was placed",
        isActive: true,
        categoryIds: [categoryId],
      }),
    },
  );
  assert.equal(renameProductResponse.status, 200);
  const repriceVariantResponse = await fetch(
    `${baseUrl}/api/admin/manage/variants/${variantPayload.variant.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: "Ghenmi renamed",
        pricePerKg: "999.99",
        isActive: true,
      }),
    },
  );
  assert.equal(repriceVariantResponse.status, 200);

  const orderDetailResponse = await fetch(
    `${baseUrl}/api/admin/manage/orders/${order.id}`,
    { headers: adminHeaders },
  );
  assert.equal(orderDetailResponse.status, 200);
  const orderDetailPayload = (await orderDetailResponse.json()) as {
    order: {
      items: Array<{
        productNameSnapshot: string;
        variantNameSnapshot: string;
        unitPricePerKg: string;
        lineTotal: string;
      }>;
    };
  };
  assert.deepEqual(orderDetailPayload.order.items[0], {
    id: order.items[0]?.id,
    productVariantId: variantPayload.variant.id,
    productNameSnapshot: editedProductName,
    variantNameSnapshot: editedVariantName,
    quantityKg: 2,
    unitPricePerKg: "125.50",
    lineTotal: "251.00",
  });

  const stockAfterCreate = await prisma.inventoryStock.findUniqueOrThrow({
    where: { productVariantId: variantPayload.variant.id },
  });
  assert.equal(stockAfterCreate.reservedKg.toFixed(3), "2.000");

  for (const status of ["PREPARED", "OUT_FOR_DELIVERY", "DELIVERED"]) {
    const transition = await fetch(
      `${baseUrl}/api/admin/manage/orders/${order.id}/status`,
      {
        method: "PATCH",
        headers: adminHeaders,
        body: JSON.stringify({ status }),
      },
    );
    assert.equal(transition.status, 200);
  }

  const finalStock = await prisma.inventoryStock.findUniqueOrThrow({
    where: { productVariantId: variantPayload.variant.id },
  });
  assert.equal(finalStock.onHandKg.toFixed(3), "8.000");
  assert.equal(finalStock.reservedKg.toFixed(3), "0.000");

  const cancelledOrderResponse = await fetch(`${baseUrl}/api/admin/manage/orders`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      items: [{ productVariantId: variantPayload.variant.id, quantityKg: 1 }],
    }),
  });
  assert.equal(cancelledOrderResponse.status, 201);
  const cancelledOrderPayload = (await cancelledOrderResponse.json()) as {
    order: { id: string };
  };
  createdOrderIds.push(cancelledOrderPayload.order.id);
  const prepareCancelledOrder = await fetch(
    `${baseUrl}/api/admin/manage/orders/${cancelledOrderPayload.order.id}/status`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ status: "PREPARED" }),
    },
  );
  assert.equal(prepareCancelledOrder.status, 200);
  const cancelPreparedOrder = await fetch(
    `${baseUrl}/api/admin/manage/orders/${cancelledOrderPayload.order.id}/status`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ status: "CANCELLED" }),
    },
  );
  assert.equal(cancelPreparedOrder.status, 200);
  const stockAfterCancellation = await prisma.inventoryStock.findUniqueOrThrow({
    where: { productVariantId: variantPayload.variant.id },
  });
  assert.equal(stockAfterCancellation.onHandKg.toFixed(3), "8.000");
  assert.equal(stockAfterCancellation.reservedKg.toFixed(3), "0.000");

  const terminalTransition = await fetch(
    `${baseUrl}/api/admin/manage/orders/${order.id}/status`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({ status: "CANCELLED" }),
    },
  );
  assert.equal(terminalTransition.status, 409);

  const movements = await prisma.stockMovement.findMany({
    where: { variantId: variantPayload.variant.id },
    select: { actorId: true },
  });
  assert.ok(movements.length >= 3);
  assert.ok(movements.every((movement) => movement.actorId === loginAdminId));

  const publicCatalog = await fetch(
    `${baseUrl}/api/catalog/products?category=${categorySlug}`,
  );
  assert.equal(publicCatalog.status, 200);
  const catalogPayload = (await publicCatalog.json()) as {
    products: Array<{ id: string }>;
  };
  assert.equal(
    catalogPayload.products.some((product) => product.id === productPayload.product.id),
    true,
  );

  const removeCategoryAssignment = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 Kefta renamed ${suffix}`,
        description: "Renamed after the order was placed",
        isActive: true,
        categoryIds: [],
      }),
    },
  );
  assert.equal(removeCategoryAssignment.status, 200);
  const noCategoryProducts = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${categorySlug}`,
  );
  assert.equal(noCategoryProducts.status, 200);
  assert.deepEqual((await noCategoryProducts.json() as { products: unknown[] }).products, []);

  const restoreCategoryAssignment = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 Kefta renamed ${suffix}`,
        description: "Renamed after the order was placed",
        isActive: true,
        categoryIds: [categoryId],
      }),
    },
  );
  assert.equal(restoreCategoryAssignment.status, 200);

  const deactivateVariantResponse = await fetch(
    `${baseUrl}/api/admin/manage/variants/${variantPayload.variant.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: "Ghenmi renamed",
        pricePerKg: "999.99",
        isActive: false,
      }),
    },
  );
  assert.equal(deactivateVariantResponse.status, 200);
  const inactiveVariantCatalogResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${categorySlug}`,
  );
  assert.equal(inactiveVariantCatalogResponse.status, 200);
  assert.deepEqual(
    ((await inactiveVariantCatalogResponse.json()) as { products: unknown[] }).products,
    [],
  );

  const reactivateVariantResponse = await fetch(
    `${baseUrl}/api/admin/manage/variants/${variantPayload.variant.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: "Ghenmi renamed",
        pricePerKg: "999.99",
        isActive: true,
      }),
    },
  );
  assert.equal(reactivateVariantResponse.status, 200);

  const deactivateProductResponse = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 Kefta renamed ${suffix}`,
        description: "Renamed after the order was placed",
        isActive: false,
        categoryIds: [categoryId],
      }),
    },
  );
  assert.equal(deactivateProductResponse.status, 200);
  const inactiveProductCatalogResponse = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${categorySlug}`,
  );
  assert.equal(inactiveProductCatalogResponse.status, 200);
  assert.deepEqual(
    ((await inactiveProductCatalogResponse.json()) as { products: unknown[] }).products,
    [],
  );

  const reactivateProductResponse = await fetch(
    `${baseUrl}/api/admin/manage/products/${productPayload.product.id}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 Kefta renamed ${suffix}`,
        description: "Renamed after the order was placed",
        isActive: true,
        categoryIds: [categoryId],
      }),
    },
  );
  assert.equal(reactivateProductResponse.status, 200);

  const deactivateCategoryResponse = await fetch(
    `${baseUrl}/api/admin/manage/categories/${categoryId}`,
    {
      method: "PATCH",
      headers: adminHeaders,
      body: JSON.stringify({
        name: `T07 renamed category ${suffix}`,
        slug: categorySlug,
        isActive: false,
      }),
    },
  );
  assert.equal(deactivateCategoryResponse.status, 200);
  const publicCategories = await fetch(`${baseUrl}/api/catalog/categories`);
  assert.equal(publicCategories.status, 200);
  assert.equal(
    ((await publicCategories.json()) as { categories: Array<{ id: string }> }).categories
      .some((category) => category.id === categoryId),
    false,
  );
  const inactiveCategoryProducts = await fetch(
    `http://127.0.0.1:${address.port}/api/catalog/products?category=${categorySlug}`,
  );
  assert.equal(inactiveCategoryProducts.status, 200);
  assert.deepEqual(
    ((await inactiveCategoryProducts.json()) as { products: unknown[] }).products,
    [],
  );
});
