"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/errors";
import { type FormState, validationErrorState } from "@/lib/form-state";
import { createPostSchema, postIdSchema, updatePostSchema } from "@/schemas/post";
import * as postService from "@/services/post.service";

type CreatePostField = "caption" | "image";

export async function createPostAction(
  _prev: FormState<CreatePostField>,
  formData: FormData,
): Promise<FormState<CreatePostField>> {
  const caption = formData.get("caption");
  const values = { caption: typeof caption === "string" ? caption : "" };

  // A foto é validada de novo aqui: a checagem do navegador pode ser contornada.
  const parsed = createPostSchema.safeParse({ ...values, image: formData.get("image") });
  if (!parsed.success) return validationErrorState(parsed.error, values);

  try {
    await postService.createPost(parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    return { ...createPostErrorState(error), values };
  }

  revalidatePath("/entrada");
  return { status: "success", message: "Post publicado!", resetKey: Date.now() };
}

/**
 * Traduz os erros de POST /post. O backend manda `message` em inglês, então a
 * mensagem exibida é escolhida pelo status.
 */
function createPostErrorState(error: unknown): FormState<CreatePostField> {
  switch (getApiErrorStatus(error)) {
    case 400: {
      const message = "A foto não pôde ser lida. Envie um arquivo PNG, JPEG ou WebP válido.";
      return { status: "error", message, fieldErrors: { image: [message] } };
    }
    case 413:
      return { status: "error", message: "A foto é grande demais.", fieldErrors: { image: ["A foto deve ter no máximo 5 MB"] } };
    case 503:
      return { status: "error", message: "Não foi possível salvar a foto agora. Tente novamente em instantes." };
    default:
      return { status: "error", message: getApiErrorMessage(error, "Não foi possível publicar o post.") };
  }
}

/** Use com `.bind(null, postId)`: o id vem do servidor, não de um campo do formulário. */
export async function updatePostAction(
  postId: string,
  _prev: FormState<"caption">,
  formData: FormData,
): Promise<FormState<"caption">> {
  const caption = formData.get("caption");
  const values = { caption: typeof caption === "string" ? caption : "" };

  if (!postIdSchema.safeParse(postId).success) return { status: "error", message: "Post inválido.", values };
  const parsed = updatePostSchema.safeParse(values);
  if (!parsed.success) return validationErrorState(parsed.error, values);

  try {
    await postService.updatePostCaption(postId, parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    const status = getApiErrorStatus(error);
    if (status === 404) revalidateMyPosts(); // o post sumiu: atualiza a lista
    return {
      status: "error",
      message: postErrorMessage(status) ?? getApiErrorMessage(error, "Não foi possível salvar a legenda."),
      values,
    };
  }

  revalidateMyPosts();
  return { status: "success", message: "Legenda atualizada!", resetKey: Date.now() };
}

export type DeletePostResult = { ok: true } | { ok: false; message: string };

/** DELETE /post/:id. A confirmação acontece antes, no botão (DeletePostButton). */
export async function deletePostAction(postId: string): Promise<DeletePostResult> {
  if (!postIdSchema.safeParse(postId).success) return { ok: false, message: "Post inválido." };

  try {
    await postService.deletePost(postId);
  } catch (error) {
    unstable_rethrow(error);
    const status = getApiErrorStatus(error);
    if (status === 404) revalidateMyPosts();
    return { ok: false, message: postErrorMessage(status) ?? getApiErrorMessage(error, "Não foi possível apagar o post.") };
  }

  revalidateMyPosts();
  return { ok: true };
}

/** Mensagens em pt-BR para os erros de PATCH/DELETE /post/:id (o backend responde em inglês). */
function postErrorMessage(status: number | undefined): string | undefined {
  if (status === 403) return "Você só pode alterar os seus próprios posts.";
  if (status === 404) return "Este post não existe mais.";
  return undefined;
}

/** Telas que mostram posts do usuário. */
function revalidateMyPosts() {
  revalidatePath("/enviados");
  revalidatePath("/entrada");
}
