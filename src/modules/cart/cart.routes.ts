import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { cartController } from "./cart.controller";

const addItemBody = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
});

const updateItemBody = z.object({
  quantity: z.number().int().min(1).max(99),
});

const productIdParam = z.object({
  productId: z.string().uuid(),
});

const router = Router();

router.use(authenticate);

router.get("/", cartController.getCart);
router.post("/items", validate({ body: addItemBody }), cartController.addItem);
router.patch(
  "/items/:productId",
  validate({ params: productIdParam, body: updateItemBody }),
  cartController.updateItem,
);
router.delete("/items/:productId", validate({ params: productIdParam }), cartController.removeItem);

export default router;
