import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { PiCloudSlash, PiImages } from "react-icons/pi";
import { PostCard } from "@/components/posts/post-card";
import { PostComments, type PostCommentsProps } from "@/components/posts/post-comments";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { getApiErrorStatus } from "@/lib/errors";
import { parsePageParam } from "@/lib/pagination";
import { getSessionUserId } from "@/lib/session";
import { getComments } from "@/services/comment.service";
import { getFeed } from "@/services/post.service";
import { getUsersInfo } from "@/services/user.service";
import type { PostComment } from "@/types/comment";
import type { PostPage } from "@/types/post";

export const metadata: Metadata = { title: "Feed" };

/** Server Component: busca os posts direto no servidor (GET /posts), sem useEffect. */
export default async function FeedPage({ searchParams }: PageProps<"/feed">) {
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

  const { posts, hasNextPage } = feed;
  const [userId, authors] = await Promise.all([getSessionUserId(), getUsersInfo(posts.map((post) => post.authorId))]);

  return (
    <>
      <PageHeader title="Feed" />
      {posts.length === 0 ? (
        <EmptyState
          icon={<PiImages />}
          title={page === 0 ? "Nenhum post por aqui" : "Não há posts mais antigos"}
          description={page === 0 ? "Quando alguém publicar, o post aparece aqui." : undefined}
          action={
            <Link href={page === 0 ? "/postar" : "/feed"} className="font-semibold text-ct-orange underline underline-offset-4">
              {page === 0 ? "Criar um post" : "Voltar ao início do feed"}
            </Link>
          }
        />
      ) : (
        <>
          <ul className="flex flex-col gap-8">
            {posts.map((post) => {
              const author = authors.get(post.authorId);
              const authorName = author?.displayName ?? "Membro da CT";
              const imageAlt = post.caption ? `Foto do post: ${post.caption}` : "Foto do post";
              const { id, imageUrl, caption } = post;

              return (
                <li key={id}>
                  <PostCard
                    author={{ name: authorName, avatarUrl: author?.avatarUrl ?? null }}
                    imageUrl={imageUrl}
                    imageAlt={imageAlt}
                    caption={caption}
                    comments={
                      <Suspense fallback={<CommentsSkeleton />}>
                        <RecentComments post={{ id, authorName, imageUrl, imageAlt, caption }} currentUserId={userId} />
                      </Suspense>
                    }
                  />
                </li>
              );
            })}
          </ul>

          <PaginationNav basePath="/feed" page={page} hasNextPage={hasNextPage} label="Paginação do feed" />
        </>
      )}
    </>
  );
}

/**
 * Busca os comentários de um post. Fica em <Suspense> porque é uma requisição por
 * post: as fotos aparecem antes, e uma falha aqui não derruba o feed.
 */
async function RecentComments(props: Omit<PostCommentsProps, "recent">) {
  let recent: PostComment[] | null = null;
  try {
    // O card mostra 2; o terceiro só indica que há mais para ler.
    recent = (await getComments(props.post.id, { limit: 3 })).comments;
  } catch (error) {
    unstable_rethrow(error);
  }
  return <PostComments {...props} recent={recent} />;
}

function CommentsSkeleton() {
  return (
    <div aria-hidden className="mt-3 flex animate-pulse flex-col gap-2 border-t border-black/10 pt-4 motion-reduce:animate-none">
      <div className="h-3 w-4/5 rounded bg-ct-gray" />
      <div className="h-3 w-3/5 rounded bg-ct-gray" />
      <div className="mt-2 h-6 w-28 rounded bg-ct-gray" />
    </div>
  );
}
