import "server-only";
import { cache } from "react";
import { getSessionUserId } from "@/lib/session";
import type { UpdateBioInput, UpdateNameInput, UpdatePhotoInput } from "@/schemas/profile";
import type { PublicProfileDTO, UserProfile } from "@/types/user";
import { authedRequest } from "./http";
import { toUserProfile } from "./mappers";

const PROFILE_SEARCH_TERMS = ["a", "e", "o", "i", "u"];
const PROFILE_SEARCH_LIMIT = 100;
const PROFILE_SEARCH_MAX_REQUESTS = 10;

/** GET /profiles?search&limit&offset → 200 PublicProfile[] (trecho do nome, sem diferenciar maiúsculas). */
async function searchProfiles(search: string, offset: number): Promise<PublicProfileDTO[]> {
  return authedRequest((api) =>
    api
      .get<PublicProfileDTO[]>("/profiles", { params: { search, limit: PROFILE_SEARCH_LIMIT, offset } })
      .then((res) => res.data),
  );
}

/**
 * Perfis por `userId`, para mostrar nome e foto de quem comentou: o backend só
 * envia o id do autor e não tem busca por id. Mesmo contorno e mesmas limitações
 * de `getMyProfile`, mas com as buscas em paralelo, porque precisa de todos.
 *
 * `cache` reaproveita o resultado entre os posts de uma mesma renderização. Não
 * guarde por mais tempo: as URLs das fotos expiram em 15 minutos.
 */
export const getProfileDirectory = cache(async (): Promise<Map<string, UserProfile>> => {
  const maxPages = PROFILE_SEARCH_MAX_REQUESTS / PROFILE_SEARCH_TERMS.length;
  const directory = new Map<string, UserProfile>();

  await Promise.all(
    PROFILE_SEARCH_TERMS.map(async (search) => {
      for (let page = 0; page < maxPages; page += 1) {
        const data = await searchProfiles(search, page * PROFILE_SEARCH_LIMIT);
        for (const profile of data) directory.set(profile.userId, toUserProfile(profile));
        if (data.length < PROFILE_SEARCH_LIMIT) break;
      }
    }),
  );
  return directory;
});

/**
 * Perfil do usuário logado, ou `null` se não for encontrado.
 *
 * O backend não tem GET /me nem filtro por userId, então percorremos as buscas
 * por nome até achar o `sub` do token. Limitação: nomes sem
 * nenhuma vogal simples, ou além do teto de requisições, não são encontrados.
 * Troque por uma chamada direta se o backend passar a oferecer essa rota.
 */
export async function getMyProfile(): Promise<UserProfile | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;

  let requests = 0;
  for (const search of PROFILE_SEARCH_TERMS) {
    for (let offset = 0; requests < PROFILE_SEARCH_MAX_REQUESTS; offset += PROFILE_SEARCH_LIMIT) {
      requests += 1;
      const data = await searchProfiles(search, offset);
      const mine = data.find((profile) => profile.userId === userId);
      if (mine) return toUserProfile(mine);
      if (data.length < PROFILE_SEARCH_LIMIT) break;
    }
  }
  return null;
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
