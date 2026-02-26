import { Request, Response, NextFunction } from "express";
import { productService } from "./product.service";
import { sendSuccess, sendPaginated } from "../../utils/response";

export const productController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { products, meta } = await productService.listProducts(req.query as any);
      sendPaginated(res, products, meta);
    } catch (err) {
      next(err);
    }
  },

  getById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.getProduct(req.params.id as string);
      sendSuccess(res, product);
    } catch (err) {
      next(err);
    }
  },

  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.createProduct(req.body);
      sendSuccess(res, product, 201);
    } catch (err) {
      next(err);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.updateProduct(req.params.id as string, req.body);
      sendSuccess(res, product);
    } catch (err) {
      next(err);
    }
  },

  remove: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const hard = req.query.hard === "true";
      const result = await productService.deleteProduct(req.params.id as string, hard);
      sendSuccess(res, result ?? { deleted: true }, 200);
    } catch (err) {
      next(err);
    }
  },
};
