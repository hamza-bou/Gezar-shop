import { Router } from "express";
import {
  getStoreCatalog,
  getStoreCategories,
} from "./catalog.service.ts";

export const catalogRouter = Router();

catalogRouter.get("/categories", async (_request, response) => {
  const catalog = await getStoreCategories();
  response.status(200).json(catalog);
});

catalogRouter.get("/products", async (_request, response) => {
  const catalog = await getStoreCatalog();
  response.status(200).json(catalog);
});
