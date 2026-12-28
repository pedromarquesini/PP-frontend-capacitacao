"use client";

import { useActionState, useEffect, useState, type DragEvent } from "react";
import { PiUploadSimple } from "react-icons/pi";
import { updatePhotoAction } from "@/actions/profile";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/cn";
import { type FormState, initialFormState } from "@/lib/form-state";
import { POST_IMAGE_TYPES } from "@/schemas/post";
import { updatePhotoSchema } from "@/schemas/profile";

type SelectedImage = { file: File; previewUrl: string };

export function UpdatePhotoForm() {
  const [state, formAction] = useActionState(updatePhotoAction, initialFormState);

  // Após salvar, `resetKey` muda e o React recria o formulário sem a prévia.
  return <PhotoForm key={state.resetKey ?? "form"} state={state} formAction={formAction} />;
}

function PhotoForm({ state, formAction }: { state: FormState<"image">; formAction: (data: FormData) => void }) {
  const [image, setImage] = useState<SelectedImage | null>(null);
  const [imageError, setImageError] = useState<string>();
  const [dragging, setDragging] = useState(false);

  // Libera a URL temporária da prévia quando a foto muda ou o formulário sai da tela.
  useEffect(() => () => (image ? URL.revokeObjectURL(image.previewUrl) : undefined), [image]);

  function selectFile(file: File | undefined) {
    if (!file) return;
    const parsed = updatePhotoSchema.safeParse({ image: file });
    if (!parsed.success) {
      setImageError(parsed.error.issues[0].message);
      return;
    }
    setImageError(undefined);
    setImage({ file, previewUrl: URL.createObjectURL(file) });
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

  const shownError = imageError ?? state.fieldErrors?.image?.[0];

  return (
    <form action={submit} noValidate className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <span id="profile-photo-label" className="text-sm font-semibold text-ct-black/70">
          Foto de perfil
        </span>
        <input
          id="profile-photo"
          type="file"
          accept={POST_IMAGE_TYPES.join(",")}
          aria-labelledby="profile-photo-label"
          aria-invalid={Boolean(shownError)}
          aria-describedby={shownError ? "profile-photo-error" : "profile-photo-hint"}
          onChange={(event) => selectFile(event.target.files?.[0])}
          className="peer sr-only"
        />
        <label
          htmlFor="profile-photo"
          onDragOver={(event) => event.preventDefault()}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 text-center transition sm:min-h-40 sm:gap-2",
            "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ct-orange",
            dragging ? "border-ct-orange bg-ct-orange-soft" : "border-ct-orange/50 hover:bg-ct-orange-soft/50",
            shownError && !dragging && "border-danger",
          )}
        >
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:), não passa pelo next/image */}
              <img src={image.previewUrl} alt="Prévia da foto de perfil" className="size-20 rounded-full sm:size-24 object-cover" />
              <span className="max-w-full truncate text-sm text-ct-black/60">{image.file.name}</span>
            </>
          ) : (
            <PiUploadSimple aria-hidden className="text-3xl text-ct-orange sm:text-4xl" />
          )}
          <span className="text-sm font-semibold sm:text-base">
            {dragging ? "Solte a foto aqui" : image ? "Clique para trocar a foto" : "Arraste uma foto ou clique para escolher"}
          </span>
          <span id="profile-photo-hint" className="text-xs text-ct-black/60 sm:text-sm">
            PNG, JPEG ou WebP, até 5 MB
          </span>
        </label>
        {shownError && (
          <p id="profile-photo-error" className="text-sm text-danger">
            {shownError}
          </p>
        )}
      </div>
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel="Enviando..." className="self-end">
        Alterar foto
      </SubmitButton>
    </form>
  );
}
