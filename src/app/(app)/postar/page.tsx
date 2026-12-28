import type { Metadata } from "next";
import { CreatePostForm } from "@/components/posts/create-post-form";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionUserId } from "@/lib/session";
import { getUserInfo } from "@/services/user.service";

export const metadata: Metadata = { title: "Postar" };

export default async function CreatePostPage() {
  // Nome e foto só ilustram a prévia: se a busca falhar, dá para postar do mesmo jeito.
  const userId = await getSessionUserId();
  const profile = userId ? await getUserInfo(userId) : null;

  return (
    <>
      <PageHeader title="Novo post" description="Escolha uma foto e escreva uma legenda." />
      <CreatePostForm author={{ name: profile?.displayName ?? "Membro da CT", avatarUrl: profile?.avatarUrl ?? null }} />
    </>
  );
}
