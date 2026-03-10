import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, Flame, Search, TrendingUp, ArrowLeft, Clock, Star, PlayCircle, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import NovelCard from "@/components/NovelCard";
import { useNovels, useRecentChapters } from "@/hooks/useLibrary";
import TopNav from "@/components/TopNav";
import { useLanguage } from "@/context/LanguageContext";
import { getMediaUrl } from "@/lib/utils";

const Index = () => {
  const { data: novels = [], isLoading } = useNovels();
  const { data: recentChapters = [] } = useRecentChapters(40);
  const { t, language } = useLanguage();
  const [rankingTab, setRankingTab] = useState("all");

  const featured = useMemo(() => novels.slice(0, 5), [novels]);
  const trending = useMemo(() => [...novels].sort((a, b) => b.chapters_count - a.chapters_count).slice(0, 10), [novels]);
  const completed = useMemo(() => novels.filter(n => n.status === "completed").slice(0, 4), [novels]);

  return (
    <div className="min-h-screen bg-background bg-mesh overflow-x-hidden">
      <TopNav />

      {/* --- HERO SECTION: COMPACT & MOBILE FRIENDLY --- */}
      <header className="relative w-full pt-4 pb-8 lg:pb-12">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-4 gap-4 lg:gap-6">

            {/* Primary Featured Slide (takes 3/4 on desktop) */}
            <div className="lg:col-span-3 relative group overflow-hidden rounded-2xl lg:rounded-[2rem] aspect-[16/9] lg:h-[400px] shadow-xl">
              <div className="absolute inset-0 z-0 text-white">
                <img
                  src={featured[0] ? getMediaUrl(featured[0].cover_image) : "/placeholder.jpg"}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                  alt="Featured"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              </div>

              <div className="relative z-10 h-full flex flex-col justify-end p-6 lg:p-8 space-y-3 lg:space-y-4">
                <Badge className="w-fit bg-primary text-white px-3 py-0.5 rounded-full text-[10px] lg:text-xs font-bold">
                  {t.home.trendingPicks}
                </Badge>
                <div className="space-y-1 lg:space-y-2">
                  <h1 className="text-2xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                    {featured[0]?.title || "Explore Stories"}
                  </h1>
                  <p className="text-sm text-white/70 max-w-lg line-clamp-2 font-medium">
                    {featured[0]?.summary || t.home.heroDesc}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Link to={featured[0] ? `/novel/${featured[0].slug}` : "/catalog"}>
                    <Button size="sm" className="h-10 lg:h-12 px-6 rounded-xl text-sm font-bold shadow-lg shadow-primary/20">
                      <PlayCircle className="mr-2 h-4 lg:h-5 w-4 lg:w-5" /> {t.novelDetail.startReading}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Platform Stats (Compact) */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
              <Card className="glass-card border-none rounded-2xl lg:rounded-[1.5rem] overflow-hidden">
                <CardContent className="p-4 lg:p-6 space-y-4">
                  <div className="flex items-center gap-3 text-primary">
                    <Trophy className="h-6 w-6 lg:h-8 lg:w-8" />
                    <div className="space-y-0.5">
                      <h2 className="text-sm lg:text-lg font-black leading-none">{t.home.statsTitle}</h2>
                      <p className="text-[10px] uppercase font-bold text-muted-foreground">{t.home.modernHub}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-end p-3 bg-primary/5 rounded-xl">
                      <span className="text-[10px] font-black text-muted-foreground uppercase tracking-tight">{t.home.novelsOnline}</span>
                      <span className="text-xl font-black leading-none text-foreground">{novels.length}</span>
                    </div>
                    <div className="flex justify-between items-end p-3 bg-secondary/5 rounded-xl">
                      <span className="text-[10px] font-black text-muted-foreground uppercase tracking-tight">{t.home.chaptersPublished}</span>
                      <span className="text-xl font-black leading-none text-foreground">{novels.reduce((s, n) => s + n.chapters_count, 0)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Hidden on very small screens, visible on mobile row */}
              <div className="grid grid-cols-2 gap-2 h-full">
                {featured.slice(1, 3).map((novel) => (
                  <Link key={novel.id} to={`/novel/${novel.slug}`} className="relative group overflow-hidden rounded-2xl shadow-lg aspect-square">
                    <img src={getMediaUrl(novel.cover_image)} className="w-full h-full object-cover" alt="" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent p-2 flex flex-col justify-end">
                      <h3 className="font-bold text-[10px] text-white line-clamp-1 group-hover:text-primary transition-colors">{novel.title}</h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 space-y-8 lg:space-y-12 pb-20">

        {/* --- MAIN CONTENT GRID --- */}
        <div className="grid lg:grid-cols-4 gap-6 lg:gap-8">

          {/* LEFT: LATEST UPDATES (3/4) */}
          <div className="lg:col-span-3 space-y-4 lg:space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <div className="flex items-center gap-2">
                <div className="h-6 w-1 bg-primary rounded-full" />
                <h2 className="text-lg lg:text-2xl font-black tracking-tighter uppercase">{t.home.latestUpdates}</h2>
              </div>
              <Link to="/catalog">
                <Button variant="ghost" size="sm" className="h-7 hover:bg-primary/5 text-primary text-[10px] lg:text-xs font-black uppercase tracking-widest">
                  {t.home.viewAll} <ArrowLeft className={`ml-1 h-3 w-3 ${language === 'ar' ? 'rotate-180' : ''}`} />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" dir={language === 'ar' ? 'rtl' : 'ltr'}>
              {(() => {
                // Group recent chapters by novel
                const grouped = new Map();
                recentChapters.forEach(ch => {
                  if (!grouped.has(ch.novel)) {
                    grouped.set(ch.novel, {
                      novel_id: ch.novel,
                      novel_slug: ch.novel_slug,
                      novel_title: ch.novel_title,
                      cover_image: novels.find(n => n.id === ch.novel)?.cover_image || null,
                      chapters: []
                    });
                  }
                  const group = grouped.get(ch.novel);
                  if (group.chapters.length < 3) {
                    group.chapters.push(ch);
                  }
                });

                const updates = Array.from(grouped.values()).slice(0, 9); // top 9 updated novels

                if (updates.length === 0) {
                  return (
                    <div className="col-span-full py-12 text-center glass-card rounded-xl">
                      <p className="text-xs text-muted-foreground italic">{t.home.trendingFooter}</p>
                    </div>
                  );
                }

                return updates.map((update: any) => (
                  <div key={update.novel_id} className="flex gap-4 p-3 glass-card rounded-xl hover:bg-white/5 transition-colors group">
                    {/* Cover */}
                    <Link to={`/novel/${update.novel_slug}`} className="w-16 lg:w-20 aspect-[2/3] flex-shrink-0 rounded-md overflow-hidden shadow-lg relative">
                      <img
                        src={getMediaUrl(update.cover_image)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        alt=""
                      />
                      <div className="absolute top-0 right-0 m-1 bg-red-600/90 backdrop-blur-sm text-white text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                        {language === 'ar' ? 'تحديث' : 'New'}
                      </div>
                    </Link>

                    {/* Content */}
                    <div className="flex-1 flex flex-col justify-start min-w-0 py-1">
                      <Link to={`/novel/${update.novel_slug}`}>
                        <h4 className="font-bold text-xs lg:text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors mb-2">
                          {update.novel_title}
                        </h4>
                      </Link>

                      <div className="space-y-1.5 flex flex-col">
                        {update.chapters.map((ch: any) => (
                          <Link
                            key={ch.id}
                            to={`/novel/${update.novel_slug}/chapter/${ch.id}`}
                            className="flex items-center justify-between group/ch"
                          >
                            <span className="text-[10px] lg:text-xs font-semibold text-muted-foreground group-hover/ch:text-primary transition-colors truncate pr-2">
                              {language === 'ar' ? 'الفصل' : 'Ch. '} {ch.number}
                            </span>
                            <span className="text-[8px] lg:text-[10px] text-muted-foreground/60 w-fit flex-shrink-0">
                              {ch.published_at ? new Date(ch.published_at).toLocaleDateString() : ''}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* RIGHT: RANKING SIDEBAR (Compact) */}
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <Crown className="h-6 w-6 lg:h-7 lg:w-7" />
                <h2 className="text-lg lg:text-2xl font-black">{t.home.ranking}</h2>
              </div>

              <Tabs value={rankingTab} onValueChange={setRankingTab} className="w-full">
                <TabsList className="grid grid-cols-3 bg-muted/20 p-1 rounded-xl mb-4 h-9">
                  <TabsTrigger value="weekly" className="rounded-lg text-[10px] lg:text-xs font-bold data-[state=active]:bg-primary">
                    {t.home.topWeekly}
                  </TabsTrigger>
                  <TabsTrigger value="monthly" className="rounded-lg text-[10px] lg:text-xs font-bold data-[state=active]:bg-primary">
                    {t.home.topMonthly}
                  </TabsTrigger>
                  <TabsTrigger value="all" className="rounded-lg text-[10px] lg:text-xs font-bold data-[state=active]:bg-primary">
                    {t.home.topAllTime}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value={rankingTab} className="mt-0 space-y-3">
                  {trending.map((novel, index) => (
                    <Link key={novel.id} to={`/novel/${novel.slug}`} className="flex items-center gap-3 group px-2 py-1 rounded-lg hover:bg-white/5 transition-colors">
                      <span className={`text-xl lg:text-2xl font-black italic w-6 lg:w-8 text-center ${index < 3 ? 'text-primary' : 'text-muted-foreground/20'}`}>
                        {index + 1}
                      </span>
                      <div className="h-10 lg:h-12 w-8 lg:w-10 rounded-md bg-muted overflow-hidden shadow-md flex-shrink-0">
                        <img src={getMediaUrl(novel.cover_image)} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-[11px] lg:text-[13px] text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                          {novel.title}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[9px] lg:text-[10px] text-muted-foreground font-bold uppercase tracking-tight">
                          <span className="text-primary truncate max-w-[50px]">{novel.chapters_count} {t.catalog.chapters}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>

        {/* --- COMPLETED NOVELS: GRID --- */}
        <section className="space-y-6">
          <div className="flex items-end justify-between">
            <div className="space-y-0.5">
              <Badge variant="outline" className="text-[10px] text-primary border-primary/20 h-5 px-2 font-black uppercase">{t.dashboard.completed}</Badge>
              <h2 className="text-xl lg:text-3xl font-black tracking-tight text-foreground">{t.home.completedNovels}</h2>
            </div>
            <Link to="/catalog">
              <Button variant="ghost" size="sm" className="hover:bg-primary/5 text-primary text-[10px] lg:text-xs font-black uppercase tracking-widest">
                {t.home.viewAll} <ArrowLeft className={`ml-2 h-3 lg:h-4 w-3 lg:w-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 lg:gap-6">
            {completed.length > 0 ? completed.map((novel) => (
              <NovelCard key={novel.id} novel={novel} />
            )) : (
              <div className="col-span-full py-12 text-center glass-card rounded-2xl">
                <p className="text-xs text-muted-foreground font-medium italic">{t.home.addFirst}</p>
              </div>
            )}
          </div>
        </section>

      </main>
    </div>
  );
};

export default Index;