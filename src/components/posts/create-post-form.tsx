"use client";

import { useActionState, useEffect, useRef, useState, type DragEvent } from "react";
import { PiImage, PiPaperPlaneTilt, PiTrash, PiUploadSimple } from "react-icons/pi";
import { createPostAction } from "@/actions/posts";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/cn";
import { type FormState, initialFormState } from "@/lib/form-state";
import { POST_CAPTION_MAX_LENGTH, POST_IMAGE_TYPES, postImageSchema } from "@/schemas/post";

type CreatePostField = "caption" | "image";
type SelectedImage = { file: File; previewUrl: string };

export function CreatePostForm() {
  const [state, formAction] = useActionState(createPostAction, initialFormState);

  // Após publicar, `resetKey` muda e o React recria o formulário vazio (sem a foto).
  return <PostForm key={state.resetKey ?? "form"} state={state} formAction={formAction} />;
}

function PostForm({ state, formAction }: { state: FormState<CreatePostField>; formAction: (data: FormData) => void }) {
  const [image, setImage] = useState<SelectedImage | null>(null);
  const [imageError, setImageError] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Libera a URL temporária da prévia quando a foto muda ou o formulário sai da tela.
  useEffect(() => () => (image ? URL.revokeObjectURL(image.previewUrl) : undefined), [image]);

  function selectFile(file: File | undefined) {
    if (!file) return;
    const parsed = postImageSchema.safeParse(file);
    if (!parsed.success) {
      setImageError(parsed.error.issues[0].message);
      return;
    }
    setImageError(undefined);
    setImage({ file, previewUrl: URL.createObjectURL(file) });
  }

  function removeImage() {
    setImage(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  // A foto fica no estado do componente (não no <input>), para sobreviver ao
  // reset que o React faz no formulário depois de cada envio.
  function submit(formData: FormData) {
    if (image) formData.set("image", image.file);
    formAction(formData);
  }

  const shownImageError = imageError ?? (image ? undefined : state.fieldErrors?.image?.[0]);

  return (
    <form action={submit} noValidate className="flex flex-col gap-6">
      <FormMessage state={state} />

      <div className="flex flex-col gap-1">
        <span id="post-image-label" className="text-sm font-semibold text-ct-black/70">
          Foto
        </span>
        <input
          ref={inputRef}
          id="post-image"
          type="file"
          accept={POST_IMAGE_TYPES.join(",")}
          aria-labelledby="post-image-label"
          aria-invalid={Boolean(shownImageError)}
          aria-describedby={shownImageError ? "post-image-error" : "post-image-hint"}
          onChange={(event) => selectFile(event.target.files?.[0])}
          className="peer sr-only"
        />

        {image ? (
          <div className="flex flex-col gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:), não passa pelo next/image */}
            <img
              src={image.previewUrl}
              alt="Prévia da foto do post"
              className="aspect-square w-full max-w-lg self-center rounded-2xl bg-ct-gray object-cover"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm text-ct-black/60">
                {image.file.name} · {formatSize(image.file.size)}
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
                  <PiImage aria-hidden /> Trocar foto
                </Button>
                <Button variant="ghost" size="sm" onClick={removeImage}>
                  <PiTrash aria-hidden /> Remover
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <label
            htmlFor="post-image"
            onDragOver={(event) => event.preventDefault()}
            onDragEnter={() => setDragging(true)}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 text-center transition sm:min-h-40 sm:gap-2",
              "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ct-orange",
              dragging ? "border-ct-orange bg-ct-orange-soft" : "border-ct-orange/50 hover:bg-ct-orange-soft/50",
              shownImageError && !dragging && "border-danger",
            )}
          >
            <PiUploadSimple aria-hidden className="text-3xl text-ct-orange sm:text-4xl" />
            <span className="text-sm font-semibold sm:text-base">{dragging ? "Solte a foto aqui" : "Arraste uma foto ou clique para escolher"}</span>
            <span id="post-image-hint" className="text-xs text-ct-black/60 sm:text-sm">
              PNG, JPEG ou WebP, até 5 MB
            </span>
          </label>
        )}

        {shownImageError && (
          <p id="post-image-error" className="text-sm text-danger">
            {shownImageError}
          </p>
        )}
      </div>

      <Field
        multiline
        label="Legenda"
        name="caption"
        placeholder="Escreva uma legenda..."
        maxLength={POST_CAPTION_MAX_LENGTH}
        defaultValue={state.values?.caption}
        errors={state.fieldErrors?.caption}
      />

      <SubmitButton size="lg" pendingLabel="Publicando..." className="self-end">
        <PiPaperPlaneTilt aria-hidden /> Publicar
      </SubmitButton>
    </form>
  );
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
