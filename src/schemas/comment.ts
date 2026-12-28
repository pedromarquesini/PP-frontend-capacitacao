import { z } from "zod";

export const COMMENT_MAX_LENGTH = 500;

export const commentIdSchema = z.uuid({ error: "Comentário inválido" });

export const createCommentSchema = z.object({
  text: z
    .string({ error: "Escreva um comentário" })
    // O navegador envia quebras de linha como \r\n, que contariam em dobro no limite.
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(1, { error: "Escreva um comentário" })
        .max(COMMENT_MAX_LENGTH, { error: `O comentário deve ter no máximo ${COMMENT_MAX_LENGTH} caracteres` }),
    ),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

/** `offset` da paginação, com o teto aceito pelo backend. */
export const commentOffsetSchema = z.number().int().min(0).max(2_147_483_647);
