import "server-only";
import axios from "axios";
import { env, isMockApi } from "./env";
import { mockAdapter } from "./mock-api";

/**
 * Instância do Axios usada pelos services. Roda apenas no servidor:
 * o token fica no cookie httpOnly e nunca chega ao JavaScript do navegador
 * (e o backend não precisa de CORS).
 */
export function createApi(token?: string) {
  return axios.create({
    baseURL: env.API_URL,
    // O backend fica no plano gratuito do Render e leva uns 30 s para acordar na primeira requisição.
    timeout: 60_000,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    // MOCK_API=true: as respostas vêm de dados em memória, sem chamar o backend.
    adapter: isMockApi ? mockAdapter : undefined,
  });
}
