import type { Metadata } from "next";
import Link from "next/link";
import { PiImages } from "react-icons/pi";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getFeedPosts } from "@/services/email.service";

export const metadata: Metadata = { title: "Feed" };

/** Server Component: busca os dados direto no servidor, sem useEffect. */
export default async function FeedPage() {
  const posts = await getFeedPosts();

  return (
    <>
      <PageHeader title="Feed" />
      {posts.length === 0 ? (
        <EmptyState
          icon={<PiImages />}
          title="Nenhum post por aqui"
          description="Quando alguém publicar, o post aparece aqui."
          action={<Link href="/enviar" className="font-semibold text-ct-orange underline underline-offset-4">Criar um post</Link>}
        />
      ) : (
        <ul className="flex flex-col gap-8">
          {posts.map((post) => (
            <li key={post.id}>
              {/* A API ainda não envia foto de perfil nem foto do post. */}
              <PostCard
                author={{ name: post.authorName, avatarUrl: null }}
                imageUrl={null}
                imageAlt={post.title}
                caption={post.caption}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
