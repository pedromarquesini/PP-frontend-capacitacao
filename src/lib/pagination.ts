/** `?pagina=2` → página 1 (base 0). Valores ausentes ou inválidos voltam para a primeira página. */
export function parsePageParam(value: string | string[] | undefined): number {
  const page = Number(Array.isArray(value) ? value[0] : value);
  return Number.isSafeInteger(page) && page >= 1 ? page - 1 : 0;
}

/** Link para uma página (base 0) de uma listagem paginada por `?pagina=`. */
export function pageHref(basePath: string, page: number): string {
  return page <= 0 ? basePath : `${basePath}?pagina=${page + 1}`;
}
