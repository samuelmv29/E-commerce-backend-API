import { Router } from "express";
import { z } from "zod";
import { validate } from "../../middleware/validate";
import { authController } from "./auth.controller";

const registerLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const refreshSchema = z.object({
  refreshToken: z.string(),
});

const router = Router();

router.post("/register", validate({ body: registerLoginSchema }), authController.register);
router.post("/login", validate({ body: registerLoginSchema }), authController.login);
router.post("/refresh", validate({ body: refreshSchema }), authController.refreshToken);

export default router;
