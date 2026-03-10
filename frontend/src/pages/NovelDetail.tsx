import { useContext, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BookOpen, Clock, Star, Languages, ChevronDown, Pencil, Trash2, Flag, Bookmark } from "lucide-react";
import CommentSection from "@/components/CommentSection";
import CommentThread from "@/components/CommentThread";
import { useNovel, useNovelChapters, useUpdateArc, useDeleteArc, useUpdateChapter, useDeleteChapter, useFavoriteToggle } from "@/hooks/useLibrary";
import TopNav from "@/components/TopNav";
import { getMediaUrl } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";
import { AuthContext } from "@/context/AuthContext";
import { Arc, Chapter } from "@/types/library";

const NovelDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("description");
  const { data: novel, isLoading } = useNovel(slug);
  const { data: chapters = [] } = useNovelChapters(slug);
  const { t, language } = useLanguage();
  const isRtl = language === "ar";
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;

  // Accordion state
  const [openArcs, setOpenArcs] = useState<number[]>([]);
  const toggleArc = (id: number) =>
    setOpenArcs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  // Mutations — keyed by slug
  const updateArc = useUpdateArc(slug!);
  const deleteArc = useDeleteArc(slug!);
  const updateChapter = useUpdateChapter(slug!);
  const deleteChapter = useDeleteChapter(slug!);

  // Edit arc dialog state
  const [editArc, setEditArc] = useState<Arc | null>(null);
  const [editArcForm, setEditArcForm] = useState({ title: "", summary: "" });

  // Delete arc confirm state
  const [deleteArcId, setDeleteArcId] = useState<number | null>(null);

  // Edit chapter dialog state
  const [editChapter, setEditChapter] = useState<Chapter | null>(null);
  const [editChapterForm, setEditChapterForm] = useState({ title: "", content: "", number: 1 });

  // Delete chapter confirm state
  const [deleteChapterId, setDeleteChapterId] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-xl text-muted-foreground animate-pulse">{t.home.loading}</p>
      </div>
    );
  }

  if (!novel) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="flex flex-col items-center justify-center py-32 gap-4 text-center">
          <BookOpen className="h-16 w-16 text-muted-foreground/30" />
          <p className="text-xl font-bold text-muted-foreground">{t.novelDetail.notFound}</p>
          <Link to="/catalog">
            <Button variant="outline">{t.nav.library}</Button>
          </Link>
        </div>
      </div>
    );
  }

  const firstChapter = chapters[0];
  const cover = getMediaUrl(novel.cover_image);

  const statusLabel = (() => {
    if (novel.status === "ongoing") return t.dashboard.ongoing;
    if (novel.status === "completed") return t.dashboard.completed;
    if (novel.status === "hiatus") return t.dashboard.hiatus;
    return novel.status;
  })();

  const workTypeLabel =
    novel.work_type === "original" ? t.dashboard.original : t.dashboard.translated;

  // Can this user manage the novel? (creator or admin)
  const canManage =
    user &&
    (user.role === "admin" || (user.role === "creator" && user.id === novel.author_id));

  const favoriteToggle = useFavoriteToggle(slug!);

  // ── handlers ──────────────────────────────────────────────────────────────
  const openEditArc = (arc: Arc) => {
    setEditArc(arc);
    setEditArcForm({ title: arc.title, summary: arc.summary });
  };

  const openEditChapter = (ch: Chapter) => {
    setEditChapter(ch);
    setEditChapterForm({ title: ch.title, content: ch.content, number: ch.number });
  };

  const handleSaveArc = () => {
    if (!editArc) return;
    updateArc.mutate(
      { id: editArc.id, ...editArcForm },
      { onSuccess: () => setEditArc(null) }
    );
  };

  const handleSaveChapter = () => {
    if (!editChapter) return;
    updateChapter.mutate(
      { id: editChapter.id, ...editChapterForm },
      { onSuccess: () => setEditChapter(null) }
    );
  };

  // ── Shared small chapter row ──────────────────────────────────────────────
  const ChapterRow = ({ chapter, novelSlug }: { chapter: Chapter; novelSlug: string }) => (
    <Link to={`/novel/${novelSlug}/chapter/${chapter.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-primary/5 transition-colors group relative w-full text-start">
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
          {chapter.title}
        </h3>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-medium">
          <span className="flex items-center gap-1">
            <BookOpen className="h-2.5 w-2.5" />
            {chapter.word_count} {t.novelDetail.wordCount}
          </span>
          {chapter.published_at && (
            <span className="flex items-center gap-1">
              <Clock className="h-2.5 w-2.5" />
              {new Date(chapter.published_at).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>

      <span className="text-lg font-black text-primary/40 group-hover:text-primary transition-colors italic w-8 text-right rtl:text-left flex-shrink-0">
        {chapter.number < 10 ? `0${chapter.number}` : chapter.number}
      </span>

      {/* Manage buttons — creator/admin only */}
      {canManage && (
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 absolute right-12 rtl:left-12 rtl:right-auto bg-background/80 p-1 rounded-lg backdrop-blur-sm shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg hover:bg-primary/10 hover:text-primary"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); openEditChapter(chapter); }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg hover:bg-destructive/10 hover:text-destructive"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDeleteChapterId(chapter.id); }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <ChevronDown
        className={`h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-primary transition-colors flex-shrink-0 ms-2 ${isRtl ? "rotate-90" : "-rotate-90"}`}
      />
    </Link>
  );

  return (
    <div className="min-h-screen bg-background pb-12">
      <TopNav />

      {/* ─── HERO ─── */}
      <div className="relative overflow-hidden">
        <img
          src={cover}
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-30"
          alt=""
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />

        <div className="relative container mx-auto px-4 py-10">
          <div
            className="flex flex-col md:flex-row gap-6 lg:gap-10 items-stretch w-full"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <div className="relative group flex-shrink-0">
              <div className="absolute -inset-3 bg-primary/30 blur-2xl rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <img
                src={cover}
                alt={novel.title}
                className="w-32 h-48 md:w-44 md:h-64 lg:w-52 lg:h-80 object-cover rounded-2xl shadow-2xl relative z-10 border-2 border-primary/30"
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
              <div className="space-y-6">
                <div className="flex flex-col gap-6">
                  <h1 className="text-3xl md:text-4xl lg:text-6xl font-black tracking-tight text-glow leading-tight">
                    {novel.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-3">
                    <Badge className="bg-primary/20 text-primary border-none px-3 py-0.5 rounded-lg text-xs font-black">
                      {workTypeLabel}
                    </Badge>
                    <Badge variant="outline" className="glass border-primary/20 rounded-lg px-3 py-0.5 text-xs font-black">
                      {statusLabel}
                    </Badge>
                    {novel.avg_rating !== null && novel.avg_rating > 0 && (
                      <Badge className="bg-yellow-500/20 text-yellow-400 border-none px-3 py-0.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer hover:bg-yellow-500/30 transition-colors" onClick={() => document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' })}>
                        <Star className="h-3.5 w-3.5 fill-yellow-400" />
                        <span>{Number(novel.avg_rating).toFixed(1)}</span>
                        <span className="text-yellow-400/60 font-medium ml-1">({novel.reviews_count} {t.reviews?.reviewsCount})</span>
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 py-1">
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                      {t.novelDetail.chapters}
                    </p>
                    <div className="flex items-center gap-1.5 text-primary">
                      <BookOpen className="h-4 w-4" />
                      <span className="text-lg font-black">{novel.chapters_count}</span>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                      {t.novelDetail.language}
                    </p>
                    <div className="flex items-center gap-1.5 text-primary">
                      <Languages className="h-4 w-4" />
                      <span className="text-lg font-black uppercase">{novel.language_code}</span>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                      {t.novelDetail.updated}
                    </p>
                    <div className="flex items-center gap-1.5 text-primary">
                      <Clock className="h-4 w-4" />
                      <span className="text-lg font-black">
                        {new Date(novel.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-lg text-muted-foreground font-semibold">
                  {language === 'ar' ? 'المؤلف: ' : 'Author: '}
                  <span className="text-primary hover:underline cursor-pointer">{novel.author_name}</span>
                </p>

              </div>

              <div className="flex flex-col gap-4 mt-8">
                <div className="flex items-center gap-3 pt-2 border-t border-border/50">
                  {firstChapter && (
                    <Link to={`/novel/${novel.slug}/chapter/${firstChapter.id}`}>
                      <Button size="sm" className="h-10 px-6 rounded-xl font-black shadow-lg shadow-primary/20">
                        {t.novelDetail.startReading}
                      </Button>
                    </Link>
                  )}
                  <Button variant="outline" size="sm" className="h-10 px-5 rounded-xl glass-card" onClick={() => document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' })}>
                    <Star className="h-4 w-4 me-2 fill-primary text-primary" />
                    {t.reviews.writeReview}
                  </Button>

                  <div className="flex-1" />

                  <Button
                    variant="ghost"
                    size="sm"
                    className={`h-9 px-4 rounded-xl font-semibold transition-colors ${
                      novel.is_favorited
                        ? "text-primary hover:bg-primary/10"
                        : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                    }`}
                    onClick={() => {
                      if (!user) { navigate("/auth"); return; }
                      favoriteToggle.mutate();
                    }}
                  >
                    <Bookmark className={`h-4 w-4 me-2 ${novel.is_favorited ? "fill-primary" : ""}`} />
                    {novel.is_favorited ? t.novelDetail.removeFromFavorites : t.novelDetail.addToFavorites}
                  </Button>

                  <Button variant="ghost" size="sm" className="h-9 px-3 rounded-xl hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors font-semibold">
                    <Flag className="h-3.5 w-3.5 me-2" />
                    {t.novelDetail?.report || (language === 'ar' ? 'إبلاغ' : 'Report')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── TABS & CONTENT ─── */}
      <div className="container mx-auto px-4 mt-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList
            className="flex gap-6 bg-transparent h-auto p-0 border-b rounded-none mb-6"
            dir={isRtl ? "rtl" : "ltr"}
          >
            {[
              { value: "description", label: t.novelDetail.description },
              { value: "arcs", label: t.novelDetail.arcs },
              { value: "chapters", label: t.novelDetail.chapters },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="text-base font-black px-0 pb-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary transition-all"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── Description ── */}
          <TabsContent value="description" className="mt-0">
            <Card className="glass-card border-none rounded-2xl">
              <CardContent className="p-6" dir={isRtl ? "rtl" : "ltr"}>
                <p className="text-base text-foreground leading-relaxed whitespace-pre-wrap">
                  {novel.description || novel.summary}
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Arcs (Volumes) ── */}
          <TabsContent value="arcs" className="mt-0">
            {!novel.arcs.length ? (
              <div className="text-center py-12 glass-card rounded-2xl">
                <p className="text-muted-foreground text-sm">{t.novelDetail.noArcs}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {novel.arcs.map((arc) => {
                  const isOpen = openArcs.includes(arc.id);
                  return (
                    <div key={arc.id} className="glass-card rounded-2xl overflow-hidden border border-primary/10">

                      {/* Arc header */}
                      <div
                        className="w-full flex items-center justify-between gap-4 p-5 hover:bg-primary/5 transition-colors"
                        dir={isRtl ? "rtl" : "ltr"}
                      >
                        {/* Click area — expands/collapses */}
                        <button
                          onClick={() => toggleArc(arc.id)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-start"
                        >
                          <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-black text-primary">{arc.order}</span>
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-foreground">{arc.title}</h3>
                            {arc.summary && (
                              <p className="text-xs text-muted-foreground truncate max-w-xs">{arc.summary}</p>
                            )}
                          </div>
                        </button>

                        {/* Right controls */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-black text-muted-foreground bg-muted/30 px-2.5 py-1 rounded-lg">
                            {arc.chapters.length} {t.catalog.chapters}
                          </span>

                          {/* Creator controls */}
                          {canManage && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-lg hover:bg-primary/10 hover:text-primary"
                                onClick={() => openEditArc(arc)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-lg hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteArcId(arc.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}

                          <button onClick={() => toggleArc(arc.id)}>
                            <ChevronDown
                              className={`h-4 w-4 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""
                                }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Chapters inside arc */}
                      {isOpen && (
                        <div className="border-t border-primary/10" dir={isRtl ? "rtl" : "ltr"}>
                          {arc.chapters.length === 0 ? (
                            <p className="text-xs text-muted-foreground text-center py-4">
                              {t.novelDetail.noChapters}
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2">
                              {arc.chapters.map((chapter) => (
                                <div key={chapter.id} className="border-b border-primary/5 last:border-b-0 md:[&:nth-last-child(-n+2)]:border-b-0 even:border-l border-primary/5 rtl:even:border-r rtl:even:border-l-0">
                                  <ChapterRow chapter={chapter} novelSlug={novel.slug} />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* ── Flat Chapter List ── */}
          <TabsContent value="chapters" className="mt-0">
            <div className="glass-card rounded-2xl overflow-hidden border border-primary/10">
              {chapters.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground text-sm">{t.novelDetail.noChapters}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2" dir={isRtl ? "rtl" : "ltr"}>
                  {chapters.map((chapter) => (
                    <div key={chapter.id} className="border-b border-primary/5 last:border-b-0 md:[&:nth-last-child(-n+2)]:border-b-0 even:border-l border-primary/5 rtl:even:border-r rtl:even:border-l-0 border-l-0">
                      <ChapterRow chapter={chapter} novelSlug={novel.slug} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <div id="reviews-section" className="pt-8 mb-8">
          <CommentSection novelId={novel.id} novelSlug={novel.slug} isRtl={isRtl} />
        </div>

        <div className="mb-12">
          <CommentThread novelSlug={novel.slug} isRtl={isRtl} />
        </div>
      </div>

      {/* ═══ EDIT ARC DIALOG ═══ */}
      <Dialog open={!!editArc} onOpenChange={(open) => !open && setEditArc(null)}>
        <DialogContent dir={isRtl ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle>{t.novelDetail.editArc}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t.dashboard.novelTitle}</Label>
              <Input
                value={editArcForm.title}
                onChange={(e) => setEditArcForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t.dashboard.summary}</Label>
              <Textarea
                rows={3}
                value={editArcForm.summary}
                onChange={(e) => setEditArcForm((p) => ({ ...p, summary: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter className={isRtl ? "flex-row-reverse" : ""}>
            <Button variant="ghost" onClick={() => setEditArc(null)}>{t.novelDetail.cancel}</Button>
            <Button onClick={handleSaveArc} disabled={updateArc.isPending}>
              {updateArc.isPending ? "..." : t.novelDetail.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ DELETE ARC CONFIRM ═══ */}
      <AlertDialog open={deleteArcId !== null} onOpenChange={(open) => !open && setDeleteArcId(null)}>
        <AlertDialogContent dir={isRtl ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.novelDetail.deleteArcTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.novelDetail.deleteArcDesc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={isRtl ? "flex-row-reverse" : ""}>
            <AlertDialogCancel>{t.novelDetail.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => {
                if (deleteArcId !== null) {
                  deleteArc.mutate(deleteArcId, { onSuccess: () => setDeleteArcId(null) });
                }
              }}
            >
              {t.novelDetail.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ═══ EDIT CHAPTER DIALOG ═══ */}
      <Dialog open={!!editChapter} onOpenChange={(open) => !open && setEditChapter(null)}>
        <DialogContent className="max-w-2xl" dir={isRtl ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle>{t.novelDetail.editChapter}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t.dashboard.novelTitle}</Label>
                <Input
                  value={editChapterForm.title}
                  onChange={(e) => setEditChapterForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>#</Label>
                <Input
                  type="number"
                  min={1}
                  value={editChapterForm.number}
                  onChange={(e) => setEditChapterForm((p) => ({ ...p, number: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t.dashboard.description}</Label>
              <Textarea
                rows={10}
                value={editChapterForm.content}
                onChange={(e) => setEditChapterForm((p) => ({ ...p, content: e.target.value }))}
                dir={isRtl ? "rtl" : "ltr"}
              />
            </div>
          </div>
          <DialogFooter className={isRtl ? "flex-row-reverse" : ""}>
            <Button variant="ghost" onClick={() => setEditChapter(null)}>{t.novelDetail.cancel}</Button>
            <Button onClick={handleSaveChapter} disabled={updateChapter.isPending}>
              {updateChapter.isPending ? "..." : t.novelDetail.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ DELETE CHAPTER CONFIRM ═══ */}
      <AlertDialog open={deleteChapterId !== null} onOpenChange={(open) => !open && setDeleteChapterId(null)}>
        <AlertDialogContent dir={isRtl ? "rtl" : "ltr"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.novelDetail.deleteChapterTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.novelDetail.deleteChapterDesc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={isRtl ? "flex-row-reverse" : ""}>
            <AlertDialogCancel>{t.novelDetail.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => {
                if (deleteChapterId !== null) {
                  deleteChapter.mutate(deleteChapterId, { onSuccess: () => setDeleteChapterId(null) });
                }
              }}
            >
              {t.novelDetail.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default NovelDetail;
