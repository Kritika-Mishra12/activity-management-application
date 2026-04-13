import { verifyAccessToken } from "../utils/tokens.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      throw new AppError("Authentication required", 401);
    }
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select("name email role").lean();
    if (!user) {
      throw new AppError("User not found", 401);
    }
    req.user = { id: user._id.toString(), ...user, _id: user._id };
    next();
  } catch (e) {
    next(e);
  }
}
