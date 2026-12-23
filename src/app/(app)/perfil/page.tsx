import type { Metadata } from "next";
import { UpdateNameForm, UpdatePhotoForm } from "@/components/profile/profile-forms";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Meu perfil" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Meu perfil" />
      <div className="grid gap-10 md:grid-cols-2">
        <UpdatePhotoForm />
        <UpdateNameForm />
      </div>
    </>
  );
}
