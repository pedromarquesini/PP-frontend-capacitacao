import { z } from "zod";

export const loginSchema = z.object({
  email: z.email({ error: "Informe um e-mail válido" }),
  senha: z.string().min(1, { error: "Informe sua senha" }).max(120, { error: "A senha deve ter no máximo 120 caracteres" }),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_]{3,30}$/, { error: "Use de 3 a 30 letras, números ou _" }),
    displayName: z
      .string()
      .trim()
      .max(80, { error: "O nome de exibição deve ter no máximo 80 caracteres" })
      .optional()
      .transform((value) => value || undefined),
    email: z.email({ error: "Informe um e-mail válido" }),
    senha: z
      .string()
      .min(6, { error: "A senha deve ter no mínimo 6 caracteres" })
      .max(60, { error: "A senha deve ter no máximo 60 caracteres" })
      .regex(/[^A-Za-z0-9]/, { error: "A senha deve ter pelo menos um símbolo (ex.: ! @ # _)" }),
    confirmarSenha: z.string().min(1, { error: "Confirme sua senha" }),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    error: "As senhas não coincidem",
    path: ["confirmarSenha"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
