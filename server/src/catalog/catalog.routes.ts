import { Router } from "express";
import {
  getStoreCatalog,
  getStoreCategories,
} from "./catalog.service.ts";

export const catalogRouter = Router();

const categorySlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

catalogRouter.get("/categories", async (_request, response) => {
  const catalog = await getStoreCategories();
  response.status(200).json(catalog);
});

catalogRouter.get("/products", async (request, response) => {
  const categorySlug = request.query["category"];
  if (
    categorySlug !== undefined &&
    (typeof categorySlug !== "string" ||
      !categorySlugPattern.test(categorySlug) ||
      categorySlug.trim() !== categorySlug)
  ) {
    response.status(400).json({
      error: {
        code: "INVALID_QUERY",
        message:
          "The category query must be one lowercase slug with letters, digits, and single hyphens.",
      },
    });
    return;
  }

  const catalog = await getStoreCatalog(categorySlug);
  response.status(200).json(catalog);
});
