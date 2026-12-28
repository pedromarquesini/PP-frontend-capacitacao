import { z } from "zod";
import { imageSchema } from "./post";

export const DISPLAY_NAME_MAX_LENGTH = 80;
export const BIO_MAX_LENGTH = 160;

export const updateNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, { error: "O nome não pode ficar vazio" })
    .max(DISPLAY_NAME_MAX_LENGTH, { error: `O nome deve ter no máximo ${DISPLAY_NAME_MAX_LENGTH} caracteres` }),
});

export type UpdateNameInput = z.infer<typeof updateNameSchema>;

export const updateBioSchema = z.object({
  bio: z
    .string()
    // O navegador envia quebras de linha como \r\n, que contariam em dobro no limite.
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(z.string().max(BIO_MAX_LENGTH, { error: `A biografia deve ter no máximo ${BIO_MAX_LENGTH} caracteres` }))
    // Biografia vazia vira null, que é como o backend a limpa.
    .transform((value) => value || null),
});

export type UpdateBioInput = z.infer<typeof updateBioSchema>;

export const updatePhotoSchema = z.object({ image: imageSchema("Escolha uma foto de perfil") });

export type UpdatePhotoInput = z.infer<typeof updatePhotoSchema>;
