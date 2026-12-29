import { Nav } from "@/components/nav";
import { avatarUrl, getCurrentProfile } from "@/lib/profile";

export default async function MainLayout({ children }: LayoutProps<"/">) {
  const profile = await getCurrentProfile();
  return (
    <div className="md:pl-60">
      <Nav
        user={
          profile && {
            username: profile.username,
            avatar: avatarUrl(profile.avatar_path),
          }
        }
      />
      <main className="mx-auto max-w-3xl pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-6 md:py-8">
        {children}
      </main>
    </div>
  );
}
