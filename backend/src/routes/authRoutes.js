import { Router } from "express";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimits.js";
import { loginRules, signupRules, validate } from "../validators/authValidators.js";

const r = Router();

r.post("/signup", authLimiter, signupRules, validate, auth.signup);
r.post("/login", authLimiter, loginRules, validate, auth.login);
r.post("/refresh", authLimiter, auth.refresh);
r.post("/logout", auth.logout);
r.get("/me", requireAuth, auth.me);

export default r;
