import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { PhotoPreviewProvider } from "@/components/profile/photo-preview";
import { UpdateBioForm, UpdateNameForm } from "@/components/profile/profile-forms";
import { ProfileSummary } from "@/components/profile/profile-summary";
import { UpdatePhotoForm } from "@/components/profile/update-photo-form";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorStatus } from "@/lib/errors";
import { getMyProfile } from "@/services/user.service";
import type { UserProfile } from "@/types/user";

export const metadata: Metadata = { title: "Perfil" };

export default async function ProfilePage() {
  let profile: UserProfile | null = null;
  try {
    profile = await getMyProfile();
  } catch (error) {
    unstable_rethrow(error);
    // 503: armazenamento de imagens fora do ar. A página segue com foto e nome padrão.
    if (getApiErrorStatus(error) !== 503) throw error;
  }

  return (
    <PhotoPreviewProvider>
      <PageHeader title="Meu perfil" />
      <ProfileSummary profile={profile} />
      <div className="grid gap-10 md:grid-cols-2">
        <UpdatePhotoForm />
        <div className="flex min-w-0 flex-col gap-10">
          <UpdateNameForm displayName={profile?.displayName ?? null} />
          <UpdateBioForm bio={profile?.bio ?? null} />
        </div>
      </div>
    </PhotoPreviewProvider>
  );
}
