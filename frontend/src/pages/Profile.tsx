import { useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import { usePublicProfile, useNovels, useFavorites } from "@/hooks/useLibrary";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import NovelCard from "@/components/NovelCard";
import TopNav from "@/components/TopNav";

// ─── Role badge styling ───────────────────────────────────────────────────────

const ROLE_STYLE: Record<string, string> = {
  admin:   "bg-red-500/15 text-red-500 border-red-500/30",
  creator: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  vip:     "bg-yellow-500/15 text-yellow-500 border-yellow-500/30",
  reader:  "bg-muted text-muted-foreground border-border",
};

function RoleBadge({ role, label }: { role: string; label: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${ROLE_STYLE[role] ?? ROLE_STYLE.reader}`}>
      {label}
    </span>
  );
}

// ─── Avatar display ───────────────────────────────────────────────────────────

function ProfileAvatar({ avatarUrl, initials, size = "lg" }: { avatarUrl?: string | null; initials: string; size?: "sm" | "lg" }) {
  const dim = size === "lg" ? "h-20 w-20 text-3xl rounded-2xl" : "h-10 w-10 text-sm rounded-xl";
  return (
    <div className={`${dim} bg-primary/20 border border-primary/30 flex items-center justify-center overflow-hidden flex-shrink-0`}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="avatar" className="h-full w-full object-cover" />
      ) : (
        <span className="font-black text-primary">{initials}</span>
      )}
    </div>
  );
}

// ─── Profile page ─────────────────────────────────────────────────────────────

const Profile = () => {
  const { username } = useParams<{ username: string }>();
  const { user, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const isOwnProfile = user?.username === username;

  const { data: profile, isLoading: profileLoading } = usePublicProfile(username);
  const { data: novels = [] } = useNovels();
  const { data: favorites = [] } = useFavorites();

  const profileNovels = novels.filter((n) => n.author_id === profile?.id);

  // Edit form state
  const [displayName, setDisplayName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const updateProfileMutation = useMutation({
    mutationFn: (data: { display_name: string }) => api.patch("/auth/profile/", data),
    onSuccess: () => {
      toast({ title: t.profile.save });
      queryClient.invalidateQueries({ queryKey: ["profile", username] });
      refreshProfile?.();
    },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  const uploadAvatarMutation = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append("avatar", file);
      return api.patchForm("/auth/profile/", fd);
    },
    onSuccess: () => {
      toast({ title: t.profile.uploadAvatar });
      queryClient.invalidateQueries({ queryKey: ["profile", username] });
      refreshProfile?.();
    },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: { current_password: string; new_password: string }) =>
      api.post("/auth/password/", data),
    onSuccess: () => {
      toast({ title: t.profile.changePassword });
      setCurrentPassword("");
      setNewPassword("");
    },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <p className="text-center py-20 text-muted-foreground">{t.home.loading}</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <p className="text-center py-20 text-muted-foreground">404</p>
      </div>
    );
  }

  const roleLabel =
    (t.profile as Record<string, string>)[`roleBadge_${profile.role}`] || profile.role;

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Link to="/">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t.nav.library}
          </Button>
        </Link>

        {/* Profile hero */}
        <Card className="glass-card border-none mb-6">
          <CardContent className="pt-8 pb-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Avatar with upload overlay on own profile */}
              <div className="relative flex-shrink-0">
                <ProfileAvatar avatarUrl={profile.avatar_url} initials={profile.avatar_initials} />
                {isOwnProfile && (
                  <>
                    <button
                      onClick={() => avatarInputRef.current?.click()}
                      className="absolute inset-0 rounded-2xl bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                      aria-label={t.profile.uploadAvatar}
                    >
                      <Camera className="h-6 w-6 text-white" />
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadAvatarMutation.mutate(file);
                        e.target.value = "";
                      }}
                    />
                  </>
                )}
              </div>

              <div className="flex-1 text-center sm:text-start">
                <div className="flex items-center justify-center sm:justify-start gap-3 mb-1 flex-wrap">
                  <h1 className="text-2xl font-black">{profile.display_name}</h1>
                  <RoleBadge role={profile.role} label={roleLabel} />
                </div>
                <p className="text-sm text-muted-foreground mb-3">@{profile.username}</p>
                <div className="flex items-center justify-center sm:justify-start gap-4 flex-wrap text-xs text-muted-foreground">
                  <span>{t.profile.joinDate}: {new Date(profile.date_joined).toLocaleDateString()}</span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    {profile.novels_count} {t.profile.novelsPublished}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="novels">
          <TabsList className="mb-6">
            <TabsTrigger value="novels">{t.profile.novelsPublished}</TabsTrigger>
            {isOwnProfile && (
              <>
                <TabsTrigger value="favorites">{t.profile.myFavorites}</TabsTrigger>
                <TabsTrigger value="edit">{t.profile.editProfile}</TabsTrigger>
              </>
            )}
          </TabsList>

          {/* Novels tab */}
          <TabsContent value="novels">
            {profileNovels.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">{t.profile.noNovels}</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {profileNovels.map((novel) => (
                  <NovelCard key={novel.id} novel={novel} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Favorites tab (own profile only) */}
          {isOwnProfile && (
            <TabsContent value="favorites">
              {favorites.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">{t.profile.noFavorites}</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {favorites.map((novel) => (
                    <NovelCard key={novel.id} novel={novel} />
                  ))}
                </div>
              )}
            </TabsContent>
          )}

          {/* Edit tab (own profile only) */}
          {isOwnProfile && (
            <TabsContent value="edit">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t.profile.editProfile}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>{t.profile.displayName}</Label>
                      <Input
                        value={displayName}
                        placeholder={profile.display_name}
                        onChange={(e) => setDisplayName(e.target.value)}
                      />
                    </div>
                    <Button
                      onClick={() => updateProfileMutation.mutate({ display_name: displayName })}
                      disabled={!displayName.trim() || updateProfileMutation.isPending}
                    >
                      {t.profile.save}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{t.profile.changePassword}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>{t.profile.currentPassword}</Label>
                      <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t.profile.newPassword}</Label>
                      <Input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>
                    <Button
                      onClick={() =>
                        changePasswordMutation.mutate({
                          current_password: currentPassword,
                          new_password: newPassword,
                        })
                      }
                      disabled={!currentPassword || !newPassword || changePasswordMutation.isPending}
                    >
                      {t.profile.save}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
};

export default Profile;
