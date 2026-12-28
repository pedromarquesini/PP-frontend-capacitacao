const UNITS = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;

const formatter = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

/**
 * "há 5 minutos", "ontem"... Depende do relógio: use só em conteúdo renderizado
 * no navegador, para servidor e cliente não divergirem na hidratação.
 */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return formatter.format(-Math.floor(seconds / size), unit);
  }
  return "agora";
}
