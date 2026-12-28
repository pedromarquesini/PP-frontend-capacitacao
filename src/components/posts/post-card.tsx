import type { ReactNode } from "react";
import { PiImage } from "react-icons/pi";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

type PostCardProps = {
  author: { name: string; avatarUrl: string | null };
  /** Sem foto, o corpo mostra um espaço reservado. */
  imageUrl: string | null;
  /** Texto do espaço reservado. */
  imagePlaceholder?: string;
  /** Descrição da foto para leitores de tela. */
  imageAlt: string;
  caption: string;
  /** Área de comentários, abaixo da legenda. */
  comments?: ReactNode;
};

/** Post no estilo do Instagram: autor no topo, foto no corpo e legenda no rodapé. */
export function PostCard({ author, imageUrl, imagePlaceholder, imageAlt, caption, comments }: PostCardProps) {
  return (
    <article className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-black/10 bg-white">
      <header className="flex items-center gap-3 p-3">
        <Avatar name={author.name} src={author.avatarUrl} />
        <span className="min-w-0 truncate font-bold">{author.name}</span>
      </header>

      <PostImage src={imageUrl} alt={imageAlt} placeholder={imagePlaceholder} />

      <footer className="p-4">
        <p className="leading-relaxed break-words whitespace-pre-wrap">
          <span className="font-bold">{author.name}</span> {caption}
        </p>
        {comments}
      </footer>
    </article>
  );
}

/** Foto quadrada do post, com espaço reservado quando não há foto. */
export function PostImage({
  src,
  alt,
  placeholder = "Post sem foto",
  className,
}: {
  src: string | null;
  alt: string;
  placeholder?: string;
  className?: string;
}) {
  if (src) {
    // <img> em vez de next/image: a foto é um link externo qualquer (domínio desconhecido).
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={cn("aspect-square w-full bg-ct-gray object-cover", className)} />;
  }

  return (
    <div className={cn("flex aspect-square w-full flex-col items-center justify-center gap-2 bg-ct-gray text-ct-black/60", className)}>
      <PiImage aria-hidden className="text-5xl" />
      <p className="text-sm">{placeholder}</p>
    </div>
  );
}
