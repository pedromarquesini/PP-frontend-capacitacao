"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/errors";
import { type FormState, validationErrorState } from "@/lib/form-state";
import { commentIdSchema, commentOffsetSchema, createCommentSchema } from "@/schemas/comment";
import { postIdSchema } from "@/schemas/post";
import * as commentService from "@/services/comment.service";
import type { CommentPage, PostComment } from "@/types/comment";

const POST_GONE_MESSAGE = "Este post não existe mais.";

/** Em caso de sucesso traz o comentário criado, para a tela mostrá-lo na hora. */
export type CreateCommentState = FormState<"text"> & { comment?: PostComment };

/** `postId` vem do post renderizado pelo servidor, não de um campo do formulário. */
export async function createCommentAction(
  postId: string,
  _prev: CreateCommentState,
  formData: FormData,
): Promise<CreateCommentState> {
  const text = formData.get("text");
  const values = { text: typeof text === "string" ? text : "" };

  if (!postIdSchema.safeParse(postId).success) return { status: "error", message: "Post inválido.", values };
  const parsed = createCommentSchema.safeParse(values);
  if (!parsed.success) return validationErrorState(parsed.error, values);

  let comment: PostComment;
  try {
    comment = await commentService.createComment(postId, parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    const status = getApiErrorStatus(error);
    if (status === 404) {
      revalidatePath("/feed"); // o post sumiu: atualiza a lista
      return { status: "error", message: POST_GONE_MESSAGE, values };
    }
    return {
      status: "error",
      message:
        status === 400
          ? "O comentário tem caracteres ou tamanho inválidos."
          : getApiErrorMessage(error, "Não foi possível publicar o comentário."),
      values,
    };
  }

  revalidatePath("/feed");
  return { status: "success", message: "Comentário publicado!", comment };
}

export type LoadCommentsResult = ({ ok: true } & CommentPage) | { ok: false; message: string };

/** Busca uma página de comentários quando a janela abre ou o usuário pede os mais antigos. */
export async function loadCommentsAction(postId: string, offset: number): Promise<LoadCommentsResult> {
  if (!postIdSchema.safeParse(postId).success || !commentOffsetSchema.safeParse(offset).success) {
    return { ok: false, message: "Post inválido." };
  }

  try {
    return { ok: true, ...(await commentService.getComments(postId, { offset })) };
  } catch (error) {
    unstable_rethrow(error);
    return {
      ok: false,
      message:
        getApiErrorStatus(error) === 404
          ? POST_GONE_MESSAGE
          : getApiErrorMessage(error, "Não foi possível carregar os comentários."),
    };
  }
}

export type DeleteCommentResult = { ok: true } | { ok: false; message: string };

/** A confirmação acontece antes, no botão (DeleteCommentButton). Quem garante a autoria é o backend. */
export async function deleteCommentAction(postId: string, commentId: string): Promise<DeleteCommentResult> {
  if (!postIdSchema.safeParse(postId).success || !commentIdSchema.safeParse(commentId).success) {
    return { ok: false, message: "Comentário inválido." };
  }

  try {
    await commentService.deleteComment(postId, commentId);
  } catch (error) {
    unstable_rethrow(error);
    const status = getApiErrorStatus(error);
    // 404: já não existe (ex.: apagado em outra aba), que é o resultado pedido.
    if (status !== 404) {
      return {
        ok: false,
        message:
          status === 403
            ? "Você só pode apagar os seus próprios comentários."
            : getApiErrorMessage(error, "Não foi possível apagar o comentário."),
      };
    }
  }

  revalidatePath("/feed");
  return { ok: true };
}
