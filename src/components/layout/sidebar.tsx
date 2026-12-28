"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PiList, PiSignOut, PiX } from "react-icons/pi";
import { logoutAction } from "@/actions/auth";
import { cn } from "@/lib/cn";
import { NAV_ITEMS, isActivePath } from "./nav-items";

const navItemClass = cn(
  "flex items-center gap-3 rounded-xl px-4 py-3 text-lg font-semibold transition focus-visible:-outline-offset-2",
  "lg:flex-col lg:gap-0.5 lg:rounded-2xl lg:px-1 lg:py-2 lg:text-xs",
);

/**
 * Navegação principal. Em telas grandes é uma barra estreita que flutua na lateral,
 * centralizada na altura; no celular vira um cabeçalho com menu em gaveta. `user` é o rodapé, montado no servidor.
 */
export function Sidebar({ user }: { user: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Cabeçalho mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-white px-4 py-3 shadow-sm lg:hidden">
        <Link href="/feed" aria-label="Ir para o feed">
          <Image src="/ct-logo-preta.svg" alt="CT Junior" width={283} height={148} className="h-10 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          aria-expanded={open}
          aria-controls="menu-principal"
          className="rounded-lg p-2 text-3xl hover:bg-black/5"
        >
          <PiList />
        </button>
      </header>

      {/* Fundo escuro do menu mobile */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn("fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />

      <aside
        id="menu-principal"
        className={cn(
          "fixed inset-y-3 left-3 z-50 flex w-64 flex-col rounded-3xl bg-white p-5 shadow-xl transition-transform",
          "lg:inset-y-auto lg:top-1/2 lg:left-6 lg:max-h-[calc(100dvh-2rem)] lg:w-24 lg:translate-x-0 lg:-translate-y-1/2 lg:p-2 lg:py-5 lg:shadow-lg lg:shadow-black/5",
          open ? "translate-x-0" : "-translate-x-[calc(100%+3rem)]",
        )}
      >
        {/* O botão de fechar (só no celular) fica por cima, à direita, sem tirar a logo do centro. */}
        <div className="relative mb-8 flex lg:mb-4 items-center justify-center">
          <Image src="/ct-logo-preta.svg" alt="CT Junior" width={283} height={148} className="h-16 w-auto lg:hidden" />
          {/* A logo completa ficaria ilegível na barra estreita: entra só o símbolo. */}
          <Image src="/ct-Icon.png" alt="CT Junior" width={211} height={225} className="hidden h-11 w-auto lg:block" />
          <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" className="absolute right-0 rounded-lg p-2 text-2xl hover:bg-black/5 lg:hidden">
            <PiX />
          </button>
        </div>

        <nav aria-label="Principal" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  navItemClass,
                  active ? "bg-ct-orange-soft text-ct-orange" : "text-ct-black/80 hover:bg-black/5",
                )}
              >
                <Icon aria-hidden className="text-2xl" />
                {label}
              </Link>
            );
          })}
          <form action={logoutAction}>
            <button type="submit" className={cn(navItemClass, "w-full text-ct-black/80 hover:bg-danger/10 hover:text-danger")}>
              <PiSignOut aria-hidden className="text-2xl" />
              Sair
            </button>
          </form>
        </nav>

        <div className="mt-4 border-t border-black/10 pt-4 lg:mx-2 lg:mt-3 lg:pt-3">{user}</div>
      </aside>
    </>
  );
}
