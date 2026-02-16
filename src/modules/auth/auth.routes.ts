import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.js";
import { loginController, meController } from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/login", loginController);
authRouter.get("/me", requireAuth, meController);

export default authRouter;
