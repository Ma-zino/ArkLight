import { useNavigate, Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Bookmark } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { useFavoriteToggle } from "@/hooks/useLibrary";
import { getMediaUrl } from "@/lib/utils";

interface NovelCardProps {
  novel: {
    id: number;
    title: string;
    slug: string;
    cover_image: string;
    author_name: string;
    description?: string;
    chapters_count: number;
    status: string;
    work_type: string;
    is_favorited?: boolean;
    tags?: Array<{ id: number; name: string }>;
  };
}

const NovelCard = ({ novel }: NovelCardProps) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toggle = useFavoriteToggle(novel.slug);

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate("/auth");
      return;
    }
    toggle.mutate();
  };

  return (
    <Link to={`/novel/${novel.slug}`}>
      <Card className="group glass-card border-none overflow-hidden hover:scale-[1.02] transition-all duration-500 rounded-2xl shadow-lg hover:shadow-primary/20">
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={getMediaUrl(novel.cover_image)}
            alt={novel.title}
            className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent opacity-80" />

          <div className="absolute top-2 right-2 flex flex-col gap-1">
            <Badge className="bg-primary/90 hover:bg-primary backdrop-blur-md shadow-sm rounded-lg px-2 py-0 h-5 text-[9px] font-black uppercase">
              {novel.status === "ongoing" ? t.dashboard.ongoing : t.dashboard.completed}
            </Badge>
          </div>

          {/* Bookmark button */}
          <button
            onClick={handleFavorite}
            className="absolute top-2 left-2 h-7 w-7 rounded-lg bg-background/70 backdrop-blur-md flex items-center justify-center border border-white/10 hover:bg-background/90 transition-colors"
            aria-label={novel.is_favorited ? t.novelDetail.removeFromFavorites : t.novelDetail.addToFavorites}
          >
            <Bookmark
              className={`h-3.5 w-3.5 transition-colors ${
                novel.is_favorited ? "fill-primary text-primary" : "text-muted-foreground"
              }`}
            />
          </button>

          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-white">
            <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[9px] font-black border border-white/10 uppercase">
              <BookOpen className="h-2.5 w-2.5" />
              {novel.chapters_count} {t.catalog.chapters}
            </div>
          </div>
        </div>
        <CardContent className="p-3 space-y-1">
          <h3 className="font-bold text-sm leading-tight group-hover:text-primary transition-colors line-clamp-2 min-h-[2.5rem]">
            {novel.title}
          </h3>
          <p className="text-[10px] text-muted-foreground font-bold truncate opacity-80 uppercase tracking-tighter">
            {novel.author_name || "Unknown author"}
          </p>
          {novel.tags && novel.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1 opacity-60">
              {novel.tags.slice(0, 2).map((tag) => (
                <span key={tag.id} className="text-[8px] font-black uppercase text-muted-foreground">
                  #{tag.name}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
};

export default NovelCard;
