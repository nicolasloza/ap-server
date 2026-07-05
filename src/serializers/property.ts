import type { Amenity, Neighborhood, Operation, Property, PropertyImage, Type } from "@prisma/client";

type PropertyWithRelations = Property & {
  operation: Operation;
  type: Type;
  neighborhood: Neighborhood;
  images: PropertyImage[];
  amenities: Amenity[];
};

export function serializeProperty(property: PropertyWithRelations) {
  const currency = property.priceUsd > 0 ? "USD" : "ARS";
  const price = property.priceUsd > 0 ? property.priceUsd : property.priceArg;
  const status = property.isSold
    ? "sold"
    : property.isRented
    ? "rented"
    : property.isReserved
    ? "reserved"
    : "available";

  return {
    id: String(property.id),
    operation: property.operation.name.toLowerCase().startsWith("alq") ? "rent" : "sale",
    type: property.type.name,
    title: property.title || property.address || `Propiedad #${property.id}`,
    address: property.address ?? "",
    description: property.description ?? "",
    price: String(price),
    currency,
    neighborhood: property.neighborhood.name,
    city: "CABA",
    rooms: property.rooms,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    coveredM2: String(property.coveredM2),
    totalM2: String(property.totalM2),
    published: property.published,
    active: property.active,
    status,
    isReserved: property.isReserved,
    isSold: property.isSold,
    isRented: property.isRented,
    amenities: property.amenities
      .filter((amenity) => amenity.active && !amenity.deletedAt)
      .map((amenity) => amenity.name),
    createdAt: property.createdAt.toISOString(),
    updatedAt: (property.updatedAt ?? property.createdAt).toISOString(),
    images: property.images
      .filter((image) => image.active && !image.deletedAt)
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((image) => ({
        id: String(image.id),
        url: image.url,
        publicId: image.publicId,
        sortOrder: image.order,
        width: null,
        height: null,
        format: null,
        bytes: null,
      })),
  };
}
