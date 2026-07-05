import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { MAX_IMAGES_PER_PROPERTY } from "../../config/uploads.js";
import { serializeProperty } from "../../serializers/property.js";
import { deleteCloudinaryImages } from "../../lib/cloudinary.js";

const operationSchema = z.enum(["sale", "rent"]);
const currencySchema = z.enum(["ARS", "USD"]);
const statusSchema = z.enum(["available", "reserved", "sold", "rented"]);

const imageSchema = z.object({
  url: z.string().trim().url("La URL de imagen es inválida"),
  publicId: z.string().trim().optional().default(""),
  sortOrder: z.number().int().min(0),
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
  format: z.string().trim().optional().nullable(),
  bytes: z.number().int().nonnegative().optional().nullable(),
});

const propertyBodySchema = z.object({
  operation: operationSchema,
  type: z.string().trim().min(1),
  title: z.string().trim().min(1).max(100),
  address: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(600),
  price: z.string().trim().min(1),
  currency: currencySchema,
  neighborhood: z.string().trim().min(1),
  city: z.string().trim().min(1).default("Buenos Aires"),
  rooms: z.number().int().min(0),
  bedrooms: z.number().int().min(0).default(0),
  bathrooms: z.number().int().min(0).default(0),
  coveredM2: z.string().trim().min(1),
  totalM2: z.string().trim().min(1).optional().nullable(),
  published: z.boolean().default(true),
  active: z.boolean().default(true),
  status: statusSchema.default("available"),
  amenities: z.array(z.string().trim().min(1)).default([]),
  images: z.array(imageSchema).min(1).max(MAX_IMAGES_PER_PROPERTY),
});

function statusFlagsForOperation(operation: "sale" | "rent", status: z.infer<typeof statusSchema>) {
  if (operation === "rent" && (status === "reserved" || status === "sold")) {
    throw new Error("Una propiedad en alquiler no puede marcarse como reservada o vendida.");
  }
  if (operation === "sale" && status === "rented") {
    throw new Error("Una propiedad en venta no puede marcarse como alquilada.");
  }
  return {
    isReserved: status === "reserved",
    isSold: status === "sold",
    isRented: status === "rented",
  };
}

const paramsIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  q: z.string().trim().optional(),
  operation: operationSchema.optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
});

export const adminPropertiesRouter = Router();

function actorIdFromRequest(req: { header(name: string): string | undefined }) {
  const value = Number(req.header("x-user-id"));
  if (!Number.isInteger(value) || value <= 0) {
    return 1;
  }
  return value;
}

async function resolveOperationId(operation: "sale" | "rent") {
  const expectedName = operation === "sale" ? "Venta" : "Alquiler";
  const existing = await prisma.operation.findFirst({
    where: { name: { equals: expectedName, mode: "insensitive" }, deletedAt: null },
    select: { id: true },
  });

  if (existing) {
    return existing.id;
  }

  const created = await prisma.operation.create({
    data: { name: expectedName, active: true, createdBy: 1 },
    select: { id: true },
  });
  return created.id;
}

async function resolveTypeId(typeName: string) {
  const existing = await prisma.type.findFirst({
    where: { name: { equals: typeName, mode: "insensitive" }, deletedAt: null },
    select: { id: true },
  });
  if (existing) {
    return existing.id;
  }
  const created = await prisma.type.create({
    data: { name: typeName.slice(0, 15), active: true, createdBy: 1 },
    select: { id: true },
  });
  return created.id;
}

async function resolveNeighborhoodId(name: string) {
  const existing = await prisma.neighborhood.findFirst({
    where: { name: { equals: name, mode: "insensitive" }, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new Error("Barrio no encontrado. Verifica que exista en el catálogo de neighborhoods.");
  }
  return existing.id;
}

async function resolveAmenityIds(names: string[]) {
  if (names.length === 0) return [];
  const rows = await prisma.amenity.findMany({
    where: { name: { in: names, mode: "insensitive" }, active: true, deletedAt: null },
    select: { id: true },
  });
  return rows.map((row) => ({ id: row.id }));
}

adminPropertiesRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: "Parámetros inválidos", details: parsed.error.flatten() });
    }
    const { page, pageSize, q, operation, minPrice, maxPrice } = parsed.data;
    const skip = (page - 1) * pageSize;
    const where: Prisma.PropertyWhereInput = {};

    if (operation) {
      where.operation = {
        name: { equals: operation === "sale" ? "Venta" : "Alquiler", mode: "insensitive" },
      };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceUsd = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { address: { contains: q, mode: "insensitive" } },
        { neighborhood: { name: { contains: q, mode: "insensitive" } } },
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

adminPropertiesRouter.get("/:id", async (req, res, next) => {
  try {
    const parsed = paramsIdSchema.safeParse(req.params);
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
    if (!p) {
      return res.status(404).json({ error: "Propiedad no encontrada" });
    }
    return res.json({ data: serializeProperty(p) });
  } catch (error) {
    return next(error);
  }
});

adminPropertiesRouter.post("/", async (req, res) => {
  const parsed = propertyBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos inválidos", details: parsed.error.flatten() });
  }

  const actorId = actorIdFromRequest(req);
  const data = parsed.data;

  try {
    const [idOperation, idType, idNeighborhood, amenityRefs] = await Promise.all([
      resolveOperationId(data.operation),
      resolveTypeId(data.type),
      resolveNeighborhoodId(data.neighborhood),
      resolveAmenityIds(data.amenities),
    ]);

    const numericPrice = Number(data.price);
    if (!Number.isFinite(numericPrice)) {
      return res.status(400).json({ error: "El precio debe ser numérico." });
    }

    const coveredM2 = Number(data.coveredM2);
    const totalM2 = Number(data.totalM2 ?? data.coveredM2);
    if (!Number.isFinite(coveredM2) || !Number.isFinite(totalM2)) {
      return res.status(400).json({ error: "Los m2 deben ser numéricos." });
    }

    const statusFlags = statusFlagsForOperation(data.operation, data.status);

    const created = await prisma.property.create({
      data: {
        title: data.title,
        address: data.address,
        description: data.description,
        idOperation,
        idType,
        priceUsd: data.currency === "USD" ? Math.round(numericPrice) : 0,
        priceArg: data.currency === "ARS" ? Math.round(numericPrice) : 0,
        rooms: data.rooms,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        idNeighborhood,
        coveredM2: Math.round(coveredM2),
        totalM2: Math.round(totalM2),
        published: data.published,
        active: data.active,
        ...statusFlags,
        createdBy: actorId,
        amenities: { connect: amenityRefs },
        images: {
          create: data.images.map((image) => ({
            url: image.url,
            publicId: image.publicId,
            isMain: image.sortOrder === 0,
            order: image.sortOrder,
            active: true,
            createdBy: actorId,
          })),
        },
      },
      include: {
        operation: true,
        type: true,
        neighborhood: true,
        images: { where: { active: true, deletedAt: null }, orderBy: { order: "asc" } },
        amenities: true,
      },
    });

    return res.status(201).json({ data: serializeProperty(created) });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : "No se pudo crear la propiedad" });
  }
});

adminPropertiesRouter.put("/:id", async (req, res, next) => {
  const parsedParams = paramsIdSchema.safeParse(req.params);
  if (!parsedParams.success) {
    return res.status(400).json({ error: "ID inválido" });
  }

  const parsedBody = propertyBodySchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ error: "Datos inválidos", details: parsedBody.error.flatten() });
  }

  let existing;
  try {
    existing = await prisma.property.findUnique({
      where: { id: parsedParams.data.id },
      select: { id: true, active: true, deletedAt: true },
    });
  } catch (error) {
    return next(error);
  }
  if (!existing || existing.deletedAt) {
    return res.status(404).json({ error: "Propiedad no encontrada" });
  }

  const actorId = actorIdFromRequest(req);
  const data = parsedBody.data;

  try {
    const [idOperation, idType, idNeighborhood, amenityRefs] = await Promise.all([
      resolveOperationId(data.operation),
      resolveTypeId(data.type),
      resolveNeighborhoodId(data.neighborhood),
      resolveAmenityIds(data.amenities),
    ]);

    const numericPrice = Number(data.price);
    if (!Number.isFinite(numericPrice)) {
      return res.status(400).json({ error: "El precio debe ser numérico." });
    }

    const coveredM2 = Number(data.coveredM2);
    const totalM2 = Number(data.totalM2 ?? data.coveredM2);
    if (!Number.isFinite(coveredM2) || !Number.isFinite(totalM2)) {
      return res.status(400).json({ error: "Los m2 deben ser numéricos." });
    }

    const statusFlags = statusFlagsForOperation(data.operation, data.status);

    const previousImages = await prisma.propertyImage.findMany({
      where: { idProperty: parsedParams.data.id, active: true, deletedAt: null },
      select: { url: true, publicId: true },
    });

    await prisma.propertyImage.updateMany({
      where: { idProperty: parsedParams.data.id, active: true, deletedAt: null },
      data: {
        active: false,
        deletedAt: new Date(),
        deletedBy: actorId,
      },
    });

    const updated = await prisma.property.update({
      where: { id: parsedParams.data.id },
      data: {
        title: data.title,
        address: data.address,
        description: data.description,
        idOperation,
        idType,
        priceUsd: data.currency === "USD" ? Math.round(numericPrice) : 0,
        priceArg: data.currency === "ARS" ? Math.round(numericPrice) : 0,
        rooms: data.rooms,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        idNeighborhood,
        coveredM2: Math.round(coveredM2),
        totalM2: Math.round(totalM2),
        published: data.published,
        active: data.active,
        ...statusFlags,
        updatedAt: new Date(),
        updatedBy: actorId,
        amenities: { set: amenityRefs },
        images: {
          create: data.images.map((image) => ({
            url: image.url,
            publicId: image.publicId,
            isMain: image.sortOrder === 0,
            order: image.sortOrder,
            active: true,
            createdBy: actorId,
          })),
        },
      },
      include: {
        operation: true,
        type: true,
        neighborhood: true,
        images: { where: { active: true, deletedAt: null }, orderBy: { order: "asc" } },
        amenities: true,
      },
    });

    const newUrls = new Set(data.images.map((image) => image.url));
    const removedImages = previousImages.filter((image) => !newUrls.has(image.url));
    deleteCloudinaryImages(removedImages).catch((error) => console.error("Error limpiando imágenes de Cloudinary", error));

    return res.json({ data: serializeProperty(updated) });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : "No se pudo actualizar la propiedad" });
  }
});

adminPropertiesRouter.delete("/:id", async (req, res, next) => {
  const parsed = paramsIdSchema.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({ error: "ID inválido" });
  }

  try {
    const existing = await prisma.property.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, active: true, deletedAt: true },
    });
    if (!existing || existing.deletedAt) {
      return res.status(404).json({ error: "Propiedad no encontrada" });
    }

    const actorId = actorIdFromRequest(req);
    const deletedAt = new Date();

    const images = await prisma.propertyImage.findMany({
      where: { idProperty: parsed.data.id, active: true, deletedAt: null },
      select: { url: true, publicId: true },
    });

    await prisma.propertyImage.updateMany({
      where: { idProperty: parsed.data.id, active: true, deletedAt: null },
      data: { active: false, deletedAt, deletedBy: actorId },
    });

    await prisma.property.update({
      where: { id: parsed.data.id },
      data: { active: false, deletedAt, deletedBy: actorId, updatedAt: deletedAt, updatedBy: actorId },
    });

    deleteCloudinaryImages(images).catch((error) =>
      console.error("Error limpiando imágenes de Cloudinary", error)
    );

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
