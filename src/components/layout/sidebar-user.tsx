import { Avatar } from "@/components/ui/avatar";

/** Foto e nome do usuário logado, no rodapé da barra lateral. */
export function SidebarUser({ name, avatarUrl }: { name: string | null; avatarUrl: string | null }) {
  const shownName = name ?? "Membro da CT";

  return (
    <div className="flex items-center gap-3">
      {/* O nome já está ao lado: a foto não precisa ser lida de novo. */}
      <span aria-hidden className="shrink-0">
        <Avatar name={shownName} src={avatarUrl} fallback={name ? "initial" : "icon"} />
      </span>
      <span className="min-w-0 truncate font-bold" title={shownName}>
        {shownName}
      </span>
    </div>
  );
}

export function SidebarUserSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse items-center gap-3 motion-reduce:animate-none">
      <div className="size-10 rounded-full bg-ct-gray" />
      <div className="h-4 w-32 rounded bg-ct-gray" />
    </div>
  );
}
