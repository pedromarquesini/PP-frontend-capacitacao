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
import { PostCard } from "./post-card";

type CreatePostField = "caption" | "image";
type SelectedImage = { file: File; previewUrl: string };
type Author = { name: string; avatarUrl: string | null };
type PostFormProps = { author: Author; state: FormState<CreatePostField>; formAction: (data: FormData) => void };

/** Formulário de novo post com a prévia do card do feed ao lado (abaixo dos campos, no celular). */
export function CreatePostForm({ author }: { author: Author }) {
  const [state, formAction] = useActionState(createPostAction, initialFormState);

  // Após publicar, `resetKey` muda e o React recria o formulário vazio (sem a foto).
  return <PostForm key={state.resetKey ?? "form"} author={author} state={state} formAction={formAction} />;
}

function PostForm({ author, state, formAction }: PostFormProps) {
  const [image, setImage] = useState<SelectedImage | null>(null);
  // Só alimenta a prévia: o valor enviado é o do próprio campo.
  const [caption, setCaption] = useState("");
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
    <form action={submit} noValidate className="grid gap-x-10 gap-y-6 md:grid-cols-2 md:grid-rows-[auto_auto_1fr]">
      <div className="empty:hidden md:col-span-2">
        <FormMessage state={state} />
      </div>

      <div className="flex min-w-0 flex-col gap-6 md:row-start-2">
        <div className="flex flex-col gap-1">
          <span id="post-image-label" className="text-sm font-semibold text-ct-black/70">
            Foto
          </span>
          <div className="relative flex flex-col items-center gap-3">
            <input
              ref={inputRef}
              id="post-image"
              type="file"
              accept={POST_IMAGE_TYPES.join(",")}
              aria-labelledby="post-image-label"
              aria-invalid={Boolean(shownImageError)}
              aria-describedby={shownImageError ? "post-image-error" : undefined}
              onChange={(event) => selectFile(event.target.files?.[0])}
              className="peer sr-only"
            />
            <label
              htmlFor="post-image"
              onDragOver={(event) => event.preventDefault()}
              onDragEnter={() => setDragging(true)}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "flex aspect-3/4 w-3/5 max-w-64 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 text-center transition",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ct-orange",
                image ? "border-transparent bg-ct-gray" : "border-dashed p-3",
                dragging ? "border-ct-orange bg-ct-orange-soft" : !image && "border-ct-orange/50 hover:bg-ct-orange-soft/50",
                shownImageError && !dragging && "border-danger",
              )}
            >
              {image ? (
                // Foto inteira (object-contain): a prévia ao lado mostra o corte quadrado do feed.
                // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:), não passa pelo next/image
                <img src={image.previewUrl} alt="" className="size-full object-contain" />
              ) : (
                <>
                  <PiUploadSimple aria-hidden className="text-3xl text-ct-orange" />
                  <span className="text-sm font-semibold">
                    {dragging ? "Solte a foto aqui" : "Arraste uma foto ou clique para escolher"}
                  </span>
                </>
              )}
            </label>

            {image && (
              <>
                <p className="flex max-w-full gap-2 text-sm text-ct-black/60">
                  <span className="truncate font-semibold text-ct-black">{image.file.name}</span>
                  <span className="shrink-0">{formatSize(image.file.size)}</span>
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
                    <PiImage aria-hidden /> Trocar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={removeImage}>
                    <PiTrash aria-hidden /> Remover
                  </Button>
                </div>
              </>
            )}
          </div>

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
          onChange={(event) => setCaption(event.target.value)}
          errors={state.fieldErrors?.caption}
          className="[&_textarea]:h-32 [&_textarea]:min-h-0 [&_textarea]:resize-none"
        />
      </div>

      <section aria-labelledby="post-preview-title" className="flex min-w-0 flex-col gap-1 md:col-start-2 md:row-span-2 md:row-start-2">
        <h2 id="post-preview-title" className="text-sm font-semibold text-ct-black/70">
          Como fica no feed
        </h2>
        <PostCard
          author={author}
          imageUrl={image?.previewUrl ?? null}
          imagePlaceholder="Sua foto aparece aqui"
          imageAlt="Prévia da foto do post"
          caption={caption.trim()}
        />
      </section>

      <SubmitButton size="lg" pendingLabel="Publicando..." className="self-start justify-self-end md:row-start-3">
        <PiPaperPlaneTilt aria-hidden /> Publicar
      </SubmitButton>
    </form>
  );
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
