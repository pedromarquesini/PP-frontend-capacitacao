import "server-only";
import type { UpdateNameInput, UpdatePhotoInput } from "@/schemas/profile";
import { authedRequest } from "./http";

/** PATCH /my-name */
export async function updateName({ nome }: UpdateNameInput): Promise<void> {
  await authedRequest((api) => api.patch("/my-name", { nome }));
}

/** PATCH /my-image */
export async function updatePhoto({ linkPhoto }: UpdatePhotoInput): Promise<void> {
  await authedRequest((api) => api.patch("/my-image", { linkPhoto }));
}
