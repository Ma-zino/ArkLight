import { useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Bookmark, ChevronLeft, ChevronRight } from "lucide-react";
import { useChapter, useNovelChapters, useNovel, useFavoriteToggle } from "@/hooks/useLibrary";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import TopNav from "@/components/TopNav";
import CommentThread from "@/components/CommentThread";

const ChapterReader = () => {
  const { slug, chapterId } = useParams<{ slug: string; chapterId: string }>();
  const { data: chapter, isLoading } = useChapter(chapterId);
  const novelSlug = slug || chapter?.novel_slug || "";
  const { data: novelDetail } = useNovel(novelSlug);
  const { data: novelChapters = [] } = useNovelChapters(novelSlug);
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const favoriteToggle = useFavoriteToggle(novelSlug);

  const navigation = useMemo(() => {
    if (!chapter) return { prev: null as number | null, next: null as number | null };
    const ordered = [...novelChapters].sort((a, b) => a.number - b.number);
    const index = ordered.findIndex((item) => item.id === chapter.id);
    const prev = index > 0 ? ordered[index - 1].id : null;
    const next = index >= 0 && index < ordered.length - 1 ? ordered[index + 1].id : null;
    return { prev, next };
  }, [chapter, novelChapters]);

  const textDir = (novelDetail?.language_code || "").toLowerCase().startsWith("ar") ? "rtl" : "ltr";
  const textAlignClass = textDir === "rtl" ? "text-right" : "text-left";
  const isRtl = textDir === "rtl";

  const handleFavorite = () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    favoriteToggle.mutate();
  };

  if (isLoading || !chapter) {
    return <p className="text-center py-20 text-muted-foreground">{t.home.loading}</p>;
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={`/novel/${novelSlug}`}>
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h2 className="font-semibold text-foreground">{chapter.novel_title}</h2>
                <p className="text-sm text-muted-foreground">
                  {chapter.number}: {chapter.title}
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleFavorite}
              className={novelDetail?.is_favorited ? "text-primary" : "text-muted-foreground"}
              aria-label={novelDetail?.is_favorited ? t.novelDetail.removeFromFavorites : t.novelDetail.addToFavorites}
            >
              <Bookmark className={`h-5 w-5 ${novelDetail?.is_favorited ? "fill-primary" : ""}`} />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="mb-8">
          <CardContent className="pt-8">
            <div dir={textDir} className={`prose-reading text-foreground space-y-6 leading-relaxed ${textAlignClass}`}>
              {chapter.content.split("\n\n").map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-between mb-12">
          {navigation.prev ? (
            <Link to={`/novel/${novelSlug}/chapter/${navigation.prev}`}>
              <Button variant="outline">
                <ChevronLeft className="h-4 w-4 mr-2" />
                {t.novelDetail.read}
              </Button>
            </Link>
          ) : (
            <span />
          )}

          {navigation.next ? (
            <Link to={`/novel/${novelSlug}/chapter/${navigation.next}`}>
              <Button>
                {t.novelDetail.read}
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          ) : (
            <Button disabled>
              {t.novelDetail.read}
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>

        <CommentThread chapterId={chapterId} isRtl={isRtl} />
      </main>
    </div>
  );
};

export default ChapterReader;
