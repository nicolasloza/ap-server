import type { Property, PropertyImage } from "@prisma/client";

type PropertyWithImages = Property & { images: PropertyImage[] };

function dec(v: { toString(): string }) {
  return v.toString();
}

export function serializeProperty(p: PropertyWithImages) {
  return {
    id: p.id,
    operation: p.operation,
    type: p.type,
    title: p.title,
    description: p.description,
    price: dec(p.price),
    currency: p.currency,
    neighborhood: p.neighborhood,
    city: p.city,
    rooms: p.rooms,
    coveredM2: dec(p.coveredM2),
    totalM2: p.totalM2 == null ? null : dec(p.totalM2),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    images: p.images
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((img) => ({ id: img.id, url: img.url, sortOrder: img.sortOrder })),
  };
}
