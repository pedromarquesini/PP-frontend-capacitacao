import Image from "next/image";
import { PatternBackground } from "@/components/layout/pattern-background";

/** Layout das rotas públicas: o grupo (auth) não aparece na URL. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex isolate min-h-screen items-center justify-center px-4 py-10">
      <PatternBackground variant="orange" />
      <div className="w-full max-w-lg rounded-3xl bg-ct-black px-6 py-10 shadow-2xl sm:px-12 sm:py-14">
        <Image
          src="/ct-logo-branca.svg"
          alt="CT Junior"
          width={507}
          height={265}
          priority
          className="mx-auto mb-10 h-24 w-auto sm:h-28"
        />
        {children}
      </div>
    </main>
  );
}
