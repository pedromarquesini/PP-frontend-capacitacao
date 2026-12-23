import "server-only";
import { cookies } from "next/headers";
import { getTokenSubject } from "./jwt";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./session-config";

/** Lê o JWT salvo no cookie httpOnly. */
export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/**
 * Id do usuário logado, lido do `sub` do JWT (o backend não tem GET /me).
 * Serve só para a interface (ex.: "é meu post?"); quem autoriza é o backend.
 */
export async function getSessionUserId(): Promise<string | null> {
  const token = await getToken();
  return token ? getTokenSubject(token) : null;
}

/** Só pode ser chamada em Server Actions ou Route Handlers. */
export async function setToken(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // o JavaScript do navegador não consegue ler o token
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/** Só pode ser chamada em Server Actions ou Route Handlers. */
export async function clearToken() {
  (await cookies()).delete(SESSION_COOKIE);
}
