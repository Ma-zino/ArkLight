import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Eye, Star, TrendingUp, Plus, ArrowLeft, BookPlus, FolderPlus, Bookmark, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useNovels,
  useCreateArc,
  useArcs,
  useNovelChapters,
  useUpdateChapter,
  useDeleteChapter,
} from "@/hooks/useLibrary";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import TopNav from "@/components/TopNav";
import { useLanguage } from "@/context/LanguageContext";

// ─── Chapter Management Dialog ────────────────────────────────────────────────

interface ChapterManageDialogProps {
  novelSlug: string;
  novelTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ChapterManageDialog({ novelSlug, novelTitle, open, onOpenChange }: ChapterManageDialogProps) {
  const { t } = useLanguage();
  const { data: chapters = [], isLoading } = useNovelChapters(open ? novelSlug : undefined);
  const updateChapter = useUpdateChapter(novelSlug);
  const deleteChapter = useDeleteChapter(novelSlug);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const startEdit = (id: number, title: string) => {
    setEditingId(id);
    setEditTitle(title);
  };

  const saveEdit = (id: number) => {
    if (!editTitle.trim()) return;
    updateChapter.mutate({ id, title: editTitle.trim() }, { onSuccess: () => setEditingId(null) });
  };

  const sorted = [...chapters].sort((a, b) => a.number - b.number);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t.dashboard.chapterList} — {novelTitle}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <p className="text-muted-foreground text-sm py-4">{t.home.loading}</p>
        ) : sorted.length === 0 ? (
          <p className="text-muted-foreground text-sm py-4">{t.dashboard.noChaptersYet}</p>
        ) : (
          <div className="space-y-2">
            {sorted.map((ch) => (
              <div key={ch.id} className="flex items-center gap-3 p-3 border rounded-lg bg-card/30">
                <span className="text-xs font-black text-muted-foreground w-8 flex-shrink-0">#{ch.number}</span>
                {editingId === ch.id ? (
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="flex-1 h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => { if (e.key === "Enter") saveEdit(ch.id); if (e.key === "Escape") setEditingId(null); }}
                  />
                ) : (
                  <span className="flex-1 text-sm font-medium truncate">{ch.title}</span>
                )}
                <div className="flex items-center gap-1 flex-shrink-0">
                  {editingId === ch.id ? (
                    <>
                      <Button size="sm" variant="default" className="h-7 px-2 text-xs" onClick={() => saveEdit(ch.id)} disabled={updateChapter.isPending}>
                        {t.novelDetail.save}
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditingId(null)}>
                        {t.novelDetail.cancel}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => startEdit(ch.id, ch.title)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 hover:text-destructive"
                        onClick={() => { if (confirm(t.novelDetail.deleteChapterDesc)) deleteChapter.mutate(ch.id); }}
                        disabled={deleteChapter.isPending}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

const Dashboard = () => {
  const { data: novels = [], isLoading } = useNovels();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Chapter management dialog
  const [chapterManageDialog, setChapterManageDialog] = useState<{ open: boolean; novelSlug: string; novelTitle: string }>(
    { open: false, novelSlug: "", novelTitle: "" }
  );

  // Chapter creation state
  const [chapterDialog, setChapterDialog] = useState<{ open: boolean; novelId: number | null; novelTitle: string }>(
    { open: false, novelId: null, novelTitle: "" }
  );
  const [chapterForm, setChapterForm] = useState({ title: "", number: 1, content: "", arcId: "none" });

  // Arc creation state
  const [arcDialog, setArcDialog] = useState<{ open: boolean; novelId: number | null; novelTitle: string; nextOrder: number }>(
    { open: false, novelId: null, novelTitle: "", nextOrder: 1 }
  );
  const [arcForm, setArcForm] = useState({ title: "", summary: "", order: 1 });

  // Novel creation state
  const [newNovel, setNewNovel] = useState<{
    title: string;
    summary: string;
    description: string;
    cover_image: File | null;
    status: string;
    work_type: string;
    language_code: string;
  }>({
    title: "",
    summary: "",
    description: "",
    cover_image: null,
    status: "ongoing",
    work_type: "original",
    language_code: "ar",
  });

  const canManage = user && (user.role === "creator" || user.role === "admin");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth", { replace: true });
    } else if (!canManage) {
      navigate("/", { replace: true });
    }
  }, [authLoading, user, canManage, navigate]);

  const myNovels = useMemo(() => {
    if (!user) return [];
    if (user.role === "admin") return novels;
    return novels.filter((novel) => novel.author_id === user.id);
  }, [novels, user]);

  const totalChapters = myNovels.reduce((sum, n) => sum + n.chapters_count, 0);
  const totalViews = myNovels.reduce((sum, n) => sum + (n.view_count ?? 0), 0);
  const totalFavorites = myNovels.reduce((sum, n) => sum + (n.favorites_count ?? 0), 0);
  const totalComments = myNovels.reduce((sum, n) => sum + (n.comments_count ?? 0), 0);
  const topNovel = myNovels.reduce<typeof myNovels[0] | null>((best, n) => {
    if (!best) return n;
    return (n.view_count ?? 0) > (best.view_count ?? 0) ? n : best;
  }, null);

  // Fetch arcs for the currently selected novel in the chapter dialog
  const { data: activeNovelArcs = [] } = useArcs(chapterDialog.novelId || undefined);

  // -- Mutations --

  const createNovelMutation = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append("title", newNovel.title);
      formData.append("summary", newNovel.summary);
      formData.append("description", newNovel.description);
      formData.append("status", newNovel.status);
      formData.append("work_type", newNovel.work_type);
      formData.append("language_code", newNovel.language_code);
      if (newNovel.cover_image) {
        formData.append("cover_image", newNovel.cover_image);
      }
      return api.postForm("/library/novels/", formData);
    },
    onSuccess: () => {
      toast({ title: t.dashboard.createNovel });
      setIsCreateOpen(false);
      setNewNovel({ title: "", summary: "", description: "", cover_image: null, status: "ongoing", work_type: "original", language_code: "ar" });
      queryClient.invalidateQueries({ queryKey: ["novels"] });
    },
    onError: (error: Error) => {
      toast({ title: error.message, variant: "destructive" });
    },
  });

  const createChapterMutation = useMutation({
    mutationFn: () =>
      api.post("/library/chapters/", {
        novel: chapterDialog.novelId,
        number: chapterForm.number,
        title: chapterForm.title,
        content: chapterForm.content,
        is_published: true,
        arc: chapterForm.arcId === "none" ? null : parseInt(chapterForm.arcId),
      }),
    onSuccess: () => {
      setChapterDialog({ open: false, novelId: null, novelTitle: "" });
      setChapterForm({ title: "", number: 1, content: "", arcId: "none" });
      queryClient.invalidateQueries({ queryKey: ["novels"] });
      queryClient.invalidateQueries({ queryKey: ["arcs"] });
    },
    onError: (error: Error) => {
      toast({ title: error.message, variant: "destructive" });
    },
  });

  const createArcMutation = useMutation({
    mutationFn: () =>
      api.post("/library/arcs/", {
        novel: arcDialog.novelId,
        title: arcForm.title,
        summary: arcForm.summary,
        order: arcForm.order,
      }),
    onSuccess: () => {
      setArcDialog({ open: false, novelId: null, novelTitle: "", nextOrder: 1 });
      setArcForm({ title: "", summary: "", order: 1 });
      queryClient.invalidateQueries({ queryKey: ["arcs", arcDialog.novelId] });
      queryClient.invalidateQueries({ queryKey: ["novels"] });
    },
    onError: (error: Error) => {
      toast({ title: error.message, variant: "destructive" });
    },
  });

  // -- Handlers --

  const handleOpenChapterDialog = (novelId: number, title: string, nextNumber: number) => {
    setChapterForm({ title: "", number: nextNumber, content: "", arcId: "none" });
    setChapterDialog({ open: true, novelId, novelTitle: title });
  };

  const handleOpenArcDialog = (novelId: number, title: string) => {
    setArcForm({ title: "", summary: "", order: 1 });
    setArcDialog({ open: true, novelId, novelTitle: title, nextOrder: 1 });
  };

  if (authLoading || !user || !canManage) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-foreground">{t.dashboard.title}</h1>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                {t.dashboard.newNovel}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t.dashboard.createNovel}</DialogTitle>
                <DialogDescription>{t.dashboard.allFieldsRequired}.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t.dashboard.novelTitle}</Label>
                  <Input value={newNovel.title} onChange={(e) => setNewNovel((prev) => ({ ...prev, title: e.target.value }))} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cover-upload">
                    {t.dashboard.coverImage} <span className="text-xs text-muted-foreground">(600x900px, 2:3)</span>
                  </Label>
                  <Input
                    id="cover-upload"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setNewNovel((prev) => ({ ...prev, cover_image: file }));
                    }}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t.dashboard.summary}</Label>
                  <Textarea
                    rows={3}
                    value={newNovel.summary}
                    onChange={(e) => setNewNovel((prev) => ({ ...prev, summary: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t.dashboard.description}</Label>
                  <Textarea
                    rows={4}
                    value={newNovel.description}
                    onChange={(e) => setNewNovel((prev) => ({ ...prev, description: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>{t.dashboard.status}</Label>
                    <Select value={newNovel.status} onValueChange={(value) => setNewNovel((prev) => ({ ...prev, status: value }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ongoing">{t.dashboard.ongoing}</SelectItem>
                        <SelectItem value="completed">{t.dashboard.completed}</SelectItem>
                        <SelectItem value="hiatus">{t.dashboard.hiatus}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t.dashboard.workType}</Label>
                    <Select value={newNovel.work_type} onValueChange={(value) => setNewNovel((prev) => ({ ...prev, work_type: value }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="original">{t.dashboard.original}</SelectItem>
                        <SelectItem value="translated">{t.dashboard.translated}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t.dashboard.language}</Label>
                    <Input
                      value={newNovel.language_code}
                      onChange={(e) => setNewNovel((prev) => ({ ...prev, language_code: e.target.value }))}
                      required
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={() => createNovelMutation.mutate()} disabled={createNovelMutation.isPending}>
                  {t.dashboard.publish}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{t.admin.totalNovels}</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{myNovels.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{t.admin.totalChapters}</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalChapters}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{t.dashboard.totalViews}</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalViews.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{t.dashboard.totalFavorites}</CardTitle>
              <Bookmark className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalFavorites.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{t.dashboard.totalComments}</CardTitle>
              <MessageCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalComments.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{t.dashboard.topNovel}</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-bold leading-tight line-clamp-2">
                {topNovel?.title || t.dashboard.noTopNovel}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Novel list */}
        <Card>
          <CardHeader>
            <CardTitle>{t.admin.novels}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">{t.home.loading}</p>
            ) : myNovels.length === 0 ? (
              <p className="text-muted-foreground">{t.home.addFirst}</p>
            ) : (
              <div className="space-y-4">
                {myNovels.map((novel) => (
                  <div key={novel.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-foreground">{novel.title}</h3>
                        <Badge variant={novel.status === "ongoing" ? "default" : "secondary"}>{novel.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span>{novel.chapters_count} {t.catalog.chapters.toLowerCase()}</span>
                        <span><Eye className="h-3.5 w-3.5 inline mr-1" />{(novel.view_count ?? 0).toLocaleString()}</span>
                        <span><Bookmark className="h-3.5 w-3.5 inline mr-1" />{(novel.favorites_count ?? 0).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/novel/${novel.slug}`}>
                        <Button variant="outline" size="sm">{t.novelDetail.read}</Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setChapterManageDialog({ open: true, novelSlug: novel.slug, novelTitle: novel.title })}
                      >
                        <Pencil className="h-4 w-4 mr-2" />
                        {t.dashboard.editChapters}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => handleOpenArcDialog(novel.id, novel.title)}>
                        <FolderPlus className="h-4 w-4 mr-2" />
                      </Button>
                      <Button size="sm" onClick={() => handleOpenChapterDialog(novel.id, novel.title, novel.chapters_count + 1)}>
                        <BookPlus className="h-4 w-4 mr-2" />
                        {t.dashboard.newNovel.split(" ")[0]}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* CHAPTER MANAGEMENT DIALOG */}
      <ChapterManageDialog
        novelSlug={chapterManageDialog.novelSlug}
        novelTitle={chapterManageDialog.novelTitle}
        open={chapterManageDialog.open}
        onOpenChange={(open) => setChapterManageDialog((prev) => ({ ...prev, open }))}
      />

      {/* CREATE CHAPTER DIALOG */}
      <Dialog open={chapterDialog.open} onOpenChange={(open) => setChapterDialog((prev) => ({ ...prev, open }))}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{chapterDialog.novelTitle}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.dashboard.novelTitle}</Label>
                <Input value={chapterForm.title} onChange={(e) => setChapterForm((prev) => ({ ...prev, title: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>#</Label>
                <Input
                  type="number"
                  min={1}
                  value={chapterForm.number}
                  onChange={(e) => setChapterForm((prev) => ({ ...prev, number: Number(e.target.value) }))}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Select value={chapterForm.arcId} onValueChange={(value) => setChapterForm((prev) => ({ ...prev, arcId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Volume..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  {activeNovelArcs.map((arc) => (
                    <SelectItem key={arc.id} value={arc.id.toString()}>
                      {arc.order}: {arc.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t.novelDetail.description || "Content"}</Label>
              <Textarea
                rows={10}
                value={chapterForm.content}
                onChange={(e) => setChapterForm((prev) => ({ ...prev, content: e.target.value }))}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => createChapterMutation.mutate()} disabled={createChapterMutation.isPending}>
              {createChapterMutation.isPending ? "..." : t.dashboard.publish}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREATE ARC DIALOG */}
      <Dialog open={arcDialog.open} onOpenChange={(open) => setArcDialog((prev) => ({ ...prev, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{arcDialog.novelTitle}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-3 space-y-2">
                <Label>{t.novelDetail.arcs}</Label>
                <Input
                  value={arcForm.title}
                  onChange={(e) => setArcForm((prev) => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>#</Label>
                <Input
                  type="number"
                  min={1}
                  value={arcForm.order}
                  onChange={(e) => setArcForm((prev) => ({ ...prev, order: Number(e.target.value) }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Textarea
                rows={3}
                value={arcForm.summary}
                onChange={(e) => setArcForm((prev) => ({ ...prev, summary: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => createArcMutation.mutate()} disabled={createArcMutation.isPending}>
              {createArcMutation.isPending ? "..." : t.dashboard.publish}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
