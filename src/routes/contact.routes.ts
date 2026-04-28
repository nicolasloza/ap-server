import { Router } from "express";
import { z } from "zod";
import { sendContactEmail } from "../lib/mail.js";

const contactSchema = z.object({
  fullName: z
    .string({
      required_error: "El nombre y apellido es obligatorio",
      invalid_type_error: "El nombre y apellido debe ser texto",
    })
    .trim()
    .min(1, "El nombre y apellido es obligatorio"),
  email: z
    .string({
      required_error: "El email es obligatorio",
      invalid_type_error: "El email debe ser texto",
    })
    .trim()
    .min(1, "El email es obligatorio")
    .email("El email es invalido"),
  phone: z
    .string({
      required_error: "El numero de contacto es obligatorio",
      invalid_type_error: "El numero de contacto debe ser texto",
    })
    .trim()
    .min(1, "El numero de contacto es obligatorio"),
  message: z
    .string({
      required_error: "El mensaje es obligatorio",
      invalid_type_error: "El mensaje debe ser texto",
    })
    .trim()
    .min(1, "El mensaje es obligatorio"),
  source: z.enum(["contact", "appraisal"]).optional().default("contact"),
});

export const contactRouter = Router();

contactRouter.post("/", async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Datos de contacto invalidos",
      details: parsed.error.flatten(),
    });
  }

  try {
    await sendContactEmail(parsed.data);
    return res.json({ ok: true });
  } catch (error) {
    console.error("Error enviando email de contacto", error);
    return res.status(500).json({ error: "No se pudo enviar el mensaje" });
  }
});
