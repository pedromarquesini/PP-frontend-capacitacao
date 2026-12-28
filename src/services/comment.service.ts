import "server-only";
import type { CreateCommentInput } from "@/schemas/comment";
import type { CommentDTO, CommentPage, PostComment } from "@/types/comment";
import { authedRequest } from "./http";
import { toPostComment } from "./mappers";
import { getUsersInfo } from "./user.service";

export const COMMENT_PAGE_SIZE = 20;

/**
 * GET /post/:postId/comments?limit&offset → 200 Comment[] (mais recentes primeiro, sem total).
 * Erros: 404 (post não existe).
 */
export async function getComments(
  postId: string,
  { limit = COMMENT_PAGE_SIZE, offset = 0 }: { limit?: number; offset?: number } = {},
): Promise<CommentPage> {
  const data = await authedRequest((api) =>
    api.get<CommentDTO[]>(`/post/${postId}/comments`, { params: { limit, offset } }).then((res) => res.data),
  );
  return { comments: await withAuthors(data), hasMore: data.length === limit };
}

/** POST /post/:postId/comments { text } → 201 Comment. Erros: 400 (texto inválido), 404 (post não existe). */
export async function createComment(postId: string, { text }: CreateCommentInput): Promise<PostComment> {
  const data = await authedRequest((api) =>
    api.post<CommentDTO>(`/post/${postId}/comments`, { text }).then((res) => res.data),
  );
  const [comment] = await withAuthors([data]);
  return comment;
}

/** DELETE /post/:postId/comments/:id → 204. Erros: 403 (não é o autor), 404 (comentário não existe). */
export async function deleteComment(postId: string, commentId: string): Promise<void> {
  await authedRequest((api) => api.delete(`/post/${postId}/comments/${commentId}`));
}

/** Junta nome e foto dos autores; quem não for encontrado fica com `author: null`. */
async function withAuthors(comments: CommentDTO[]): Promise<PostComment[]> {
  const authors = await getUsersInfo(comments.map((comment) => comment.userId));
  return comments.map((comment) => toPostComment(comment, authors.get(comment.userId)));
}
