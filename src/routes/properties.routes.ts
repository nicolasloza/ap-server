import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { serializeProperty } from "../serializers/property.js";

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  q: z.string().trim().optional(),
  type: z.string().trim().optional(),
  operation: z.enum(["sale", "rent"]).optional(),
});

const paramsId = z.object({
  id: z.string().min(1),
});

export const propertiesRouter = Router();

propertiesRouter.get("/", async (req, res) => {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Parámetros inválidos", details: parsed.error.flatten() });
  }
  const { page, pageSize, q, type, operation } = parsed.data;
  const skip = (page - 1) * pageSize;
  const where: Prisma.PropertyWhereInput = {};

  if (operation) {
    where.operation = operation;
  }
  if (type) {
    where.type = { equals: type, mode: "insensitive" };
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { neighborhood: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.property.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: { images: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.property.count({ where }),
  ]);

  return res.json({
    data: rows.map(serializeProperty),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize) || 1,
  });
});

propertiesRouter.get("/:id", async (req, res) => {
  const parsed = paramsId.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({ error: "ID inválido" });
  }
  const p = await prisma.property.findUnique({
    where: { id: parsed.data.id },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!p) {
    return res.status(404).json({ error: "Propiedad no encontrada" });
  }
  return res.json({ data: serializeProperty(p) });
});
