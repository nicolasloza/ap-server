import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();
const SEED_USER_ID = 1;

const NEIGHBORHOODS = [
  { id: 1,  name: "Agronomia",          commune: 15 },
  { id: 2,  name: "Almagro",            commune: 5  },
  { id: 3,  name: "Balvanera",          commune: 3  },
  { id: 4,  name: "Barracas",           commune: 4  },
  { id: 5,  name: "Belgrano",           commune: 13 },
  { id: 6,  name: "La Boca",            commune: 4  },
  { id: 7,  name: "Boedo",              commune: 5  },
  { id: 8,  name: "Caballito",          commune: 6  },
  { id: 9,  name: "Chacarita",          commune: 15 },
  { id: 10, name: "Coghlan",            commune: 12 },
  { id: 11, name: "Colegiales",         commune: 13 },
  { id: 12, name: "Constitucion",       commune: 1  },
  { id: 13, name: "Flores",             commune: 7  },
  { id: 14, name: "Floresta",           commune: 10 },
  { id: 15, name: "Liniers",            commune: 9  },
  { id: 16, name: "Mataderos",          commune: 9  },
  { id: 17, name: "Monserrat",          commune: 1  },
  { id: 18, name: "Monte Castro",       commune: 10 },
  { id: 19, name: "Nueva Pompeya",      commune: 4  },
  { id: 20, name: "Nuñez",              commune: 13 },
  { id: 21, name: "Palermo",            commune: 14 },
  { id: 22, name: "Parque Avellaneda",  commune: 9  },
  { id: 23, name: "Parque Chacabuco",   commune: 7  },
  { id: 24, name: "Parque Chas",        commune: 15 },
  { id: 25, name: "Parque Patricios",   commune: 4  },
  { id: 26, name: "Paternal",           commune: 15 },
  { id: 27, name: "Puerto Madero",      commune: 1  },
  { id: 28, name: "Recoleta",           commune: 2  },
  { id: 29, name: "Retiro",             commune: 1  },
  { id: 30, name: "Saavedra",           commune: 12 },
  { id: 31, name: "San Cristobal",      commune: 3  },
  { id: 32, name: "San Nicolas",        commune: 1  },
  { id: 33, name: "San Telmo",          commune: 1  },
  { id: 34, name: "Velez Sarsfield",    commune: 10 },
  { id: 35, name: "Versalles",          commune: 10 },
  { id: 36, name: "Villa Crespo",       commune: 15 },
  { id: 37, name: "Villa Del Parque",   commune: 11 },
  { id: 38, name: "Villa Devoto",       commune: 11 },
  { id: 39, name: "Villa Gral. Mitre",  commune: 11 },
  { id: 40, name: "Villa Lugano",       commune: 8  },
  { id: 41, name: "Villa Luro",         commune: 10 },
  { id: 42, name: "Villa Ortuzar",      commune: 15 },
  { id: 43, name: "Villa Pueyrredon",   commune: 12 },
  { id: 44, name: "Villa Real",         commune: 10 },
  { id: 45, name: "Villa Riachuelo",    commune: 8  },
  { id: 46, name: "Villa Santa Rita",   commune: 11 },
  { id: 47, name: "Villa Soldati",      commune: 8  },
  { id: 48, name: "Villa Urquiza",      commune: 12 },
];

// Stable placeholder images via picsum.photos (deterministic seed)
function img(seed: string) {
  return `https://picsum.photos/seed/${seed}/800/600`;
}

const AMENITIES = ["Balcón", "Piscina", "Gimnasio", "Seguridad 24hs", "Cochera", "Parrilla"];

const SAMPLE_PROPERTIES = [
  {
    title: "Departamento con Vista al Parque",
    address: "Av. Santa Fe 3421, Piso 8",
    description: "Luminoso departamento en el corazón de Palermo. Amplio living-comedor con balcón corrido, cocina equipada, dos dormitorios en suite. Edificio con amenities: sum, parrilla y gimnasio. Excelente estado de conservación, piso 8 con vista despejada al parque.",
    neighborhood: "Palermo",
    operation: "Venta",
    type: "Departamento",
    priceUsd: 185000,
    rooms: 3,
    bedrooms: 2,
    bathrooms: 2,
    coveredM2: 82,
    totalM2: 95,
    amenities: ["Balcón", "Parrilla", "Gimnasio"],
    images: [img("palermo-dep-a"), img("palermo-dep-b"), img("palermo-dep-c")],
  },
  {
    title: "PH a Estrenar con Terraza",
    address: "Thames 1840",
    description: "PH a estrenar en Villa Crespo con terraza propia de 30m². Planta baja con living integrado a cocina, baño de visitas. Planta alta con dos dormitorios y baño completo. Materiales de primera: pisos de madera, aberturas DVH. Ideal para pareja o familia pequeña.",
    neighborhood: "Villa Crespo",
    operation: "Venta",
    type: "PH",
    priceUsd: 115000,
    rooms: 2,
    bedrooms: 2,
    bathrooms: 1,
    coveredM2: 68,
    totalM2: 98,
    amenities: [],
    images: [img("villacrespo-ph-a"), img("villacrespo-ph-b")],
  },
  {
    title: "Casa Familiar en Belgrano R",
    address: "Juramento 2150",
    description: "Hermosa casa de dos plantas en Belgrano R. Planta baja: living formal, comedor diario, cocina comedor y baño. Primer piso: tres dormitorios en suite y escritorio. Jardín parquizado de 120m², cochera para dos autos. Barrio tranquilo, a dos cuadras del subte D.",
    neighborhood: "Belgrano",
    operation: "Venta",
    type: "Casa",
    priceUsd: 340000,
    rooms: 4,
    bedrooms: 3,
    bathrooms: 3,
    coveredM2: 210,
    totalM2: 330,
    amenities: ["Cochera"],
    images: [img("belgrano-casa-a"), img("belgrano-casa-b"), img("belgrano-casa-c")],
  },
  {
    title: "Estudio Luminoso en San Telmo",
    address: "Defensa 780, 2° B",
    description: "Estudio luminoso en San Telmo a metros de la plaza Dorrego. Planta compacta ideal para vivir o invertir. Piso de madera original restaurado, techos altos de 3,5m. Edificio histórico reciclado con excelente mantenimiento. Renta alta como Airbnb.",
    neighborhood: "San Telmo",
    operation: "Alquiler",
    type: "Departamento",
    priceArg: 280000,
    rooms: 1,
    bedrooms: 0,
    bathrooms: 1,
    coveredM2: 38,
    totalM2: 38,
    amenities: [],
    images: [img("santelmo-dep-a"), img("santelmo-dep-b")],
  },
  {
    title: "Unidad de Categoría en Recoleta",
    address: "Posadas 1480, Piso 12",
    description: "Unidad de categoría en Recoleta con vista panorámica. Dos dormitorios, dos baños completos, vestidor. Living de doble altura, cocina premium. Edificio de alto standing con portería 24hs, pileta en roof top y cochera. A metros del parque Thays y la Av. Álvear.",
    neighborhood: "Recoleta",
    operation: "Venta",
    type: "Departamento",
    priceUsd: 245000,
    rooms: 2,
    bedrooms: 2,
    bathrooms: 2,
    coveredM2: 90,
    totalM2: 90,
    amenities: ["Seguridad 24hs", "Piscina", "Cochera"],
    images: [img("recoleta-dep-a"), img("recoleta-dep-b"), img("recoleta-dep-c")],
  },
  {
    title: "Departamento Premium Frente al Río",
    address: "Av. Del Libertador 5800",
    description: "Departamento premium frente al Río en Puerto Madero. Tres ambientes con vistas al dique. Cocina de diseño con isla, piso de porcellanato italiano, aberturas de piso a techo. Edificio Madero Harbour con acceso al complejo de amenities: spa, piscina y canchas.",
    neighborhood: "Puerto Madero",
    operation: "Venta",
    type: "Departamento",
    priceUsd: 320000,
    rooms: 3,
    bedrooms: 2,
    bathrooms: 2,
    coveredM2: 110,
    totalM2: 125,
    amenities: ["Piscina", "Gimnasio"],
    images: [img("puertomadero-dep-a"), img("puertomadero-dep-b"), img("puertomadero-dep-c")],
  },
  {
    title: "Departamento Cómodo en Caballito",
    address: "Rivadavia 5243, 3° A",
    description: "Cómodo departamento en Caballito disponible para alquiler. Dos dormitorios, baño completo y toilette. Cocina independiente con balcón al frente, living amplio. Piso de madera en buenas condiciones, luminoso y ventilado. Cerca del parque Rivadavia y el FFCC Sarmiento.",
    neighborhood: "Caballito",
    operation: "Alquiler",
    type: "Departamento",
    priceArg: 420000,
    rooms: 3,
    bedrooms: 2,
    bathrooms: 2,
    coveredM2: 78,
    totalM2: 82,
    amenities: ["Balcón"],
    images: [img("caballito-dep-a"), img("caballito-dep-b")],
  },
  {
    title: "PH con Jardín en Almagro",
    address: "Medrano 956",
    description: "PH amplio en Almagro con jardín de 40m². Tres ambientes con diseño moderno, piso de microcemento, cocina abierta con barra. Dormitorio principal con vestidor. Ideal para quienes buscan espacio verde en el centro de la ciudad. A tres cuadras del subte B.",
    neighborhood: "Almagro",
    operation: "Venta",
    type: "PH",
    priceUsd: 155000,
    rooms: 3,
    bedrooms: 2,
    bathrooms: 1,
    coveredM2: 95,
    totalM2: 135,
    amenities: [],
    images: [img("almagro-ph-a"), img("almagro-ph-b"), img("almagro-ph-c")],
  },
  {
    title: "Casa en Esquina con Patio",
    address: "Av. Triunvirato 4320",
    description: "Casa en esquina en Villa Urquiza con gran patio. Planta baja: living, comedor, cocina, baño y dormitorio de servicio. Primer piso: tres dormitorios, dos baños. Sótano con lavadero y depósito. Patio trasero de 80m² con parrilla incorporada. Cochera para un auto.",
    neighborhood: "Villa Urquiza",
    operation: "Venta",
    type: "Casa",
    priceUsd: 210000,
    rooms: 4,
    bedrooms: 4,
    bathrooms: 2,
    coveredM2: 160,
    totalM2: 240,
    amenities: ["Parrilla", "Cochera"],
    images: [img("villaurquiza-casa-a"), img("villaurquiza-casa-b")],
  },
  {
    title: "Monoambiente Ideal para Inversión",
    address: "Av. Corrientes 4780, 5° C",
    description: "Monoambiente equipado en Almagro, ideal para estudiantes o inversión. Cocina completa, baño con ducha. Piso de cerámica, calefacción central, expensas bajas. Edificio con ascensor y portería. Acceso inmediato al subte B, a metros del teatro Abasto.",
    neighborhood: "Almagro",
    operation: "Alquiler",
    type: "Departamento",
    priceArg: 190000,
    rooms: 1,
    bedrooms: 0,
    bathrooms: 1,
    coveredM2: 32,
    totalM2: 32,
    amenities: ["Seguridad 24hs"],
    images: [img("almagro-mono-a"), img("almagro-mono-b")],
  },
];

async function resetData() {
  await prisma.propertyImage.deleteMany();
  await prisma.property.deleteMany();
  await prisma.operation.deleteMany();
  await prisma.type.deleteMany();
  await prisma.currency.deleteMany();
  await prisma.neighborhood.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.user.deleteMany();
}

async function seedUsers() {
  const adminHash = await argon2.hash("admin");
  await prisma.user.upsert({
    where: { id: SEED_USER_ID },
    update: {
      username: "admin",
      password: adminHash,
      isAdmin: true,
      active: true,
      updatedAt: new Date(),
      updatedBy: SEED_USER_ID,
      deletedAt: null,
      deletedBy: null,
    },
    create: {
      id: SEED_USER_ID,
      username: "admin",
      password: adminHash,
      isAdmin: true,
      active: true,
      createdBy: SEED_USER_ID,
    },
  });

  const demoHash = await argon2.hash("demo1234");
  await prisma.user.upsert({
    where: { id: 2 },
    update: {
      username: "demo",
      password: demoHash,
      isAdmin: true,
      active: true,
      updatedAt: new Date(),
      updatedBy: SEED_USER_ID,
      deletedAt: null,
      deletedBy: null,
    },
    create: {
      id: 2,
      username: "demo",
      password: demoHash,
      isAdmin: true,
      active: true,
      createdBy: SEED_USER_ID,
    },
  });
}

async function seedCatalogs() {
  await prisma.operation.createMany({
    data: [
      { name: "Venta",    active: true, createdBy: SEED_USER_ID },
      { name: "Alquiler", active: true, createdBy: SEED_USER_ID },
    ],
    skipDuplicates: true,
  });

  await prisma.type.createMany({
    data: [
      { name: "Departamento", active: true, createdBy: SEED_USER_ID },
      { name: "Casa",         active: true, createdBy: SEED_USER_ID },
      { name: "PH",           active: true, createdBy: SEED_USER_ID },
      { name: "Terreno",      active: true, createdBy: SEED_USER_ID },
      { name: "Local",        active: true, createdBy: SEED_USER_ID },
      { name: "Oficina",      active: true, createdBy: SEED_USER_ID },
    ],
    skipDuplicates: true,
  });

  await prisma.currency.createMany({
    data: [
      { name: "USD", createdBy: SEED_USER_ID },
      { name: "ARS", createdBy: SEED_USER_ID },
    ],
    skipDuplicates: true,
  });

  await prisma.amenity.createMany({
    data: AMENITIES.map((name) => ({ name, active: true, createdBy: SEED_USER_ID })),
    skipDuplicates: true,
  });
}

async function seedNeighborhoods() {
  for (const n of NEIGHBORHOODS) {
    await prisma.neighborhood.upsert({
      where: { id: n.id },
      update: { name: n.name, commune: n.commune, active: true, deletedAt: null, deletedBy: null },
      create: { id: n.id, name: n.name, commune: n.commune, active: true, createdBy: SEED_USER_ID },
    });
  }
}

async function seedSampleProperties() {
  const [operations, types, neighborhoods, amenities] = await Promise.all([
    prisma.operation.findMany({ select: { id: true, name: true } }),
    prisma.type.findMany({ select: { id: true, name: true } }),
    prisma.neighborhood.findMany({ select: { id: true, name: true } }),
    prisma.amenity.findMany({ select: { id: true, name: true } }),
  ]);

  const opByName = new Map(operations.map((o) => [o.name, o.id]));
  const typeByName = new Map(types.map((t) => [t.name, t.id]));
  const neighByName = new Map(neighborhoods.map((n) => [n.name, n.id]));
  const amenityByName = new Map(amenities.map((a) => [a.name, a.id]));

  for (const p of SAMPLE_PROPERTIES) {
    const idOperation = opByName.get(p.operation);
    const idType = typeByName.get(p.type);
    const idNeighborhood = neighByName.get(p.neighborhood);

    if (!idOperation || !idType || !idNeighborhood) {
      console.warn(`Skipping property "${p.address}": referencia no encontrada`);
      continue;
    }

    await prisma.property.create({
      data: {
        title: p.title,
        address: p.address,
        description: p.description,
        idOperation,
        idType,
        priceUsd: p.priceUsd ?? 0,
        priceArg: p.priceArg ?? 0,
        rooms: p.rooms,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        idNeighborhood,
        coveredM2: p.coveredM2,
        totalM2: p.totalM2,
        published: true,
        active: true,
        createdBy: SEED_USER_ID,
        amenities: {
          connect: p.amenities
            .map((name) => amenityByName.get(name))
            .filter((id): id is number => Boolean(id))
            .map((id) => ({ id })),
        },
        images: {
          create: p.images.map((url, i) => ({
            url,
            isMain: i === 0,
            order: i,
            active: true,
            createdBy: SEED_USER_ID,
          })),
        },
      },
    });
  }
}

async function syncSerialSequences() {
  const tables = ["user", "operation", "type", "currency", "neighborhood", "amenity", "property", "property_image"];
  for (const table of tables) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1), true)`
    );
  }
}

async function main() {
  await resetData();
  await seedUsers();
  await seedCatalogs();
  await seedNeighborhoods();
  await seedSampleProperties();
  await syncSerialSequences();
  console.log("Seed completo: usuarios, catálogos, barrios y 10 propiedades de ejemplo.");
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
