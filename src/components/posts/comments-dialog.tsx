"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { PiX } from "react-icons/pi";
import { createCommentAction, type CreateCommentState } from "@/actions/comments";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Spinner } from "@/components/ui/spinner";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/cn";
import { initialFormState } from "@/lib/form-state";
import { formatRelativeTime } from "@/lib/relative-time";
import { COMMENT_MAX_LENGTH } from "@/schemas/comment";
import type { PostComment } from "@/types/comment";
import { DeleteCommentButton } from "./delete-comment-button";

export type CommentedPost = { id: string; authorName: string; imageUrl: string; imageAlt: string; caption: string };

/** "write" abre com o cursor no campo; "read" abre na lista. */
export type CommentsDialogMode = "read" | "write";

type CommentsDialogProps = {
  post: CommentedPost;
  isOpen: boolean;
  /** `null` até a primeira abertura; depois o conteúdo fica montado, para não perder o rascunho ao fechar. */
  mode: CommentsDialogMode | null;
  onClose: () => void;
  comments: PostComment[];
  currentUserId: string | null;
  loading: boolean;
  loadError: string | null;
  hasMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  onCreated: (comment: PostComment) => void;
  onDeleted: (commentId: string) => void;
};

/** Janela do post: foto inteira de um lado, comentários do outro (empilhados no celular). */
export function CommentsDialog({ isOpen, mode, onClose, ...content }: CommentsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.showModal();
    if (mode === "write") fieldRef.current?.focus();
  }, [isOpen, mode]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // O conteúdo cobre a janela inteira: um clique no próprio <dialog> é no fundo escuro.
      onClick={(event) => event.target === event.currentTarget && dialogRef.current?.close()}
      className="m-auto h-dvh max-h-none w-full max-w-none overflow-hidden bg-white p-0 shadow-xl backdrop:bg-black/60 md:h-[min(85dvh,42rem)] md:w-[calc(100%-3rem)] md:max-w-5xl md:rounded-3xl"
    >
      {mode && (
        <DialogContent {...content} titleId={titleId} fieldRef={fieldRef} close={() => dialogRef.current?.close()} />
      )}
    </dialog>
  );
}

type DialogContentProps = Omit<CommentsDialogProps, "isOpen" | "mode" | "onClose"> & {
  titleId: string;
  fieldRef: React.RefObject<HTMLTextAreaElement | null>;
  close: () => void;
};

function DialogContent({
  post,
  comments,
  currentUserId,
  loading,
  loadError,
  hasMore,
  onLoadMore,
  onRetry,
  onCreated,
  onDeleted,
  titleId,
  fieldRef,
  close,
}: DialogContentProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [state, formAction] = useActionState(async (prev: CreateCommentState, formData: FormData) => {
    const next = await createCommentAction(post.id, prev, formData);
    if (next.comment) {
      onCreated(next.comment);
      listRef.current?.scrollTo?.({ top: 0 }); // o comentário novo entra no topo
    }
    return next;
  }, initialFormState as CreateCommentState);

  return (
    <div className="flex h-full flex-col md:flex-row">
      <div className="h-[30dvh] shrink-0 bg-ct-black md:h-full md:min-w-0 md:flex-1">
        {/* object-contain: no feed a foto é cortada em quadrado; aqui ela aparece inteira. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- URL assinada e temporária, de domínio externo */}
        <img src={post.imageUrl} alt={post.imageAlt} className="size-full object-contain" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:w-88 md:flex-none lg:w-96">
        <header className="flex items-center justify-between gap-4 border-b border-black/10 py-2 pr-2 pl-5">
          <h2 id={titleId} className="text-lg font-extrabold">
            Comentários
          </h2>
          <Button variant="ghost" size="sm" onClick={close} aria-label="Fechar" className="text-xl">
            <PiX aria-hidden />
          </Button>
        </header>

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {post.caption && (
            <p className="mb-5 text-sm leading-relaxed break-words whitespace-pre-wrap">
              <span className="font-bold">{post.authorName}</span> {post.caption}
            </p>
          )}

          {comments.length > 0 && (
            <ul className="flex flex-col gap-4">
              {comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  postId={post.id}
                  comment={comment}
                  currentUserId={currentUserId}
                  onDeleted={onDeleted}
                />
              ))}
            </ul>
          )}

          {comments.length === 0 && !loading && !loadError && (
            <p className="py-6 text-center text-sm text-ct-black/60">Nenhum comentário ainda. Escreva o primeiro.</p>
          )}

          <div className="mt-4 flex flex-col items-center gap-2 empty:hidden">
            {loadError && (
              <>
                <p role="alert" className="text-center text-sm text-danger">
                  {loadError}
                </p>
                <Button variant="ghost" size="sm" onClick={onRetry}>
                  Tentar novamente
                </Button>
              </>
            )}
            {loading && <Spinner className="text-ct-orange" />}
            {hasMore && !loading && !loadError && (
              <Button variant="ghost" size="sm" onClick={onLoadMore}>
                Carregar comentários mais antigos
              </Button>
            )}
          </div>
        </div>

        <form action={formAction} noValidate className="flex flex-col gap-3 border-t border-black/10 px-5 py-4">
          {state.status === "error" && !state.fieldErrors && <FormMessage state={state} />}
          <Field
            ref={fieldRef}
            multiline
            label="Seu comentário"
            name="text"
            placeholder="Escreva um comentário..."
            maxLength={COMMENT_MAX_LENGTH}
            defaultValue={state.status === "error" ? state.values?.text : ""}
            errors={state.fieldErrors?.text}
            className="[&_textarea]:h-12 [&_textarea]:min-h-0 [&_textarea]:resize-none"
          />
          <SubmitButton size="sm" pendingLabel="Publicando..." className="self-end">
            Comentar
          </SubmitButton>
          <p role="status" className="sr-only">
            {state.status === "success" ? state.message : ""}
          </p>
        </form>
      </div>
    </div>
  );
}

export function commentAuthorName(comment: PostComment, currentUserId: string | null) {
  return comment.authorId === currentUserId ? "Você" : (comment.author?.name ?? "Membro da CT");
}

/** Foto pequena do autor. Fica escondida dos leitores de tela porque o nome vem logo ao lado. */
export function CommentAvatar({ comment }: { comment: PostComment }) {
  const name = comment.author?.name;
  return (
    <span aria-hidden className="shrink-0">
      <Avatar name={name ?? ""} src={comment.author?.avatarUrl ?? null} size="xs" fallback={name ? "initial" : "icon"} />
    </span>
  );
}

/** O fundo laranja destaca os comentários do próprio usuário. */
function CommentItem({
  postId,
  comment,
  currentUserId,
  onDeleted,
}: Pick<CommentsDialogProps, "currentUserId" | "onDeleted"> & { postId: string; comment: PostComment }) {
  const isMine = comment.authorId === currentUserId;

  return (
    <li className={cn("rounded-2xl rounded-tl-sm px-4 py-3", isMine ? "bg-ct-orange-soft" : "bg-ct-gray")}>
      <div className="flex items-center gap-2 text-sm">
        <CommentAvatar comment={comment} />
        <span className="min-w-0 truncate font-bold">{commentAuthorName(comment, currentUserId)}</span>
        <time dateTime={comment.createdAt} className="ml-auto shrink-0 text-xs text-ct-black/60">
          {formatRelativeTime(comment.createdAt)}
        </time>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-wrap">{comment.text}</p>
      {isMine && (
        <DeleteCommentButton postId={postId} commentId={comment.id} onDeleted={() => onDeleted(comment.id)} />
      )}
    </li>
  );
}
