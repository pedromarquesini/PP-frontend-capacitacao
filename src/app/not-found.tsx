import Link from "next/link";
import { DEFAULT_PRIVATE_ROUTE } from "@/lib/session-config";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-black text-ct-orange">404</p>
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      {/* Sem sessão, o proxy manda daqui para /login. */}
      <Link href={DEFAULT_PRIVATE_ROUTE} className="font-semibold text-ct-orange underline underline-offset-4">
        Voltar para o início
      </Link>
    </main>
  );
}
