import { Router } from "express";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AUTH_COOKIE_NAME, authCookieOptions, signAuthToken } from "../lib/auth.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Usuario y contraseña son obligatorios" });
    }
    const { username, password } = parsed.data;

    const user = await prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" }, active: true, deletedAt: null },
    });
    if (!user) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const valid = await argon2.verify(user.password, password);
    if (!valid) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const token = signAuthToken({ sub: user.id, username: user.username, isAdmin: user.isAdmin });
    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions());
    return res.json({ data: { id: String(user.id), username: user.username, isAdmin: user.isAdmin } });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { ...authCookieOptions(), maxAge: undefined });
  return res.status(204).send();
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!user || !user.active || user.deletedAt) {
      return res.status(401).json({ error: "No autenticado" });
    }
    return res.json({ data: { id: String(user.id), username: user.username, isAdmin: user.isAdmin } });
  } catch (error) {
    return next(error);
  }
});
