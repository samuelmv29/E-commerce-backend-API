import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { paymentController } from "./payment.controller";

const orderIdParam = z.object({ orderId: z.string().uuid() });

const router = Router();

router.post(
  "/:orderId/pay",
  authenticate,
  validate({ params: orderIdParam }),
  paymentController.pay,
);

export default router;
