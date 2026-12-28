"use client";

import { useState, useTransition } from "react";
import { PiChatCircle } from "react-icons/pi";
import { loadCommentsAction } from "@/actions/comments";
import { Button } from "@/components/ui/button";
import type { PostComment } from "@/types/comment";
import { CommentAvatar, commentAuthorName, CommentsDialog, type CommentsDialogMode, type CommentedPost } from "./comments-dialog";

const PREVIEW_SIZE = 2;

export type PostCommentsProps = {
  post: CommentedPost;
  /** Comentários mais recentes; `null` se não foi possível carregá-los. Mais de 2 indica que há outros para ler. */
  recent: PostComment[] | null;
  currentUserId: string | null;
};

/** Prévia dos comentários no card do feed e a janela com todos eles. */
export function PostComments({ post, recent, currentUserId }: PostCommentsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<CommentsDialogMode | null>(null);
  // Comentários obtidos nesta tela (páginas carregadas e os recém-publicados).
  const [fetched, setFetched] = useState<PostComment[]>([]);
  // Apagados nesta tela: saem na hora, sem esperar o feed ser atualizado.
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();

  const comments = mergeComments(recent ?? [], fetched).filter((comment) => !deletedIds.includes(comment.id));
  const preview = comments.slice(0, PREVIEW_SIZE);

  function load(offset: number) {
    setLoadError(null);
    startLoading(async () => {
      const result = await loadCommentsAction(post.id, offset);
      if (!result.ok) {
        setLoadError(result.message);
        return;
      }
      setFetched((current) => mergeComments(current, result.comments));
      setHasMore(result.hasMore);
    });
  }

  function open(nextMode: CommentsDialogMode) {
    setMode(nextMode);
    setIsOpen(true);
    load(0);
  }

  return (
    <section aria-label="Comentários" className="mt-3 flex flex-col gap-3 border-t border-black/10 pt-3">
      {preview.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {preview.map((comment) => (
            <li key={comment.id} className="flex items-start gap-2">
              <CommentAvatar comment={comment} />
              {/* leading-6: a primeira linha fica centralizada com a foto de 24 px. */}
              <p className="line-clamp-2 min-w-0 text-sm leading-6 break-words">
                <span className="font-bold">{commentAuthorName(comment, currentUserId)}</span> {comment.text}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ct-black/60">
          {recent ? "Nenhum comentário ainda." : "Não foi possível carregar os comentários."}
        </p>
      )}

      <div className="-mx-3 flex flex-wrap items-center gap-1">
        <Button variant="ghost" size="sm" onClick={() => open("write")}>
          <PiChatCircle aria-hidden className="text-xl text-ct-orange" /> Comentar
        </Button>
        {comments.length > PREVIEW_SIZE && (
          <Button variant="ghost" size="sm" onClick={() => open("read")} className="text-ct-black/70">
            Ver mais comentários
          </Button>
        )}
      </div>

      <CommentsDialog
        post={post}
        isOpen={isOpen}
        mode={mode}
        onClose={() => setIsOpen(false)}
        comments={comments}
        currentUserId={currentUserId}
        loading={loading}
        loadError={loadError}
        hasMore={hasMore}
        onLoadMore={() => load(comments.length)}
        onRetry={() => load(0)}
        onCreated={(comment) => setFetched((current) => mergeComments(current, [comment]))}
        onDeleted={(commentId) => setDeletedIds((current) => [...current, commentId])}
      />
    </section>
  );
}

/** Junta as listas sem repetir ids, na ordem do backend: mais recentes primeiro. */
function mergeComments(...lists: PostComment[][]): PostComment[] {
  const byId = new Map(lists.flat().map((comment) => [comment.id, comment]));
  return [...byId.values()].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || (a.id < b.id ? 1 : -1),
  );
}
