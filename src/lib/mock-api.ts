import "server-only";
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

/**
 * MODO DE DEMONSTRAÇÃO (MOCK_API=true no .env.local, só em desenvolvimento).
 *
 * Um "adapter" do Axios que responde no lugar do backend, com dados em memória.
 * Services, mappers e actions continuam exatamente iguais: só a rede é trocada.
 * Os dados voltam ao estado inicial quando o servidor do Next reinicia.
 *
 * Login: qualquer e-mail válido e senha com 6+ caracteres entram como o usuário demo.
 */

type MockUser = { id: string; username?: string; nome: string; email: string; bio?: string | null; fotoDePerfil: string | null };
type MockPost = { id: string; userId: string; description: string | null; imageUrl: string; createdAt: string };
type MockComment = { id: string; postId: string; userId: string; text: string; createdAt: string };
type MockDb = { users: MockUser[]; posts: MockPost[]; comments: MockComment[] };

const ME = "00000000-0000-4000-8000-000000000001";
const ANA = "00000000-0000-4000-8000-000000000002";
const BRUNO = "00000000-0000-4000-8000-000000000003";
/** O demo não guarda arquivos: toda foto vira esta imagem. */
const MOCK_IMAGE_URL = "/ct-Icon.png";

function seed(): MockDb {
  return {
    users: [
      { id: ME, nome: "Usuário Demo", email: "demo@ct.com", fotoDePerfil: null },
      { id: ANA, nome: "Ana Souza", email: "ana@ct.com", fotoDePerfil: null },
      { id: BRUNO, nome: "Bruno Lima", email: "bruno@ct.com", fotoDePerfil: null },
    ],
    // Do mais recente para o mais antigo, como na API.
    posts: [
      { userId: ANA, description: "Bem-vindo à Capacitação! Este é um post de exemplo do modo de demonstração." },
      { userId: ME, description: "Resumo do que fizemos nesta semana." },
      { userId: BRUNO, description: "Reunião de sexta remarcada para as 15h." },
      { userId: ME, description: null },
    ].map((post, index) => ({
      ...post,
      id: `10000000-0000-4000-8000-00000000000${index + 1}`,
      imageUrl: MOCK_IMAGE_URL,
      createdAt: new Date(Date.now() - index * 60_000).toISOString(),
    })),
    comments: [
      { userId: BRUNO, text: "Já marquei na agenda, nos vemos lá!" },
      { userId: ME, text: "Muito bom, valeu por organizar." },
      { userId: BRUNO, text: "Vai ter gravação para quem não puder ir?" },
      { userId: ANA, text: "Qualquer dúvida, é só chamar por aqui." },
    ].map((comment, index) => ({
      ...comment,
      id: `20000000-0000-4000-8000-00000000000${index + 1}`,
      postId: "10000000-0000-4000-8000-000000000001",
      createdAt: new Date(Date.now() - (index + 1) * 40 * 60_000).toISOString(),
    })),
  };
}

// Guardado no globalThis para sobreviver ao hot reload do `next dev`.
const store = globalThis as typeof globalThis & { __ctMockFeedDb?: MockDb };
const db = (store.__ctMockFeedDb ??= seed());

function fakeJwt(): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 2;
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: ME, exp })}.demo`;
}

const me = () => db.users.find((user) => user.id === ME)!;

const toProfile = (user: MockUser) => ({
  userId: user.id,
  username: user.username ?? user.email.split("@")[0],
  displayName: user.nome,
  bio: user.bio ?? null,
  avatarUrl: user.fotoDePerfil,
});

type Result = { status: number; data?: unknown };

function route(method: string, path: string, body: Record<string, string>, params: Record<string, unknown> = {}): Result {
  // POST /post → 201.
  if (method === "post" && path === "/post") {
    // No multipart o corpo traz o File de verdade, apesar do tipo de `body`.
    const image: unknown = body.image;
    if (!(image instanceof File) || image.size === 0) {
      return { status: 400, data: { statusCode: 400, message: "Send a PNG, JPEG or WebP image up to 5 MB", error: "Bad Request" } };
    }
    const description = typeof body.description === "string" ? body.description : null;
    const post: MockPost = {
      id: crypto.randomUUID(),
      userId: ME,
      description,
      imageUrl: MOCK_IMAGE_URL,
      createdAt: new Date().toISOString(),
    };
    db.posts.unshift(post);
    return { status: 201, data: post };
  }

  // GET /posts e /my-posts, do mais recente para o mais antigo.
  if (method === "get" && (path === "/posts" || path === "/my-posts")) {
    const posts = path === "/my-posts" ? db.posts.filter((post) => post.userId === ME) : db.posts;
    const limit = Number(params.limit ?? posts.length);
    const offset = Number(params.offset ?? 0);
    return { status: 200, data: posts.slice(offset, offset + limit) };
  }

  // GET /post/:id/comments → 200 (mais recentes primeiro) e POST { text } → 201.
  const commentsMatch = path.match(/^\/post\/([^/]+)\/comments$/);
  if ((method === "get" || method === "post") && commentsMatch) {
    const postId = commentsMatch[1];
    if (!db.posts.some((post) => post.id === postId)) {
      return { status: 404, data: { statusCode: 404, message: "Post not found", error: "Not Found" } };
    }
    if (method === "get") {
      const offset = Number(params.offset ?? 0);
      const comments = db.comments.filter((comment) => comment.postId === postId);
      return { status: 200, data: comments.slice(offset, offset + Number(params.limit ?? 20)) };
    }
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 500) {
      const message = "Comment must contain 1 to 500 valid characters";
      return { status: 400, data: { statusCode: 400, message, error: "Bad Request" } };
    }
    const comment: MockComment = { id: crypto.randomUUID(), postId, userId: ME, text, createdAt: new Date().toISOString() };
    db.comments.unshift(comment);
    return { status: 201, data: comment };
  }

  // DELETE /post/:id/comments/:commentId → 204, só para o autor (403).
  const commentMatch = path.match(/^\/post\/([^/]+)\/comments\/([^/]+)$/);
  if (method === "delete" && commentMatch) {
    const comment = db.comments.find((item) => item.postId === commentMatch[1] && item.id === commentMatch[2]);
    if (!comment) return { status: 404, data: { statusCode: 404, message: "Comment not found", error: "Not Found" } };
    if (comment.userId !== ME) {
      return { status: 403, data: { statusCode: 403, message: "Only the author can delete this comment", error: "Forbidden" } };
    }
    db.comments.splice(db.comments.indexOf(comment), 1);
    return { status: 204 };
  }

  // GET /user-info/:id → 200, perfil público pelo id do usuário.
  const userInfoMatch = path.match(/^\/user-info\/([^/]+)$/);
  if (method === "get" && userInfoMatch) {
    const user = db.users.find((item) => item.id === userInfoMatch[1]);
    if (!user) return { status: 404, data: { statusCode: 404, message: "Profile not found", error: "Not Found" } };
    return { status: 200, data: toProfile(user) };
  }

  // GET /profiles: por username exato ou por trecho do nome.
  if (method === "get" && path === "/profiles") {
    const search = typeof params.search === "string" ? params.search.toLowerCase() : undefined;
    const username = typeof params.username === "string" ? params.username : undefined;
    if ((search === undefined) === (username === undefined)) {
      return { status: 400, data: { statusCode: 400, message: "Provide either search or username", error: "Bad Request" } };
    }
    const limit = Number(params.limit ?? 20);
    const offset = Number(params.offset ?? 0);
    const profiles = db.users
      .map(toProfile)
      .filter((profile) =>
        search !== undefined ? profile.displayName.toLowerCase().includes(search) : profile.username === username,
      )
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
    return { status: 200, data: profiles.slice(offset, offset + limit) };
  }

  if (method === "post" && path === "/login") {
    if (String(body.password ?? "").length < 6) return { status: 401, data: { message: "Invalid email or password" } };
    return { status: 200, data: { accessToken: fakeJwt() } };
  }

  if (method === "post" && path === "/user") {
    if (db.users.some((user) => user.email === body.email)) {
      return { status: 409, data: { message: "Email is already in use" } };
    }
    if (db.users.some((user) => user.username === body.username)) {
      return { status: 409, data: { message: "Username is already in use" } };
    }
    db.users.push({
      id: crypto.randomUUID(),
      username: body.username,
      nome: body.displayName ?? body.username,
      email: body.email,
      fotoDePerfil: null,
    });
    return { status: 201 };
  }

  // PATCH /post/:id → 204 e DELETE /post/:id → 200, só para o autor (403).
  const postMatch = path.match(/^\/post\/([^/]+)$/);
  if ((method === "patch" || method === "delete") && postMatch) {
    const post = db.posts.find((item) => item.id === postMatch[1]);
    if (!post) return { status: 404, data: { statusCode: 404, message: "Post not found", error: "Not Found" } };
    if (post.userId !== ME) {
      return { status: 403, data: { statusCode: 403, message: "Only the author can change this post", error: "Forbidden" } };
    }
    if (method === "delete") {
      db.posts.splice(db.posts.indexOf(post), 1);
      db.comments = db.comments.filter((comment) => comment.postId !== post.id);
      return { status: 200 };
    }
    post.description = typeof body.description === "string" ? body.description : null;
    return { status: 204 };
  }

  // PATCH /user → 204: arquivo `image` (multipart) ou campos do perfil (JSON).
  if (method === "patch" && path === "/user") {
    const image: unknown = body.image;
    if (image instanceof File) {
      me().fotoDePerfil = MOCK_IMAGE_URL;
      return { status: 204 };
    }
    if (body.displayName === undefined && body.bio === undefined) {
      return {
        status: 400,
        data: { statusCode: 400, message: "Send at least one of username, displayName or bio", error: "Bad Request" },
      };
    }
    if (body.displayName !== undefined) me().nome = body.displayName;
    if (body.bio !== undefined) me().bio = body.bio;
    return { status: 204 };
  }

  return { status: 404, data: { message: `Rota não simulada: ${method.toUpperCase()} ${path}` } };
}

export const mockAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  const method = (config.method ?? "get").toLowerCase();
  const path = (config.url ?? "").split("?")[0];
  const body =
    config.data instanceof FormData
      ? Object.fromEntries(config.data)
      : typeof config.data === "string" && config.data
        ? JSON.parse(config.data)
        : (config.data ?? {});

  await new Promise((resolve) => setTimeout(resolve, 300)); // simula a latência da rede

  const { status, data = {} } = route(method, path, body, config.params ?? {});
  const response: AxiosResponse = { data, status, statusText: String(status), headers: {}, config };

  const isValid = config.validateStatus ? config.validateStatus(status) : status >= 200 && status < 300;
  if (!isValid) {
    throw new AxiosError(`Request failed with status code ${status}`, AxiosError.ERR_BAD_RESPONSE, config, null, response);
  }
  return response;
};
