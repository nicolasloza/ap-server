import nodemailer from "nodemailer";

type ContactEmailInput = {
  fullName: string;
  email: string;
  phone: string;
  message: string;
  source: "contact" | "appraisal";
};

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta variable de entorno: ${name}`);
  }
  return value;
}

function buildTransport() {
  const host = requiredEnv("SMTP_HOST");
  const port = Number(requiredEnv("SMTP_PORT"));
  const user = requiredEnv("SMTP_USER");
  const pass = requiredEnv("SMTP_PASS");

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

export async function sendContactEmail(input: ContactEmailInput): Promise<void> {
  const to = requiredEnv("CONTACT_TO_EMAIL");
  const from = requiredEnv("SMTP_FROM");
  const transporter = buildTransport();

  const subject =
    input.source === "appraisal"
      ? "Nueva consulta desde formulario de tasaciones"
      : "Nueva consulta desde formulario de contacto";

  await transporter.sendMail({
    from,
    to,
    subject,
    text: [
      "Se recibio una nueva consulta:",
      "",
      `Nombre y apellido: ${input.fullName}`,
      `Email: ${input.email}`,
      `Telefono: ${input.phone}`,
      "",
      "Mensaje:",
      input.message,
    ].join("\n"),
    replyTo: input.email,
  });
}
