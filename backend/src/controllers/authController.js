import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from "../utils/tokens.js";

const REFRESH_COOKIE = "refreshToken";
const isProd = process.env.NODE_ENV === "production";

function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: maxAgeMs,
    path: "/",
  };
}

function accessPayload(user) {
  return { sub: user._id.toString(), role: user.role };
}

export async function signup(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError("Email already registered", 409);
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });

    const accessToken = signAccessToken(accessPayload(user));
    const refreshToken = signRefreshToken({ sub: user._id.toString() });
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    const maxAge = parseRefreshMs();
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(maxAge));

    res.status(201).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    });
  } catch (e) {
    next(e);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new AppError("Invalid email or password", 401);
    }

    const accessToken = signAccessToken(accessPayload(user));
    const refreshToken = signRefreshToken({ sub: user._id.toString() });
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save();

    const maxAge = parseRefreshMs();
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(maxAge));

    res.json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    });
  } catch (e) {
    next(e);
  }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) {
      throw new AppError("Refresh token missing", 401);
    }
    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new AppError("Invalid refresh token", 401);
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
      throw new AppError("Invalid refresh token", 401);
    }

    const accessToken = signAccessToken(accessPayload(user));
    const newRefresh = signRefreshToken({ sub: user._id.toString() });
    user.refreshTokenHash = hashToken(newRefresh);
    await user.save();

    const maxAge = parseRefreshMs();
    res.cookie(REFRESH_COOKIE, newRefresh, cookieOptions(maxAge));

    res.json({
      success: true,
      accessToken,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    });
  } catch (e) {
    next(e);
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        await User.findByIdAndUpdate(payload.sub, { refreshTokenHash: null });
      } catch {
        /* ignore */
      }
    }
    res.clearCookie(REFRESH_COOKIE, { path: "/", sameSite: isProd ? "none" : "lax", secure: isProd });
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
}

export async function me(req, res) {
  res.json({
    success: true,
    user: {
      id: String(req.user._id),
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
}

function parseRefreshMs() {
  const raw = process.env.JWT_REFRESH_EXPIRES || "7d";
  const m = /^(\d+)([dhms])$/i.exec(raw.trim());
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const mult = u === "d" ? 86400000 : u === "h" ? 3600000 : u === "m" ? 60000 : 1000;
  return n * mult;
}
