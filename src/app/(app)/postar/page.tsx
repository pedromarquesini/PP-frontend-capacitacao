import type { Metadata } from "next";
import { CreatePostForm } from "@/components/posts/create-post-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Postar" };

export default function CreatePostPage() {
  return (
    <>
      <PageHeader title="Novo post" description="Escolha uma foto e escreva uma legenda." />
      <CreatePostForm />
    </>
  );
}
