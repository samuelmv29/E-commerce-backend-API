import { Request, Response, NextFunction } from "express";
import { inventoryService } from "./inventory.service";
import { sendSuccess } from "../../utils/response";

export const inventoryController = {
  getInventory: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const inventory = await inventoryService.getInventory(req.params.productId as string);
      sendSuccess(res, inventory);
    } catch (err) {
      next(err);
    }
  },

  adjustStock: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const inventory = await inventoryService.adjustStock(
        req.params.productId as string,
        req.body.adjustment,
      );
      sendSuccess(res, inventory);
    } catch (err) {
      next(err);
    }
  },
};
