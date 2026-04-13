import jwt from "jsonwebtoken";
import crypto from "crypto";

export function signAccessToken(payload) {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_ACCESS_SECRET must be at least 32 characters");
  }
  const expiresIn = process.env.JWT_ACCESS_EXPIRES || "15m";
  return jwt.sign(payload, secret, { expiresIn });
}

export function signRefreshToken(payload) {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_REFRESH_SECRET must be at least 32 characters");
  }
  const expiresIn = process.env.JWT_REFRESH_EXPIRES || "7d";
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
