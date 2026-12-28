"use client";

import { useState, useTransition } from "react";
import { PiTrash } from "react-icons/pi";
import { deleteCommentAction } from "@/actions/comments";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/cn";

type DeleteCommentButtonProps = { postId: string; commentId: string; onDeleted: () => void };

/** Apagar em dois cliques: o primeiro pede confirmação. */
export function DeleteCommentButton({ postId, commentId, onDeleted }: DeleteCommentButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteCommentAction(postId, commentId);
      if (result.ok) {
        onDeleted();
        return;
      }
      setError(result.message);
      setConfirming(false);
    });
  }

  if (confirming) {
    return (
      <div role="group" aria-label="Apagar este comentário?" className="mt-3 flex w-full flex-wrap items-center justify-end gap-1">
        <span className="w-full text-sm font-semibold">Apagar este comentário?</span>
        {/* O botão da lixeira some ao confirmar: o foco vai para a opção segura. */}
        <Button variant="ghost" size="sm" autoFocus onClick={() => setConfirming(false)} disabled={pending}>
          Cancelar
        </Button>
        <Button variant="danger" size="sm" onClick={handleDelete} disabled={pending} aria-busy={pending}>
          {pending ? <Spinner /> : "Apagar"}
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("-my-1.5 -mr-2 flex items-center justify-end gap-2", error && "w-full")}>
      {error && (
        <p role="alert" className="mr-auto text-xs text-danger">
          {error}
        </p>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
        aria-label="Apagar comentário"
        title="Apagar comentário"
        className="px-2 text-lg text-danger hover:bg-danger/10"
      >
        <PiTrash aria-hidden />
      </Button>
    </div>
  );
}
