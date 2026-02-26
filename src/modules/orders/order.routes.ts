import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { paginationSchema } from "../../utils/pagination";
import { Role, OrderStatus } from "@prisma/client";
import { orderController } from "./order.controller";

const idParam = z.object({ id: z.string().uuid() });
const myOrdersQuery = paginationSchema;
const allOrdersQuery = paginationSchema.extend({
  status: z.nativeEnum(OrderStatus).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});
const updateStatusBody = z.object({
  status: z.nativeEnum(OrderStatus),
});

const router = Router();

// Customer routes (authenticate only) - specific routes before parameterized
router.post("/checkout", authenticate, orderController.checkout);
router.get(
  "/my",
  authenticate,
  validate({ query: myOrdersQuery }),
  orderController.getMyOrders
);
router.get(
  "/my/:id",
  authenticate,
  validate({ params: idParam }),
  orderController.getMyOrderById
);

// Admin routes (authenticate + authorize)
router.get(
  "/",
  authenticate,
  authorize(Role.ADMIN),
  validate({ query: allOrdersQuery }),
  orderController.getAllOrders
);
router.get(
  "/:id",
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParam }),
  orderController.getOrderById
);
router.patch(
  "/:id/status",
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParam, body: updateStatusBody }),
  orderController.updateStatus
);

export default router;
