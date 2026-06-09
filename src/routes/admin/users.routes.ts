import { Router } from "express";
import { z } from "zod";
import argon2 from "argon2";
import { prisma } from "../../lib/prisma.js";

const listQuerySchema = z.object({
  includeInactive: z.coerce.boolean().optional().default(false),
});

const userCreateSchema = z.object({
  username: z.string().trim().min(3).max(50),
  password: z.string().min(4).max(100),
  isAdmin: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

const userUpdateSchema = z.object({
  username: z.string().trim().min(3).max(50).optional(),
  password: z.string().min(4).max(100).optional(),
  isAdmin: z.boolean().optional(),
  active: z.boolean().optional(),
});

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

function actorIdFromRequest(req: { header(name: string): string | undefined }) {
  const value = Number(req.header("x-user-id"));
  if (!Number.isInteger(value) || value <= 0) {
    return 1;
  }
  return value;
}

function serializeUser(user: {
  id: number;
  username: string;
  isAdmin: boolean;
  active: boolean;
  createdAt: Date;
}) {
  return {
    id: String(user.id),
    username: user.username,
    isAdmin: user.isAdmin,
    active: user.active,
    createdAt: user.createdAt.toISOString(),
  };
}

export const adminUsersRouter = Router();

adminUsersRouter.get("/", async (req, res, next) => {
  try {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Parámetros inválidos", details: parsed.error.flatten() });
  }

  const rows = await prisma.user.findMany({
    where: parsed.data.includeInactive
      ? { deletedAt: null }
      : { active: true, deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      username: true,
      isAdmin: true,
      active: true,
      createdAt: true,
    },
  });

  return res.json({ data: rows.map(serializeUser) });
  } catch (error) {
    return next(error);
  }
});

adminUsersRouter.post("/", async (req, res, next) => {
  try {
  const parsed = userCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos inválidos", details: parsed.error.flatten() });
  }

  const actorId = actorIdFromRequest(req);
  const data = parsed.data;

  const exists = await prisma.user.findFirst({
    where: {
      username: {
        equals: data.username,
        mode: "insensitive",
      },
      deletedAt: null,
    },
    select: { id: true },
  });
  if (exists) {
    return res.status(409).json({ error: "El nombre de usuario ya existe." });
  }

  const passwordHash = await argon2.hash(data.password);
  const created = await prisma.user.create({
    data: {
      username: data.username,
      password: passwordHash,
      isAdmin: data.isAdmin,
      active: data.active,
      createdBy: actorId,
    },
    select: {
      id: true,
      username: true,
      isAdmin: true,
      active: true,
      createdAt: true,
    },
  });

  return res.status(201).json({ data: serializeUser(created) });
  } catch (error) {
    return next(error);
  }
});

adminUsersRouter.put("/:id", async (req, res, next) => {
  try {
  const parsedParams = idParamsSchema.safeParse(req.params);
  if (!parsedParams.success) {
    return res.status(400).json({ error: "ID inválido" });
  }

  const parsedBody = userUpdateSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ error: "Datos inválidos", details: parsedBody.error.flatten() });
  }

  if (Object.keys(parsedBody.data).length === 0) {
    return res.status(400).json({ error: "No se enviaron cambios." });
  }

  const actorId = actorIdFromRequest(req);
  const id = parsedParams.data.id;
  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, deletedAt: true },
  });
  if (!existing || existing.deletedAt) {
    return res.status(404).json({ error: "Usuario no encontrado" });
  }

  const data = parsedBody.data;
  if (data.username) {
    const exists = await prisma.user.findFirst({
      where: {
        id: { not: id },
        username: { equals: data.username, mode: "insensitive" },
        deletedAt: null,
      },
      select: { id: true },
    });
    if (exists) {
      return res.status(409).json({ error: "El nombre de usuario ya existe." });
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      username: data.username,
      isAdmin: data.isAdmin,
      active: data.active,
      ...(data.password ? { password: await argon2.hash(data.password) } : {}),
      updatedAt: new Date(),
      updatedBy: actorId,
    },
    select: {
      id: true,
      username: true,
      isAdmin: true,
      active: true,
      createdAt: true,
    },
  });

  return res.json({ data: serializeUser(updated) });
  } catch (error) {
    return next(error);
  }
});

adminUsersRouter.delete("/:id", async (req, res, next) => {
  try {
  const parsedParams = idParamsSchema.safeParse(req.params);
  if (!parsedParams.success) {
    return res.status(400).json({ error: "ID inválido" });
  }

  const id = parsedParams.data.id;
  const actorId = actorIdFromRequest(req);
  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true, deletedAt: true } });
  if (!existing || existing.deletedAt) {
    return res.status(404).json({ error: "Usuario no encontrado" });
  }

  if (id === 1) {
    return res.status(400).json({ error: "No se puede eliminar el admin inicial." });
  }

  await prisma.user.update({
    where: { id },
    data: {
      active: false,
      deletedAt: new Date(),
      deletedBy: actorId,
      updatedAt: new Date(),
      updatedBy: actorId,
    },
  });

  return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
