/** Schema `Post` do Swagger (GET /posts, GET /my-posts, POST /post). */
export type PostDTO = {
  id: string;
  userId: string;
  description: string | null;
  /** URL assinada do R2: expira em 15 minutos, não guarde em cache. */
  imageUrl: string;
  /** ISO 8601. */
  createdAt: string;
};

/** Post usado pela interface. */
export type Post = {
  id: string;
  authorId: string;
  caption: string;
  imageUrl: string;
  /** ISO 8601 (string, para atravessar a fronteira servidor → cliente sem perder o tipo). */
  createdAt: string;
};

/** Uma página do feed. A API não informa o total: há mais se a página veio cheia. */
export type PostPage = {
  posts: Post[];
  hasNextPage: boolean;
};
