/** Schema `Comment` do Swagger (GET e POST /post/:postId/comments). */
export type CommentDTO = {
  id: string;
  postId: string;
  userId: string;
  text: string;
  /** ISO 8601. */
  createdAt: string;
};

/** Comentário usado pela interface (não usa o nome `Comment` para não confundir com o do DOM). */
export type PostComment = {
  id: string;
  authorId: string;
  /** `null` quando o perfil do autor não foi encontrado. */
  author: { name: string | null; avatarUrl: string | null } | null;
  text: string;
  /** ISO 8601. */
  createdAt: string;
};

/** Uma página de comentários. A API não informa o total: há mais se a página veio cheia. */
export type CommentPage = {
  comments: PostComment[];
  hasMore: boolean;
};
