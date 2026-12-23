"use client";

import { useActionState, useEffect, useRef } from "react";
import { PiFloppyDisk, PiPencilSimple, PiX } from "react-icons/pi";
import { updatePostAction } from "@/actions/posts";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/form-state";
import { POST_CAPTION_MAX_LENGTH } from "@/schemas/post";
import type { Post } from "@/types/post";
import { DeletePostButton } from "./delete-post-button";
import { PostImage } from "./post-card";

/** Card pequeno de um post do usuário, com botão que abre a janela de edição da legenda. */
export function UserPostCard({ post }: { post: Post }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(updatePostAction.bind(null, post.id), initialFormState);
  const titleId = `editar-post-${post.id}`;
  const imageAlt = post.caption ? `Foto do post: ${post.caption}` : "Foto do post";

  // Fecha a janela quando a legenda é salva.
  useEffect(() => {
    if (state.status === "success") dialogRef.current?.close();
  }, [state]);

  function cancel() {
    formRef.current?.reset(); // descarta o que foi digitado
    dialogRef.current?.close();
  }

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white">
      <PostImage src={post.imageUrl} alt={imageAlt} />
      {/* flex-1: empurra o botão para o pé do card, alinhando cards de legendas diferentes. */}
      <p className="line-clamp-2 flex-1 px-3 pt-3 text-sm break-words">{post.caption}</p>

      <div className="flex items-center gap-2 p-3">
        <Button variant="secondary" size="sm" className="flex-1" onClick={() => dialogRef.current?.showModal()}>
          <PiPencilSimple aria-hidden /> Editar
        </Button>
        <DeletePostButton postId={post.id} label={post.caption ? `o post "${post.caption.slice(0, 40)}"` : "o post"} />
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={cancel}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 id={titleId} className="text-xl font-extrabold">
              Editar post
            </h2>
            <Button variant="ghost" size="sm" onClick={cancel} aria-label="Fechar" className="text-xl">
              <PiX />
            </Button>
          </div>

          <div className="mx-auto w-40 overflow-hidden rounded-2xl">
            <PostImage src={post.imageUrl} alt={imageAlt} />
          </div>

          <form ref={formRef} action={formAction} noValidate className="flex flex-col gap-4">
            <FormMessage state={state.status === "error" ? state : initialFormState} />
            <Field
              multiline
              label="Descrição"
              name="caption"
              maxLength={POST_CAPTION_MAX_LENGTH}
              defaultValue={state.status === "error" ? state.values?.caption : post.caption}
              errors={state.fieldErrors?.caption}
              className="[&_textarea]:min-h-32"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={cancel}>
                Cancelar
              </Button>
              <SubmitButton pendingLabel="Salvando...">
                <PiFloppyDisk aria-hidden /> Salvar
              </SubmitButton>
            </div>
          </form>
        </div>
      </dialog>
    </li>
  );
}
