import { Avatar } from "@/components/ui/avatar";

/** Foto e nome do usuário logado, no rodapé da barra lateral. Na barra estreita só cabe o primeiro nome. */
export function SidebarUser({ name, avatarUrl }: { name: string | null; avatarUrl: string | null }) {
  const shownName = name ?? "Membro da CT";
  const shortName = name ? name.split(" ")[0] : shownName;

  return (
    <div title={shownName} className="flex items-center gap-3 lg:flex-col lg:gap-1">
      {/* O nome já está ao lado: a foto não precisa ser lida de novo. */}
      <span aria-hidden className="shrink-0">
        <Avatar name={shownName} src={avatarUrl} fallback={name ? "initial" : "icon"} />
      </span>
      <span className="min-w-0 truncate font-bold lg:hidden">{shownName}</span>
      <span className="hidden max-w-full truncate text-xs font-bold lg:block">{shortName}</span>
    </div>
  );
}

export function SidebarUserSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse items-center gap-3 lg:flex-col lg:gap-1.5 motion-reduce:animate-none">
      <div className="size-10 rounded-full bg-ct-gray" />
      <div className="h-4 w-32 rounded lg:h-3 lg:w-12 bg-ct-gray" />
    </div>
  );
}
