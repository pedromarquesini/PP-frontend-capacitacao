import Link from "next/link";
import { PiArrowLeft, PiArrowRight } from "react-icons/pi";
import { pageHref } from "@/lib/pagination";

type PaginationNavProps = {
  basePath: string;
  /** Página atual, base 0. */
  page: number;
  hasNextPage: boolean;
  label: string;
};

const linkClass = "inline-flex items-center gap-2 font-semibold text-ct-orange hover:underline";

/** "Mais recentes" / "Mais antigos" para listagens paginadas por `?pagina=`. Some quando há uma página só. */
export function PaginationNav({ basePath, page, hasNextPage, label }: PaginationNavProps) {
  if (page === 0 && !hasNextPage) return null;

  return (
    <nav aria-label={label} className="mt-8 flex items-center justify-between gap-4">
      {page > 0 ? (
        <Link href={pageHref(basePath, page - 1)} className={linkClass}>
          <PiArrowLeft aria-hidden /> Mais recentes
        </Link>
      ) : (
        <span />
      )}
      {hasNextPage && (
        <Link href={pageHref(basePath, page + 1)} className={linkClass}>
          Mais antigos <PiArrowRight aria-hidden />
        </Link>
      )}
    </nav>
  );
}
