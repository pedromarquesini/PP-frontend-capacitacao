import { Suspense } from "react";
import { PatternBackground } from "@/components/layout/pattern-background";
import { Sidebar } from "@/components/layout/sidebar";
import { SidebarUser, SidebarUserSkeleton } from "@/components/layout/sidebar-user";
import { getSessionUserId } from "@/lib/session";
import { getUserInfo } from "@/services/user.service";

/** Layout das rotas autenticadas. O proxy garante que só chega aqui quem tem sessão. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="isolate min-h-screen">
      <PatternBackground variant="black" />
      <Sidebar
        user={
          <Suspense fallback={<SidebarUserSkeleton />}>
            <CurrentUser />
          </Suspense>
        }
      />
      <main className="p-4 sm:p-8 lg:ml-28">
        <div className="mx-auto max-w-4xl rounded-3xl bg-white p-5 shadow-sm sm:p-8">{children}</div>
      </main>
    </div>
  );
}

/** Fica em <Suspense> para a busca do perfil não atrasar a página. Se falhar, mostra o nome e o avatar padrão. */
async function CurrentUser() {
  const userId = await getSessionUserId();
  const profile = userId ? await getUserInfo(userId) : null;
  return <SidebarUser name={profile?.displayName ?? null} avatarUrl={profile?.avatarUrl ?? null} />;
}
