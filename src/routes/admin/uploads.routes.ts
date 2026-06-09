import { Router } from "express";
import multer from "multer";
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, isAllowedImageMimeType } from "../../config/uploads.js";
import { uploadImageBuffer } from "../../lib/cloudinary.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!isAllowedImageMimeType(file.mimetype)) {
      cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "file"));
      return;
    }
    cb(null, true);
  },
});

export const adminUploadsRouter = Router();

adminUploadsRouter.post("/property-image", (req, res) => {
  upload.single("file")(req, res, async (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: "La imagen excede el máximo permitido de 8MB" });
      }
      return res.status(415).json({
        error: "Formato de imagen inválido. Solo se permiten JPG y PNG",
        allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
      });
    }

    if (error) {
      console.error("Error procesando upload", error);
      return res.status(500).json({ error: "No se pudo procesar la imagen" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Debes enviar un archivo en el campo `file`" });
    }

    try {
      const uploaded = await uploadImageBuffer(req.file.buffer, req.file.mimetype);
      return res.json(uploaded);
    } catch (uploadError) {
      console.error("Error subiendo imagen a Cloudinary", uploadError);
      return res.status(500).json({ error: "No se pudo subir la imagen a Cloudinary" });
    }
  });
});
