"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getApiErrorMessage } from "@/lib/errors";
import { type FormState, validationErrorState } from "@/lib/form-state";
import { emailIdSchema } from "@/schemas/email";
import { createPostSchema, updatePostSchema } from "@/schemas/post";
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
    return {
      status: "error",
      message: getApiErrorMessage(error, "Não foi possível publicar o post."),
      values,
    };
  }

  revalidatePath("/entrada");
  return { status: "success", message: "Post publicado!", resetKey: Date.now() };
}

/** Use com `.bind(null, postId)`: o id vem do servidor, não de um campo do formulário. */
export async function updatePostAction(
  postId: string,
  _prev: FormState<"caption">,
  formData: FormData,
): Promise<FormState<"caption">> {
  const caption = formData.get("caption");
  const values = { caption: typeof caption === "string" ? caption : "" };

  if (!emailIdSchema.safeParse(postId).success) return { status: "error", message: "Post inválido.", values };
  const parsed = updatePostSchema.safeParse(values);
  if (!parsed.success) return validationErrorState(parsed.error, values);

  try {
    await postService.updatePostCaption(postId, parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    return {
      status: "error",
      message: getApiErrorMessage(error, "Não foi possível salvar a legenda."),
      values,
    };
  }

  revalidatePath("/enviados");
  revalidatePath("/entrada");
  return { status: "success", message: "Legenda atualizada!", resetKey: Date.now() };
}
