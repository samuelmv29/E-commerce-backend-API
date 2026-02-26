import { Request, Response, NextFunction } from "express";
import { paymentService } from "./payment.service";
import { sendSuccess } from "../../utils/response";

export const paymentController = {
  async pay(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.processPayment(
        req.params.orderId as string,
        req.user!.userId,
      );
      sendSuccess(res, result);
    } catch (err) {
      next(err);
    }
  },
};
