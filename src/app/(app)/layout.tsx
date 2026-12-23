import { Sidebar } from "@/components/layout/sidebar";

/** Layout das rotas autenticadas. O proxy garante que só chega aqui quem tem sessão. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="p-4 sm:p-8 lg:ml-72">
        <div className="mx-auto max-w-4xl rounded-3xl bg-white p-5 shadow-sm sm:p-8">{children}</div>
      </main>
    </div>
  );
}
