import { Router, type RequestHandler } from "express";
import { isValidEmail } from "../auth/auth.validation.ts";
import { requireAdmin } from "../auth/auth.middleware.ts";
import * as service from "./admin.service.ts";
import {
  isUuid,
  parseCategoryInput,
  parseCreateOrderInput,
  parseProductInput,
  parseStockAdjustInput,
  parseTransitionInput,
  parseVariantInput,
} from "./admin.validation.ts";

export const adminManagementRouter = Router();
adminManagementRouter.use(requireAdmin);

function sendValidationError(response: Parameters<RequestHandler>[1]): void {
  response.status(400).json({
    error: {
      code: "INVALID_REQUEST",
      message: "The request body contains invalid management data.",
    },
  });
}

adminManagementRouter.get("/categories", async (_request, response) => {
  response.json(await service.getCategories());
});

adminManagementRouter.get("/users", async (_request, response) => {
  response.json(await service.getUsers());
});

adminManagementRouter.post("/users", async (request, response) => {
  const body = request.body;
  if (
    typeof body !== "object" ||
    body === null ||
    typeof body.email !== "string" ||
    !isValidEmail(body.email.trim().toLowerCase()) ||
    typeof body.password !== "string" ||
    Buffer.byteLength(body.password, "utf8") < 12 ||
    Buffer.byteLength(body.password, "utf8") > 72
  ) {
    sendValidationError(response);
    return;
  }

  try {
    response.status(201).json(
      await service.createClient(body.email, body.password),
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      response.status(409).json({
        error: { code: "CONFLICT", message: "A user with this email already exists." },
      });
      return;
    }
    throw error;
  }
});

adminManagementRouter.patch("/users/:id", async (request, response) => {
  if (!isUuid(request.params["id"]) || typeof request.body?.isActive !== "boolean") {
    sendValidationError(response);
    return;
  }
  try {
    response.json(
      await service.updateUserStatus(request.params["id"]!, request.body.isActive),
    );
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      response.status(404).json({ error: { code: "NOT_FOUND", message: "User not found." } });
      return;
    }
    throw error;
  }
});

adminManagementRouter.post("/categories", async (request, response) => {
  const input = parseCategoryInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  try {
    response.status(201).json(await service.createCategory(input));
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      response.status(409).json({
        error: { code: "CONFLICT", message: "Category name or slug already exists." },
      });
      return;
    }
    throw error;
  }
});

adminManagementRouter.patch("/categories/:id", async (request, response) => {
  if (!isUuid(request.params["id"])) {
    sendValidationError(response);
    return;
  }
  const input = parseCategoryInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  try {
    response.json(await service.updateCategory(request.params["id"]!, input));
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      response.status(404).json({ error: { code: "NOT_FOUND", message: "Category not found." } });
      return;
    }
    throw error;
  }
});

adminManagementRouter.get("/catalog", async (_request, response) => {
  response.json(await service.getCatalog());
});

adminManagementRouter.post("/products", async (request, response) => {
  const input = parseProductInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  response.status(201).json(await service.createProduct(input));
});

adminManagementRouter.patch("/products/:id", async (request, response) => {
  if (!isUuid(request.params["id"])) {
    sendValidationError(response);
    return;
  }
  const input = parseProductInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  response.json(await service.updateProduct(request.params["id"]!, input));
});

adminManagementRouter.post("/products/:id/variants", async (request, response) => {
  if (!isUuid(request.params["id"])) {
    sendValidationError(response);
    return;
  }
  const input = parseVariantInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  response.status(201).json(await service.createVariant(request.params["id"]!, input));
});

adminManagementRouter.patch("/variants/:id", async (request, response) => {
  if (!isUuid(request.params["id"])) {
    sendValidationError(response);
    return;
  }
  const input = parseVariantInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  response.json(await service.updateVariant(request.params["id"]!, input));
});

adminManagementRouter.get("/stock", async (_request, response) => {
  response.json(await service.getStock());
});

adminManagementRouter.get("/stock/movements", async (request, response) => {
  const variantId = request.query["variantId"];
  if (variantId !== undefined && (typeof variantId !== "string" || !isUuid(variantId))) {
    sendValidationError(response);
    return;
  }
  response.json(await service.getStockMovements(
    typeof variantId === "string" ? variantId : undefined,
  ));
});

adminManagementRouter.post("/stock/:variantId/adjust", async (request, response) => {
  if (!isUuid(request.params["variantId"]) || !request.authContext) {
    sendValidationError(response);
    return;
  }
  const input = parseStockAdjustInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  const result = await service.adjustStock(
    request.params["variantId"]!,
    request.authContext.user.id,
    input,
  );
  if (result.kind === "not-found") {
    response.status(404).json({ error: { code: "NOT_FOUND", message: "Stock record not found." } });
  } else if (result.kind === "invalid-stock") {
    response.status(409).json({
      error: { code: "INVALID_STOCK", message: "Stock adjustment violates stock invariants." },
    });
  } else {
    response.json(result);
  }
});

adminManagementRouter.get("/orders", async (_request, response) => {
  response.json(await service.getOrders());
});

adminManagementRouter.get("/orders/:id", async (request, response) => {
  if (!isUuid(request.params["id"])) {
    sendValidationError(response);
    return;
  }
  const order = await service.getOrder(request.params["id"]!);
  if (!order) {
    response.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found." } });
    return;
  }
  response.json({ order });
});

adminManagementRouter.post("/orders", async (request, response) => {
  if (!request.authContext) {
    sendValidationError(response);
    return;
  }
  const input = parseCreateOrderInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  const result = await service.createOrder(input, request.authContext.user.id);
  if (result.kind === "invalid-order") {
    response.status(409).json({
      error: { code: "INVALID_ORDER", message: "One or more order items are inactive or insufficient." },
    });
    return;
  }
  response.status(201).json({ order: result.order });
});

adminManagementRouter.patch("/orders/:id/status", async (request, response) => {
  if (!isUuid(request.params["id"]) || !request.authContext) {
    sendValidationError(response);
    return;
  }
  const input = parseTransitionInput(request.body);
  if (!input) {
    sendValidationError(response);
    return;
  }
  const result = await service.transitionOrder(
    request.params["id"]!,
    input,
    request.authContext.user.id,
  );
  if (result.kind === "not-found") {
    response.status(404).json({ error: { code: "NOT_FOUND", message: "Order not found." } });
  } else if (result.kind === "invalid-transition") {
    response.status(409).json({
      error: { code: "INVALID_TRANSITION", message: "This order status transition is not allowed." },
    });
  } else if (result.kind === "insufficient-stock") {
    response.status(409).json({
      error: { code: "INSUFFICIENT_STOCK", message: "Cannot deliver because stock is insufficient." },
    });
  } else {
    response.json({ order: result.order });
  }
});
