import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { PiCloudSlash, PiImages } from "react-icons/pi";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { getApiErrorStatus } from "@/lib/errors";
import { parsePageParam } from "@/lib/pagination";
import { getSessionUserId } from "@/lib/session";
import { getFeed } from "@/services/post.service";
import type { PostPage } from "@/types/post";

export const metadata: Metadata = { title: "Feed" };

/** Server Component: busca os posts direto no servidor (GET /posts), sem useEffect. */
export default async function FeedPage({ searchParams }: PageProps<"/entrada">) {
  const page = parsePageParam((await searchParams).pagina);

  let feed: PostPage;
  try {
    feed = await getFeed(page);
  } catch (error) {
    unstable_rethrow(error);
    // 503: o armazenamento de imagens está fora do ar. Não é erro de sessão.
    if (getApiErrorStatus(error) !== 503) throw error;
    return (
      <>
        <PageHeader title="Feed" />
        <EmptyState
          icon={<PiCloudSlash />}
          title="Imagens indisponíveis no momento"
          description="Não foi possível carregar as fotos dos posts. Tente novamente em instantes."
        />
      </>
    );
  }

  const userId = await getSessionUserId();
  const { posts, hasNextPage } = feed;

  return (
    <>
      <PageHeader title="Feed" />
      {posts.length === 0 ? (
        <EmptyState
          icon={<PiImages />}
          title={page === 0 ? "Nenhum post por aqui" : "Não há posts mais antigos"}
          description={page === 0 ? "Quando alguém publicar, o post aparece aqui." : undefined}
          action={
            <Link href={page === 0 ? "/enviar" : "/entrada"} className="font-semibold text-ct-orange underline underline-offset-4">
              {page === 0 ? "Criar um post" : "Voltar ao início do feed"}
            </Link>
          }
        />
      ) : (
        <>
          <ul className="flex flex-col gap-8">
            {posts.map((post) => (
              <li key={post.id}>
                {/* A API só envia o id do autor (não há rota de perfil por id). */}
                <PostCard
                  author={{ name: post.authorId === userId ? "Você" : "Membro da CT", avatarUrl: null }}
                  imageUrl={post.imageUrl}
                  imageAlt={post.caption ? `Foto do post: ${post.caption}` : "Foto do post"}
                  caption={post.caption}
                />
              </li>
            ))}
          </ul>

          <PaginationNav basePath="/entrada" page={page} hasNextPage={hasNextPage} label="Paginação do feed" />
        </>
      )}
    </>
  );
}
