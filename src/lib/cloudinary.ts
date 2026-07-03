import { v2 as cloudinary } from "cloudinary";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const folder = process.env.CLOUDINARY_FOLDER || "armandopepe/properties";

if (!cloudName || !apiKey || !apiSecret) {
  throw new Error(
    "Falta configuración de Cloudinary. Definí CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET."
  );
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

export const cloudinaryFolder = folder;

export type UploadedImage = {
  secureUrl: string;
  publicId: string;
  format: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
};

export async function uploadImageBuffer(fileBuffer: Buffer, mimeType: string): Promise<UploadedImage> {
  const result = await new Promise<{
    secure_url: string;
    public_id: string;
    format?: string;
    width?: number;
    height?: number;
    bytes?: number;
  }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: cloudinaryFolder,
        resource_type: "image",
        format: mimeType === "image/png" ? "png" : "jpg",
      },
      (error, response) => {
        if (error || !response) {
          reject(error ?? new Error("No se obtuvo respuesta de Cloudinary"));
          return;
        }
        resolve(response);
      }
    );
    stream.end(fileBuffer);
  });

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
    format: result.format ?? null,
    width: result.width ?? null,
    height: result.height ?? null,
    bytes: result.bytes ?? null,
  };
}

export function extractPublicId(url: string): string | null {
  const idx = url.indexOf("/upload/");
  if (idx === -1) {
    return null;
  }

  let path = url.slice(idx + "/upload/".length);
  path = path.replace(/\.[^./]+$/, "");

  const segments = path
    .split("/")
    .filter((seg) => seg && !/^v\d+$/.test(seg) && !/,/.test(seg) && !/^[a-z]{1,3}_[a-zA-Z0-9]/.test(seg));

  return segments.join("/") || null;
}

export type ImageRef = { url: string; publicId?: string | null };

export async function deleteCloudinaryImages(images: ImageRef[]): Promise<void> {
  const publicIds = images
    .map((image) => image.publicId || (image.url.includes("cloudinary.com") ? extractPublicId(image.url) : null))
    .filter((id): id is string => Boolean(id));

  if (!publicIds.length) {
    return;
  }

  try {
    await cloudinary.api.delete_resources(publicIds);
  } catch (error) {
    console.error("Error eliminando imágenes de Cloudinary", error);
  }
}
