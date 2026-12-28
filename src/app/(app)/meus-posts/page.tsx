import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { PiCloudSlash, PiImages } from "react-icons/pi";
import { UserPostCard } from "@/components/posts/user-post-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { getApiErrorStatus } from "@/lib/errors";
import { parsePageParam } from "@/lib/pagination";
import { getMyPosts } from "@/services/post.service";
import type { PostPage } from "@/types/post";

export const metadata: Metadata = { title: "Meus posts" };

const header = <PageHeader title="Meus posts" description="Edite a legenda ou apague os seus posts." />;

/** Server Component: lista os posts do usuário logado (GET /my-posts). */
export default async function UserPostsPage({ searchParams }: PageProps<"/meus-posts">) {
  const page = parsePageParam((await searchParams).pagina);

  let result: PostPage;
  try {
    result = await getMyPosts(page);
  } catch (error) {
    unstable_rethrow(error);
    // 503: o armazenamento de imagens está fora do ar. Não é erro de sessão.
    if (getApiErrorStatus(error) !== 503) throw error;
    return (
      <>
        {header}
        <EmptyState
          icon={<PiCloudSlash />}
          title="Imagens indisponíveis no momento"
          description="Não foi possível carregar as fotos dos seus posts. Tente novamente em instantes."
        />
      </>
    );
  }

  const { posts, hasNextPage } = result;

  return (
    <>
      {header}
      {posts.length === 0 ? (
        <EmptyState
          icon={<PiImages />}
          title={page === 0 ? "Você ainda não publicou nada" : "Não há posts mais antigos"}
          action={
            <Link href={page === 0 ? "/postar" : "/meus-posts"} className="font-semibold text-ct-orange underline underline-offset-4">
              {page === 0 ? "Criar o primeiro post" : "Voltar aos posts mais recentes"}
            </Link>
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {posts.map((post) => (
              <UserPostCard key={post.id} post={post} />
            ))}
          </ul>
          <PaginationNav basePath="/meus-posts" page={page} hasNextPage={hasNextPage} label="Paginação dos meus posts" />
        </>
      )}
    </>
  );
}
