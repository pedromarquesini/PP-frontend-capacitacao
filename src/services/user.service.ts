import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { getApiErrorStatus } from "@/lib/errors";
import { getSessionUserId } from "@/lib/session";
import type { UpdateBioInput, UpdateNameInput, UpdatePhotoInput } from "@/schemas/profile";
import type { PublicProfileDTO, UserProfile } from "@/types/user";
import { authedRequest } from "./http";
import { toUserProfile } from "./mappers";

/**
 * GET /user-info/:id → 200 PublicProfile. Erros: 404 (perfil não existe), 503 (armazenamento fora do ar).
 *
 * `cache` evita repetir a busca do mesmo usuário em uma renderização (menu, posts,
 * comentários). Não guarde por mais tempo: a URL da foto expira em 15 minutos.
 */
const fetchUserInfo = cache(async (userId: string): Promise<UserProfile> => {
  const data = await authedRequest((api) => api.get<PublicProfileDTO>(`/user-info/${userId}`).then((res) => res.data));
  return toUserProfile(data);
});

/**
 * Perfil do autor de um post ou comentário. Devolve `null` se ele não existir ou não
 * puder ser carregado: nome e foto são um complemento e não podem derrubar a tela.
 */
export async function getUserInfo(userId: string): Promise<UserProfile | null> {
  try {
    return await fetchUserInfo(userId);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/** Perfis dos ids informados, com uma requisição por usuário distinto. Quem não for encontrado fica de fora. */
export async function getUsersInfo(userIds: string[]): Promise<Map<string, UserProfile>> {
  const profiles = await Promise.all([...new Set(userIds)].map(getUserInfo));
  return new Map(profiles.filter((profile) => profile !== null).map((profile) => [profile.userId, profile]));
}

/**
 * Perfil do usuário logado (id no `sub` do token), ou `null` se não existir. As outras
 * falhas são lançadas: a tela de edição não pode confundir "não carregou" com "vazio".
 */
export async function getMyProfile(): Promise<UserProfile | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;

  try {
    return await fetchUserInfo(userId);
  } catch (error) {
    unstable_rethrow(error);
    if (getApiErrorStatus(error) === 404) return null;
    throw error;
  }
}

/** PATCH /user (JSON { displayName }) → 204. Erros: 400, 404 (perfil). */
export async function updateName({ displayName }: UpdateNameInput): Promise<void> {
  await authedRequest((api) => api.patch("/user", { displayName }));
}

/** PATCH /user (JSON { bio }) → 204. `null` limpa a biografia. Erros: 400, 404 (perfil). */
export async function updateBio({ bio }: UpdateBioInput): Promise<void> {
  await authedRequest((api) => api.patch("/user", { bio }));
}

/**
 * PATCH /user (multipart/form-data só com `image`) → 204. O backend recusa
 * qualquer campo de texto, por isso o FormData é montado aqui.
 * Erros: 400 (imagem inválida), 404 (perfil), 413 (> 5 MiB), 503 (armazenamento fora do ar).
 */
export async function updatePhoto({ image }: UpdatePhotoInput): Promise<void> {
  const body = new FormData();
  body.set("image", image, image.name);

  await authedRequest((api) => api.patch("/user", body));
}
