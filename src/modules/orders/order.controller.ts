import { Request, Response, NextFunction } from "express";
import { orderService } from "./order.service";
import { sendSuccess, sendPaginated } from "../../utils/response";

export const orderController = {
  checkout: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const order = await orderService.checkout(
        req.user!.userId,
        req.headers["idempotency-key"] as string | undefined,
      );
      sendSuccess(res, order, 201);
    } catch (err) {
      next(err);
    }
  },

  getMyOrders: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { orders, meta } = await orderService.getUserOrders(
        req.user!.userId,
        req.query as any,
      );
      sendPaginated(res, orders, meta);
    } catch (err) {
      next(err);
    }
  },

  getMyOrderById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const order = await orderService.getOrderById(
        req.params.id as string,
        req.user!.userId,
      );
      sendSuccess(res, order);
    } catch (err) {
      next(err);
    }
  },

  getAllOrders: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { orders, meta } = await orderService.getAllOrders(req.query as any);
      sendPaginated(res, orders, meta);
    } catch (err) {
      next(err);
    }
  },

  getOrderById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const order = await orderService.getOrderById(req.params.id as string);
      sendSuccess(res, order);
    } catch (err) {
      next(err);
    }
  },

  updateStatus: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const order = await orderService.updateOrderStatus(
        req.params.id as string,
        req.body.status,
      );
      sendSuccess(res, order);
    } catch (err) {
      next(err);
    }
  },
};
