import { AppError } from "../utils/AppError.js";

export function requireRole(...allowed) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    if (!allowed.includes(req.user.role)) {
      return next(new AppError("Forbidden", 403));
    }
    next();
  };
}
