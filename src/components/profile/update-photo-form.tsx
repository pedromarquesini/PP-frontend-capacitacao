"use client";

import { useActionState, useEffect, useRef, useState, type DragEvent } from "react";
import { PiCheckCircle, PiUploadSimple } from "react-icons/pi";
import { updatePhotoAction } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/cn";
import { type FormState, initialFormState } from "@/lib/form-state";
import { POST_IMAGE_TYPES } from "@/schemas/post";
import { updatePhotoSchema } from "@/schemas/profile";
import { usePhotoPreview } from "./photo-preview";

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

  const inputRef = useRef<HTMLInputElement>(null);
  const { setPreviewUrl } = usePhotoPreview();

  // Mostra a foto escolhida no avatar do topo. Quando ela muda ou o formulário sai da
  // tela (inclusive após salvar), a prévia some e a URL temporária é liberada.
  useEffect(() => {
    if (!image) return;
    setPreviewUrl(image.previewUrl);
    return () => {
      setPreviewUrl(null);
      URL.revokeObjectURL(image.previewUrl);
    };
  }, [image, setPreviewUrl]);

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

  function discardImage() {
    setImage(null);
    setImageError(undefined);
    if (inputRef.current) {
      inputRef.current.value = ""; // permite escolher o mesmo arquivo de novo
      inputRef.current.focus();
    }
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
      {/* flex-1: no desktop, o campo acompanha a altura da coluna de nome e biografia. */}
      <div className="flex flex-1 flex-col gap-1">
        <span id="profile-photo-label" className="text-sm font-semibold text-ct-black/70">
          Foto de perfil
        </span>
        <input
          ref={inputRef}
          id="profile-photo"
          type="file"
          accept={POST_IMAGE_TYPES.join(",")}
          aria-labelledby="profile-photo-label"
          aria-invalid={Boolean(shownError)}
          aria-describedby={shownError ? "profile-photo-error" : undefined}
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
            "flex min-h-32 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 text-center transition sm:min-h-40 sm:gap-2",
            "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ct-orange",
            dragging ? "border-ct-orange bg-ct-orange-soft" : "border-ct-orange/50 hover:bg-ct-orange-soft/50",
            shownError && !dragging && "border-danger",
          )}
        >
          {image ? (
            <>
              <PiCheckCircle aria-hidden className="text-3xl text-ct-orange sm:text-4xl" />
              <span className="max-w-full truncate text-sm text-ct-black/60">{image.file.name}</span>
            </>
          ) : (
            <PiUploadSimple aria-hidden className="text-3xl text-ct-orange sm:text-4xl" />
          )}
          <span className="text-sm font-semibold sm:text-base">
            {dragging ? "Solte a foto aqui" : image ? "Clique para trocar a foto" : "Arraste uma foto ou clique para escolher"}
          </span>
        </label>
        {shownError && (
          <p id="profile-photo-error" className="text-sm text-danger">
            {shownError}
          </p>
        )}
      </div>
      <FormMessage state={state} />
      <div className="flex flex-wrap justify-center gap-2">
        {image && (
          <Button variant="ghost" onClick={discardImage}>
            Cancelar
          </Button>
        )}
        <SubmitButton variant="secondary" pendingLabel="Enviando...">
          Alterar foto
        </SubmitButton>
      </div>
    </form>
  );
}
