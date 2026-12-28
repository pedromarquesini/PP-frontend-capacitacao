"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";

type PhotoPreview = { previewUrl: string | null; setPreviewUrl: (url: string | null) => void };

const PhotoPreviewContext = createContext<PhotoPreview>({ previewUrl: null, setPreviewUrl: () => {} });

/** Liga o formulário de foto ao avatar do topo, que mostra a foto escolhida antes de salvar. */
export function PhotoPreviewProvider({ children }: { children: ReactNode }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  return <PhotoPreviewContext value={{ previewUrl, setPreviewUrl }}>{children}</PhotoPreviewContext>;
}

export function usePhotoPreview() {
  return useContext(PhotoPreviewContext);
}

/** Foto grande do perfil. Com uma foto escolhida e ainda não salva, mostra a prévia com um selo. */
export function ProfileAvatar({ name, src }: { name: string; src: string | null }) {
  const { previewUrl } = usePhotoPreview();

  return (
    <div className="relative">
      <Avatar name={name} src={previewUrl ?? src} size="lg" fallback="icon" />
      {previewUrl && (
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full border-2 border-white bg-ct-black px-3 py-0.5 text-sm font-bold text-white">
          Prévia
        </span>
      )}
    </div>
  );
}
