import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { serializeProperty } from "../serializers/property.js";

// Sin este try/catch, un error async (p. ej. timeout de conexión a la DB) queda
// como promesa rechazada sin manejar y tira abajo todo el proceso de Node
// (Express 4 no reenvía errores de handlers async a next() automáticamente).

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  q: z.string().trim().optional(),
  type: z.string().trim().optional(),
  operation: z.enum(["sale", "rent"]).optional(),
  neighborhood: z.string().trim().optional(),
  minRooms: z.coerce.number().int().min(1).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
});

const paramsId = z.object({
  id: z.coerce.number().int().positive(),
});

export const propertiesRouter = Router();

propertiesRouter.get("/types", async (_req, res, next) => {
  try {
    const rows = await prisma.type.findMany({
      where: {
        active: true,
        deletedAt: null,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
      },
    });

    return res.json({
      data: rows.map((row) => ({
        id: String(row.id),
        name: row.name,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

propertiesRouter.get("/amenities", async (_req, res, next) => {
  try {
    const rows = await prisma.amenity.findMany({
      where: {
        active: true,
        deletedAt: null,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
      },
    });

    return res.json({
      data: rows.map((row) => ({
        id: String(row.id),
        name: row.name,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

propertiesRouter.get("/neighborhoods", async (_req, res, next) => {
  try {
    const rows = await prisma.neighborhood.findMany({
      where: {
        active: true,
        deletedAt: null,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        commune: true,
      },
    });

    return res.json({
      data: rows.map((row) => ({
        id: String(row.id),
        name: row.name,
        commune: row.commune,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

propertiesRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listQuery.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: "Parámetros inválidos", details: parsed.error.flatten() });
    }
    const { page, pageSize, q, type, operation, neighborhood, minRooms, minPrice, maxPrice } = parsed.data;
    const skip = (page - 1) * pageSize;
    const where: Prisma.PropertyWhereInput = {};

    where.active = true;
    where.deletedAt = null;

    if (operation) {
      where.operation = {
        name: {
          equals: operation === "sale" ? "Venta" : "Alquiler",
          mode: "insensitive",
        },
      };
    }
    if (type) {
      where.type = { name: { equals: type, mode: "insensitive" } };
    }
    if (neighborhood) {
      where.neighborhood = { name: { equals: neighborhood, mode: "insensitive" } };
    }
    if (minRooms) {
      where.rooms = { gte: minRooms };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceUsd = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }
    if (q) {
      where.OR = [
        { address: { contains: q, mode: "insensitive" } },
        { neighborhood: { name: { contains: q, mode: "insensitive" } } },
        { type: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    const [rows, total] = await Promise.all([
      prisma.property.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          operation: true,
          type: true,
          neighborhood: true,
          images: { where: { active: true, deletedAt: null }, orderBy: { order: "asc" } },
          amenities: true,
        },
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
  } catch (error) {
    return next(error);
  }
});

propertiesRouter.get("/:id", async (req, res, next) => {
  try {
    const parsed = paramsId.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({ error: "ID inválido" });
    }
    const p = await prisma.property.findUnique({
      where: { id: parsed.data.id },
      include: {
        operation: true,
        type: true,
        neighborhood: true,
        images: { where: { active: true, deletedAt: null }, orderBy: { order: "asc" } },
        amenities: true,
      },
    });
    if (!p || !p.active || p.deletedAt) {
      return res.status(404).json({ error: "Propiedad no encontrada" });
    }
    return res.json({ data: serializeProperty(p) });
  } catch (error) {
    return next(error);
  }
});
