import type { Metadata } from "next";
import Link from "next/link";
import { PiImages } from "react-icons/pi";
import { UserPostCard } from "@/components/posts/user-post-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getUserPosts } from "@/services/email.service";

export const metadata: Metadata = { title: "Meus posts" };

export default async function UserPostsPage() {
  const posts = await getUserPosts();

  return (
    <>
      <PageHeader title="Meus posts" description="Edite a legenda dos seus posts. Posts ainda não vistos também podem ser apagados." />
      {posts.length === 0 ? (
        <EmptyState
          icon={<PiImages />}
          title="Você ainda não publicou nada"
          action={<Link href="/enviar" className="font-semibold text-ct-orange underline underline-offset-4">Criar o primeiro post</Link>}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {posts.map((post) => (
            <UserPostCard key={post.id} post={post} />
          ))}
        </ul>
      )}
    </>
  );
}
