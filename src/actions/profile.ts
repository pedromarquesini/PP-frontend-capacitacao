"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/errors";
import { type FormState, formDataToObject, validationErrorState } from "@/lib/form-state";
import { updateBioSchema, updateNameSchema, updatePhotoSchema } from "@/schemas/profile";
import * as userService from "@/services/user.service";

export async function updateNameAction(
  _prev: FormState<"displayName">,
  formData: FormData,
): Promise<FormState<"displayName">> {
  const values = formDataToObject(formData);
  const parsed = updateNameSchema.safeParse(values);
  if (!parsed.success) return validationErrorState(parsed.error, values);

  try {
    await userService.updateName(parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    return { status: "error", message: profileErrorMessage(error, "Não foi possível alterar o nome."), values };
  }

  revalidatePath("/", "layout"); // aparece também no menu e no feed
  return { status: "success", message: "Nome atualizado!", values: parsed.data };
}

export async function updateBioAction(_prev: FormState<"bio">, formData: FormData): Promise<FormState<"bio">> {
  const values = formDataToObject(formData);
  const parsed = updateBioSchema.safeParse(values);
  if (!parsed.success) return validationErrorState(parsed.error, values);

  try {
    await userService.updateBio(parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    return { status: "error", message: profileErrorMessage(error, "Não foi possível alterar a biografia."), values };
  }

  revalidatePath("/perfil");
  return { status: "success", message: "Biografia atualizada!", values: { bio: parsed.data.bio ?? "" } };
}

export async function updatePhotoAction(_prev: FormState<"image">, formData: FormData): Promise<FormState<"image">> {
  // A foto é validada de novo aqui: a checagem do navegador pode ser contornada.
  const parsed = updatePhotoSchema.safeParse({ image: formData.get("image") });
  if (!parsed.success) return validationErrorState(parsed.error, {});

  try {
    await userService.updatePhoto(parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    return photoErrorState(error);
  }

  revalidatePath("/", "layout"); // aparece também no menu e no feed
  return { status: "success", message: "Foto atualizada!", resetKey: Date.now() };
}

/** Mensagens em pt-BR para os erros de PATCH /user em JSON (o backend responde em inglês). */
function profileErrorMessage(error: unknown, fallback: string): string {
  switch (getApiErrorStatus(error)) {
    case 400:
      return "O texto tem caracteres ou tamanho inválidos.";
    case 404:
      return "Perfil não encontrado.";
    default:
      return getApiErrorMessage(error, fallback);
  }
}

/** Traduz os erros de PATCH /user com arquivo. */
function photoErrorState(error: unknown): FormState<"image"> {
  switch (getApiErrorStatus(error)) {
    case 400: {
      const message = "A foto não pôde ser lida. Envie um arquivo PNG, JPEG ou WebP válido.";
      return { status: "error", message, fieldErrors: { image: [message] } };
    }
    case 404:
      return { status: "error", message: "Perfil não encontrado." };
    case 413:
      return { status: "error", message: "A foto é grande demais.", fieldErrors: { image: ["A foto deve ter no máximo 5 MB"] } };
    case 503:
      return { status: "error", message: "Não foi possível salvar a foto agora. Tente novamente em instantes." };
    default:
      return { status: "error", message: getApiErrorMessage(error, "Não foi possível alterar a foto.") };
  }
}
