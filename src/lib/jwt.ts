/**
 * Lê o `exp` de um JWT SEM verificar a assinatura.
 * Serve apenas para a experiência do usuário (redirecionar antes de uma
 * requisição falhar). Quem garante a segurança é o backend, que valida o token.
 */
export function getTokenExpiration(token: string): number | null {
  const exp = decodePayload(token)?.exp;
  return typeof exp === "number" ? exp : null;
}

/** Lê o `sub` (id do usuário) do JWT, também sem verificar a assinatura. */
export function getTokenSubject(token: string): string | null {
  const sub = decodePayload(token)?.sub;
  return typeof sub === "string" && sub ? sub : null;
}

function decodePayload(token: string): Record<string, unknown> | null {
  const [, payload] = token.split(".");
  if (!payload) return null;

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json: unknown = JSON.parse(atob(base64));
    return json && typeof json === "object" ? (json as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, now: number = Date.now()): boolean {
  const exp = getTokenExpiration(token);
  if (exp === null) return true;
  return exp * 1000 <= now;
}
