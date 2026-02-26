import { Request, Response, NextFunction } from "express";
import { cartService } from "./cart.service";
import { sendSuccess } from "../../utils/response";

export const cartController = {
  getCart: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cart = await cartService.getOrCreateCart(req.user!.userId);
      sendSuccess(res, cart);
    } catch (err) {
      next(err);
    }
  },

  addItem: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { productId, quantity } = req.body;
      const cart = await cartService.addItem(req.user!.userId, productId, quantity);
      sendSuccess(res, cart);
    } catch (err) {
      next(err);
    }
  },

  updateItem: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const productId = req.params.productId as string;
      const { quantity } = req.body;
      const cart = await cartService.updateItemQuantity(req.user!.userId, productId, quantity);
      sendSuccess(res, cart);
    } catch (err) {
      next(err);
    }
  },

  removeItem: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const productId = req.params.productId as string;
      const cart = await cartService.removeItem(req.user!.userId, productId);
      sendSuccess(res, cart);
    } catch (err) {
      next(err);
    }
  },
};
