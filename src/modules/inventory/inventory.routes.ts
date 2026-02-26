import { Router } from "express";
import { z } from "zod";
import { Role } from "@prisma/client";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { inventoryController } from "./inventory.controller";

const productIdParam = z.object({
  productId: z.string().uuid(),
});

const adjustBody = z.object({
  adjustment: z.number().int(),
});

const router = Router();

router.get(
  "/:productId",
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: productIdParam }),
  inventoryController.getInventory,
);

router.patch(
  "/:productId",
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: productIdParam, body: adjustBody }),
  inventoryController.adjustStock,
);

export default router;
