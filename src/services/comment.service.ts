import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { CreateCommentInput } from "@/schemas/comment";
import type { CommentDTO, CommentPage, PostComment } from "@/types/comment";
import { authedRequest } from "./http";
import { toPostComment } from "./mappers";
import { getProfileDirectory } from "./user.service";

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

/** Junta nome e foto dos autores. Se os perfis falharem, os comentários aparecem mesmo assim. */
async function withAuthors(comments: CommentDTO[]): Promise<PostComment[]> {
  if (comments.length === 0) return [];

  try {
    const profiles = await getProfileDirectory();
    return comments.map((comment) => toPostComment(comment, profiles.get(comment.userId)));
  } catch (error) {
    unstable_rethrow(error);
    return comments.map((comment) => toPostComment(comment));
  }
}
