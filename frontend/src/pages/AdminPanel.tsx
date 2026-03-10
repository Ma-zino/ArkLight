import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Shield, Users, BookOpen, BarChart3, Trash2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import {
  useAdminUsers,
  useAdminStats,
  useAdminUpdateUser,
  useAdminDeleteUser,
  useAdminToggleFeature,
  useAdminDeleteNovel,
} from "@/hooks/useAdmin";
import { useNovels } from "@/hooks/useLibrary";
import TopNav from "@/components/TopNav";

const AdminPanel = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "admin") {
      navigate("/", { replace: true });
    }
  }, [authLoading, user, navigate]);

  const { data: adminUsers = [], isLoading: usersLoading } = useAdminUsers();
  const { data: stats } = useAdminStats();
  const { data: novels = [], isLoading: novelsLoading } = useNovels();

  const updateUser = useAdminUpdateUser();
  const deleteUser = useAdminDeleteUser();
  const toggleFeature = useAdminToggleFeature();
  const deleteNovel = useAdminDeleteNovel();

  const [confirmDeleteUser, setConfirmDeleteUser] = useState<number | null>(null);
  const [confirmDeleteNovel, setConfirmDeleteNovel] = useState<string | null>(null);

  if (authLoading || !user || user.role !== "admin") return null;

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <Shield className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold">{t.admin.title}</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="stats">
          <TabsList className="mb-6">
            <TabsTrigger value="stats">
              <BarChart3 className="h-4 w-4 mr-2" />
              {t.admin.stats}
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users className="h-4 w-4 mr-2" />
              {t.admin.users}
            </TabsTrigger>
            <TabsTrigger value="novels">
              <BookOpen className="h-4 w-4 mr-2" />
              {t.admin.novels}
            </TabsTrigger>
          </TabsList>

          {/* ── Stats tab ── */}
          <TabsContent value="stats">
            {stats ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {([
                  [t.admin.totalUsers, stats.total_users],
                  [t.admin.totalNovels, stats.total_novels],
                  [t.admin.totalChapters, stats.total_chapters],
                  [t.admin.totalComments, stats.total_comments],
                  [t.admin.newUsersWeek, stats.new_users_week],
                  [t.admin.newNovelsWeek, stats.new_novels_week],
                ] as [string, number][]).map(([label, value]) => (
                  <Card key={label}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs font-medium text-muted-foreground">{label}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-black">{value.toLocaleString()}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">{t.home.loading}</p>
            )}
          </TabsContent>

          {/* ── Users tab ── */}
          <TabsContent value="users">
            {usersLoading ? (
              <p className="text-muted-foreground">{t.home.loading}</p>
            ) : (
              <div className="space-y-2">
                {adminUsers.map((u) => (
                  <div key={u.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border rounded-lg bg-card/30">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm">{u.username}</span>
                        <Badge variant={u.is_active ? "default" : "destructive"} className="text-[10px]">
                          {u.is_active ? t.admin.active : t.admin.banned}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{u.email}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t.admin.joined}: {new Date(u.date_joined).toLocaleDateString()} · {u.novels_count} {t.admin.novels.toLowerCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                      <Select
                        value={u.role}
                        onValueChange={(role) => updateUser.mutate({ id: u.id, role })}
                        disabled={u.username === user.username}
                      >
                        <SelectTrigger className="h-8 w-28 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="reader">{t.profile.roleBadge_reader}</SelectItem>
                          <SelectItem value="creator">{t.profile.roleBadge_creator}</SelectItem>
                          <SelectItem value="vip">{t.profile.roleBadge_vip}</SelectItem>
                          <SelectItem value="admin">{t.profile.roleBadge_admin}</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant={u.is_active ? "destructive" : "outline"}
                        className="h-8 text-xs"
                        onClick={() => updateUser.mutate({ id: u.id, is_active: !u.is_active })}
                        disabled={u.username === user.username || updateUser.isPending}
                      >
                        {u.is_active ? t.admin.ban : t.admin.unban}
                      </Button>
                      {confirmDeleteUser === u.id ? (
                        <>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 text-xs"
                            onClick={() => { deleteUser.mutate(u.id); setConfirmDeleteUser(null); }}
                            disabled={deleteUser.isPending}
                          >
                            {t.admin.confirmDelete.slice(0, 10)}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setConfirmDeleteUser(null)}>
                            {t.novelDetail.cancel}
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 hover:text-destructive"
                          onClick={() => setConfirmDeleteUser(u.id)}
                          disabled={u.username === user.username}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Novels tab ── */}
          <TabsContent value="novels">
            {novelsLoading ? (
              <p className="text-muted-foreground">{t.home.loading}</p>
            ) : (
              <div className="space-y-2">
                {novels.map((novel) => (
                  <div key={novel.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border rounded-lg bg-card/30">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link to={`/novel/${novel.slug}`} className="font-bold text-sm hover:text-primary transition-colors">
                          {novel.title}
                        </Link>
                        {novel.featured && (
                          <Badge className="text-[10px] bg-yellow-500/20 text-yellow-500 border-yellow-500/30">
                            <Star className="h-2.5 w-2.5 mr-1" />
                            {t.admin.featured}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px]">{novel.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {novel.author_name} · {novel.chapters_count} {t.admin.chapters.toLowerCase()} · {t.admin.created}: {new Date(novel.created_at ?? "").toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        size="sm"
                        variant={novel.featured ? "secondary" : "outline"}
                        className="h-8 text-xs"
                        onClick={() => toggleFeature.mutate(novel.slug)}
                        disabled={toggleFeature.isPending}
                      >
                        <Star className="h-3.5 w-3.5 mr-1" />
                        {novel.featured ? t.admin.unfeature : t.admin.feature}
                      </Button>
                      {confirmDeleteNovel === novel.slug ? (
                        <>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 text-xs"
                            onClick={() => { deleteNovel.mutate(novel.slug); setConfirmDeleteNovel(null); }}
                            disabled={deleteNovel.isPending}
                          >
                            {t.novelDetail.deleteConfirm}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setConfirmDeleteNovel(null)}>
                            {t.novelDetail.cancel}
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 hover:text-destructive"
                          onClick={() => setConfirmDeleteNovel(novel.slug)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminPanel;
