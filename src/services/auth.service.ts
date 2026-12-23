import "server-only";
import { createApi } from "@/lib/api";
import type { LoginInput, RegisterInput } from "@/schemas/auth";

/** POST /login { email, password } → 200 { accessToken } (401 se credenciais inválidas) */
export async function login({ email, senha }: LoginInput): Promise<string> {
  const { data } = await createApi().post<{ accessToken: string }>("/login", { email, password: senha });
  return data.accessToken;
}

/** POST /user { email, password, username, displayName? } → 201 { user, profile } (sem token) */
export async function register({ email, senha, username, displayName }: RegisterInput): Promise<void> {
  await createApi().post("/user", {
    email,
    password: senha,
    username,
    ...(displayName ? { displayName } : {}),
  });
}
