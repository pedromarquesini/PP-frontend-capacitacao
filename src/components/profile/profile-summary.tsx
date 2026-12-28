import { Avatar } from "@/components/ui/avatar";
import type { UserProfile } from "@/types/user";

const DEFAULT_NAME = "Membro da CT";

/** Foto e nome do usuário, com avatar e nome padrão quando não houver (ou o perfil não for encontrado). */
export function ProfileSummary({ profile }: { profile: UserProfile | null }) {
  const name = profile?.displayName ?? DEFAULT_NAME;

  return (
    <section aria-label="Dados do perfil" className="mb-10 flex flex-col items-center gap-4 text-center">
      <Avatar name={name} src={profile?.avatarUrl ?? null} size="lg" fallback="icon" />
      <h2 className="max-w-full text-2xl font-extrabold break-words">{name}</h2>
    </section>
  );
}
