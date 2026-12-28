import { z } from "zod";

export const POST_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const POST_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const POST_CAPTION_MAX_LENGTH = 2200;

/** Regras de imagem do backend, iguais para post e foto de perfil. */
export function imageSchema(missingMessage: string) {
  return z
    .file({ error: missingMessage })
    .min(1, { error: missingMessage })
    .mime([...POST_IMAGE_TYPES], { error: "A foto deve ser PNG, JPEG ou WebP" })
    .max(POST_IMAGE_MAX_BYTES, { error: "A foto deve ter no máximo 5 MB" });
}

export const postImageSchema = imageSchema("Escolha uma foto para o post");

const captionSchema = z
  .string()
  .trim()
  .min(1, { error: "Escreva uma legenda" })
  .max(POST_CAPTION_MAX_LENGTH, { error: `A legenda deve ter no máximo ${POST_CAPTION_MAX_LENGTH} caracteres` });

export const postIdSchema = z.uuid({ error: "Post inválido" });

export const createPostSchema = z.object({ caption: captionSchema, image: postImageSchema });

export type CreatePostInput = z.infer<typeof createPostSchema>;

export const updatePostSchema = z.object({ caption: captionSchema });

export type UpdatePostInput = z.infer<typeof updatePostSchema>;
