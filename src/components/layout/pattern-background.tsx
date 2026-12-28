import { cn } from "@/lib/cn";

const variants = {
  orange: { color: "bg-ct-orange", pattern: "bg-[url(/bg-orange-ct.svg)] opacity-30" },
  black: { color: "bg-ct-black", pattern: "bg-[url(/bg-orange-black.svg)] opacity-40" },
} as const;

/**
 * Fundo da tela: cor sólida com os desenhos da CT repetidos, discretos e andando devagar.
 * É uma camada fixa, então não se move com a rolagem. O elemento pai precisa de `isolate`.
 *
 * O desenho sobra uma imagem (800x450) acima e à esquerda da tela, que é o quanto a
 * animação anda. Ao mudar esse tamanho, mude também `pattern-drift` em globals.css.
 */
export function PatternBackground({ variant }: { variant: keyof typeof variants }) {
  const { color, pattern } = variants[variant];

  return (
    <div aria-hidden className={cn("fixed inset-0 -z-10 overflow-hidden", color)}>
      <div
        className={cn(
          "absolute -top-[450px] right-0 bottom-0 -left-[800px] bg-size-[800px_450px] bg-repeat",
          "animate-pattern-drift will-change-transform motion-reduce:animate-none",
          pattern,
        )}
      />
    </div>
  );
}
