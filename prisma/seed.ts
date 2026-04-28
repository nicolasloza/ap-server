import { PrismaClient, Operation, Currency } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.propertyImage.deleteMany();
  await prisma.property.deleteMany();

  const samples = [
    {
      operation: Operation.sale,
      type: "Departamento",
      title: "3 ambientes a la calle con balcón",
      description:
        "Luminoso living comedor, cocina integrada, 2 dormitorios, 2 baños. Edificio con sum, pileta y seguridad 24hs.",
      price: 185000,
      currency: Currency.USD,
      neighborhood: "Palermo",
      city: "CABA",
      rooms: 3,
      coveredM2: 78,
      totalM2: 85,
      images: [
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
      ],
    },
    {
      operation: Operation.rent,
      type: "PH",
      title: "Ph reciclado con patio",
      description:
        "Entrada independiente, living, cocina comedor, 2 dormitorios, baño completo, patio con parrilla.",
      price: 450000,
      currency: Currency.ARS,
      neighborhood: "Villa Crespo",
      city: "CABA",
      rooms: 3,
      coveredM2: 95,
      totalM2: 120,
      images: [
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
      ],
    },
    {
      operation: Operation.sale,
      type: "Casa",
      title: "Casa con jardín en barrio cerrado",
      description: "Planta baja: living, cocina, toilette. Planta alta: 3 dormitorios, 2 baños. Cochera doble.",
      price: 320000,
      currency: Currency.USD,
      neighborhood: "Nordelta",
      city: "Tigre",
      rooms: 4,
      coveredM2: 180,
      totalM2: 400,
      images: [
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800",
      ],
    },
    {
      operation: Operation.rent,
      type: "Local",
      title: "Local a la calle en esquina",
      description: "Vidriera de 8m, 120m2 en planta baja, ideal retail o servicios. Expensas bajas.",
      price: 800000,
      currency: Currency.ARS,
      neighborhood: "Belgrano",
      city: "CABA",
      rooms: 1,
      coveredM2: 120,
      totalM2: 120,
      images: [
        "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800",
      ],
    },
    {
      operation: Operation.sale,
      type: "Departamento",
      title: "2 ambientes semipiso piso alto",
      description: "Vista abierta, cocina independiente, lavadero, balcón aterrazado. Amenities: gym, sky bar.",
      price: 125000,
      currency: Currency.USD,
      neighborhood: "Puerto Madero",
      city: "CABA",
      rooms: 2,
      coveredM2: 55,
      totalM2: 60,
      images: [
        "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800",
      ],
    },
  ];

  for (const s of samples) {
    const { images, ...rest } = s;
    await prisma.property.create({
      data: {
        ...rest,
        images: {
          create: images.map((url, i) => ({ url, sortOrder: i })),
        },
      },
    });
  }

  console.log(`Seed: ${samples.length} propiedades creadas.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
