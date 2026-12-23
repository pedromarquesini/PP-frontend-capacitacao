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

type MockUser = { id: string; username?: string; nome: string; email: string; fotoDePerfil: string | null };
type MockEmail = { id: string; titulo: string; content: string; fromId: string; toId: string; jaVisto: boolean };
type MockDb = { users: MockUser[]; emails: MockEmail[] };

const ME = "00000000-0000-4000-8000-000000000001";
const ANA = "00000000-0000-4000-8000-000000000002";
const BRUNO = "00000000-0000-4000-8000-000000000003";

function seed(): MockDb {
  return {
    users: [
      { id: ME, nome: "Usuário Demo", email: "demo@ct.com", fotoDePerfil: null },
      { id: ANA, nome: "Ana Souza", email: "ana@ct.com", fotoDePerfil: null },
      { id: BRUNO, nome: "Bruno Lima", email: "bruno@ct.com", fotoDePerfil: null },
    ],
    emails: [
      {
        id: "10000000-0000-4000-8000-000000000001",
        titulo: "Bem-vindo à Capacitação!",
        content: "Olá! Este é um e-mail de exemplo do modo de demonstração.\n\nNenhum backend foi chamado.",
        fromId: ANA,
        toId: ME,
        jaVisto: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000002",
        titulo: "Reunião de sexta",
        content: "A reunião foi remarcada para as 15h.",
        fromId: BRUNO,
        toId: ME,
        jaVisto: true,
      },
      {
        id: "10000000-0000-4000-8000-000000000003",
        titulo: "Relatório da semana",
        content: "Segue o resumo do que foi feito nesta semana.",
        fromId: ME,
        toId: ANA,
        jaVisto: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000004",
        titulo: "Re: Reunião de sexta",
        content: "Combinado, estarei lá.",
        fromId: ME,
        toId: BRUNO,
        jaVisto: true,
      },
    ],
  };
}

// Guardado no globalThis para sobreviver ao hot reload do `next dev`.
const store = globalThis as typeof globalThis & { __ctMockDb?: MockDb };
const db = (store.__ctMockDb ??= seed());

function fakeJwt(): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 2;
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: ME, exp })}.demo`;
}

const userById = (id: string) => db.users.find((user) => user.id === id);
const me = () => userById(ME)!;

type Result = { status: number; data?: unknown };

function route(method: string, path: string, body: Record<string, string>, params: Record<string, unknown> = {}): Result {
  // POST /post: a foto é aceita, mas o feed ainda não exibe fotos. A descrição vira um
  // "e-mail para si mesmo", para o post aparecer no Feed e em Editar.
  if (method === "post" && path === "/post") {
    // No multipart o corpo traz o File de verdade, apesar do tipo de `body`.
    const image: unknown = body.image;
    if (!(image instanceof File) || image.size === 0) {
      return { status: 400, data: { statusCode: 400, message: "Send a PNG, JPEG or WebP image up to 5 MB", error: "Bad Request" } };
    }
    const description = typeof body.description === "string" ? body.description : null;
    const id = crypto.randomUUID();
    db.emails.push({ id, titulo: (description ?? "Post").slice(0, 40), content: description ?? "", fromId: ME, toId: ME, jaVisto: false });
    return {
      status: 201,
      data: { id, userId: ME, description, imageUrl: "/ct-Icon.png", createdAt: new Date().toISOString() },
    };
  }

  // GET /posts e /my-posts: os "e-mails" do demo viram posts (mais recentes primeiro).
  if (method === "get" && (path === "/posts" || path === "/my-posts")) {
    const limit = Number(params.limit ?? db.emails.length);
    const offset = Number(params.offset ?? 0);
    const source = path === "/my-posts" ? db.emails.filter((email) => email.fromId === ME) : db.emails;
    const posts = [...source].reverse().map((email, index) => ({
      id: email.id,
      userId: email.fromId,
      description: email.content || null,
      imageUrl: "/ct-Icon.png",
      createdAt: new Date(Date.now() - index * 60_000).toISOString(),
    }));
    return { status: 200, data: posts.slice(offset, offset + limit) };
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
    const post = db.emails.find((email) => email.id === postMatch[1]);
    if (!post) return { status: 404, data: { statusCode: 404, message: "Post not found", error: "Not Found" } };
    if (post.fromId !== ME) {
      return { status: 403, data: { statusCode: 403, message: "Only the author can change this post", error: "Forbidden" } };
    }
    if (method === "delete") {
      db.emails.splice(db.emails.indexOf(post), 1);
      return { status: 200 };
    }
    post.content = typeof body.description === "string" ? body.description : "";
    return { status: 204 };
  }


  if (method === "patch" && path === "/my-name") {
    me().nome = body.nome;
    return { status: 200 };
  }

  if (method === "patch" && path === "/my-image") {
    me().fotoDePerfil = body.linkPhoto;
    return { status: 200 };
  }

  if (method === "get" && path === "/my-emails") {
    const emails = db.emails
      .filter((email) => email.toId === ME)
      .map((email) => ({
        email_id: email.id,
        titulo: email.titulo,
        enviado_por: userById(email.fromId)?.nome,
        jaVisto: email.jaVisto,
      }));
    return { status: 200, data: { emails: emails.reverse() } };
  }

  if (method === "get" && path === "/sent-emails") {
    const emails = db.emails
      .filter((email) => email.fromId === ME)
      .map((email) => ({
        email_id: email.id,
        titulo: email.titulo,
        enviado_para: userById(email.toId)?.nome,
        jaVisto: email.jaVisto,
      }));
    return { status: 200, data: { emails: emails.reverse() } };
  }

  if (method === "post" && path === "/email") {
    const recipient = db.users.find((user) => user.email === body.emailDeDestinatario);
    if (!recipient) return { status: 404, data: { message: "Destinatário não encontrado" } };
    db.emails.push({
      id: crypto.randomUUID(),
      titulo: body.title,
      content: body.content,
      fromId: ME,
      toId: recipient.id,
      jaVisto: false,
    });
    return { status: 201 };
  }

  const emailMatch = path.match(/^\/email\/([^/]+)$/);
  if (emailMatch) {
    const email = db.emails.find((item) => item.id === emailMatch[1]);
    if (!email || (email.toId !== ME && email.fromId !== ME)) {
      return { status: 404, data: { message: "E-mail não encontrado" } };
    }

    if (method === "get") {
      if (email.toId === ME) email.jaVisto = true;
      return {
        status: 200,
        data: { titulo: email.titulo, content: email.content, enviado_por: userById(email.fromId)?.email },
      };
    }

    if (method === "delete") {
      if (email.fromId !== ME) return { status: 401, data: { message: "Só o remetente pode apagar" } };
      if (email.jaVisto) return { status: 401, data: { message: "Este e-mail já foi visto e não pode ser apagado" } };
      db.emails.splice(db.emails.indexOf(email), 1);
      return { status: 200 };
    }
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
