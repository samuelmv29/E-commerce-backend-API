import { Router } from "express";
import { z } from "zod";
import { Role } from "@prisma/client";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { paginationSchema } from "../../utils/pagination";
import { productController } from "./product.controller";

const listQuerySchema = paginationSchema.extend({
  category: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  search: z.string().optional(),
  sort: z.enum(["price_asc", "price_desc", "newest"]).optional(),
});

const productBodySchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  price: z.coerce.number().positive(),
  category: z.string().min(1),
  images: z.array(z.string()).optional(),
});

const updateBodySchema = productBodySchema.partial();

const idParamSchema = z.object({
  id: z.string().uuid(),
});

const deleteQuerySchema = z.object({
  hard: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

const router = Router();

router.get("/", validate({ query: listQuerySchema }), productController.list);
router.get("/:id", validate({ params: idParamSchema }), productController.getById);
router.post(
  "/",
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: productBodySchema }),
  productController.create,
);
router.put(
  "/:id",
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema, body: updateBodySchema }),
  productController.update,
);
router.delete(
  "/:id",
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: idParamSchema, query: deleteQuerySchema }),
  productController.remove,
);

export default router;
