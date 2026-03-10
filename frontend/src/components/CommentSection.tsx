import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Star, MessageSquare, User, Lock, AlertCircle, Pencil } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import { useReviews, useSubmitReview } from "@/hooks/useLibrary";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

interface CommentSectionProps {
  novelId: number;
  novelSlug: string;
  isRtl?: boolean;
}

const StarRating = ({ rating, setRating, readonly = false }: { rating: number, setRating?: (r: number) => void, readonly?: boolean }) => {
  return (
    <div className="flex gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => setRating && setRating(star)}
          className={`${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} transition-transform`}
        >
          <Star
            className={`h-4 w-4 ${star <= rating ? "fill-primary text-primary" : "text-muted-foreground/30 fill-transparent"
              }`}
          />
        </button>
      ))}
    </div>
  );
};

const ReadOnlyStars = ({ rating }: { rating: number }) => {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <div className="flex gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((star) => {
        if (star <= Math.floor(rounded)) {
          return <Star key={star} className="h-4 w-4 fill-primary text-primary" />;
        } else if (star === Math.ceil(rounded) && rounded % 1 !== 0) {
          return (
            <div key={star} className="relative">
              <Star className="h-4 w-4 text-muted-foreground/30" />
              <div className="absolute inset-0 overflow-hidden w-1/2">
                <Star className="h-4 w-4 fill-primary text-primary" />
              </div>
            </div>
          );
        }
        return <Star key={star} className="h-4 w-4 text-muted-foreground/30 fill-transparent" />;
      })}
    </div>
  );
};

export default function CommentSection({ novelId, novelSlug, isRtl }: CommentSectionProps) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data: reviews = [], isLoading } = useReviews(novelSlug);
  const submitReview = useSubmitReview(novelSlug);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [text, setText] = useState("");
  const [ratings, setRatings] = useState({
    rating_writing: 0,
    rating_updates: 0,
    rating_story: 0,
    rating_character: 0,
    rating_world: 0,
  });

  const [error, setError] = useState("");

  const hasReviewed = user ? reviews.some((r) => r.username === user.username) : false;

  const currentScore = useMemo(() => {
    const vals = Object.values(ratings);
    const sum = vals.reduce((a, b) => a + b, 0);
    const filled = vals.filter(v => v > 0).length;
    if (filled === 0) return 0;
    return (sum / 5).toFixed(1);
  }, [ratings]);

  const stats = useMemo(() => {
    if (reviews.length === 0) return { avg: 0, writing: 0, updates: 0, story: 0, character: 0, world: 0 };
    const sum = (key: keyof typeof ratings) => reviews.reduce((acc, r) => acc + (r[key] as number), 0);
    const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;

    return {
      avg: avg,
      writing: sum('rating_writing') / reviews.length,
      updates: sum('rating_updates') / reviews.length,
      story: sum('rating_story') / reviews.length,
      character: sum('rating_character') / reviews.length,
      world: sum('rating_world') / reviews.length,
    };
  }, [reviews]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (Object.values(ratings).some(v => v === 0)) {
      setError("Please rate all categories before submitting.");
      return;
    }

    if (text.trim().length < 70) {
      setError("Review must be at least 70 characters long.");
      return;
    }

    submitReview.mutate(
      {
        novel: novelId,
        ...ratings,
        text: text.trim(),
      },
      {
        onSuccess: () => {
          setText("");
          setError("");
          setIsDialogOpen(false);
          setRatings({
            rating_writing: 0,
            rating_updates: 0,
            rating_story: 0,
            rating_character: 0,
            rating_world: 0,
          });
        },
        onError: (err: any) => {
          setError(err.response?.data?.non_field_errors?.[0] || "Failed to submit review.");
        },
      }
    );
  };

  const updateRating = (key: keyof typeof ratings, val: number) => {
    setRatings(prev => ({ ...prev, [key]: val }));
    setError("");
  };

  return (
    <div className={`space-y-8 ${isRtl ? "rtl" : "ltr"}`} dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <MessageSquare className="h-6 w-6 text-primary" />
        <h3 className="text-2xl font-black">{t.reviews.readerTitle}</h3>
        <span className="text-muted-foreground text-sm font-bold bg-muted px-2 py-0.5 rounded-full">
          {reviews.length}
        </span>
      </div>

      {/* RATING SUMMARY CARD */}
      <Card className="glass-card shadow-lg border-primary/10 overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x rtl:divide-x-reverse border-border">

            {/* Stats list */}
            <div className="flex-1 p-6 space-y-4">
              <div className="flex items-center gap-4 mb-6">
                <span className="text-xl font-bold">{reviews.length} {t.reviews.reviewsCount}</span>
                <ReadOnlyStars rating={stats.avg} />
                <span className="text-2xl font-black text-primary">{stats.avg > 0 ? stats.avg.toFixed(1) : "0.0"}</span>
              </div>

              <div className="space-y-3">
                {[
                  { label: t.reviews.writingQuality, val: stats.writing },
                  { label: t.reviews.stabilityOfUpdates, val: stats.updates },
                  { label: t.reviews.storyDevelopment, val: stats.story },
                  { label: t.reviews.characterDesign, val: stats.character },
                  { label: t.reviews.worldBackground, val: stats.world },
                ].map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm font-semibold max-w-sm">
                    <span className="text-muted-foreground">{item.label}</span>
                    <ReadOnlyStars rating={item.val} />
                  </div>
                ))}
              </div>
            </div>

            {/* CTA action area */}
            <div className="md:w-1/3 p-6 flex flex-col items-center justify-center bg-primary/5 min-h-[200px] gap-4">
              <p className="text-sm font-bold text-center text-muted-foreground">{t.reviews.shareThoughts || 'Share your thoughts with others'}</p>

              {user ? (
                hasReviewed ? (
                  <div className="bg-muted px-4 py-2 rounded-lg flex items-center gap-2">
                    <Pencil className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold">{t.reviews.reviewSaved}</span>
                  </div>
                ) : (
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="px-8 font-black shadow-lg shadow-primary/25 rounded-full" size="lg">
                        <MessageSquare className={`${isRtl ? 'ml-2' : 'mr-2'} h-4 w-4`} />
                        {t.reviews.writeReview}
                      </Button>
                    </DialogTrigger>

                    <DialogContent className="sm:max-w-[600px] border-none shadow-2xl glass-card">
                      <form onSubmit={handleSubmit}>
                        <DialogHeader className="mb-6">
                          <DialogTitle className="text-2xl font-black flex items-center gap-2">
                            {t.reviews.writeReview}
                          </DialogTitle>
                        </DialogHeader>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-background/50 p-4 rounded-xl border border-white/10 mb-6">
                          <div className="space-y-4">
                            {[
                              { key: 'rating_writing', label: t.reviews.writingQuality },
                              { key: 'rating_updates', label: t.reviews.stabilityOfUpdates },
                              { key: 'rating_story', label: t.reviews.storyDevelopment },
                              { key: 'rating_character', label: t.reviews.characterDesign },
                              { key: 'rating_world', label: t.reviews.worldBackground },
                            ].map((item) => (
                              <div key={item.key} className="flex justify-between items-center">
                                <span className="text-sm font-semibold">{item.label}</span>
                                <StarRating
                                  rating={ratings[item.key as keyof typeof ratings]}
                                  setRating={(val) => updateRating(item.key as keyof typeof ratings, val)}
                                />
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-col items-center justify-center bg-card rounded-lg border border-border p-4 shadow-inner">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">{t.reviews.totalScore}</span>
                            <span className="text-5xl font-black text-primary mb-2">{currentScore}</span>
                            <StarRating rating={parseFloat(String(currentScore))} readonly />
                          </div>
                        </div>

                        <div className="space-y-4 mb-6">
                          <Textarea
                            value={text}
                            onChange={(e) => {
                              setText(e.target.value);
                              setError("");
                            }}
                            placeholder={t.reviews.placeholder}
                            className="min-h-[160px] resize-y bg-background/50 border-white/10 text-sm"
                          />
                          <div className={`text-xs font-bold ${text.length < 70 ? 'text-destructive' : 'text-primary'}`}>
                            {text.length} / 70 {t.dashboard?.language === 'ar' || isRtl ? 'حرف' : 'characters'}
                          </div>

                          {error && (
                            <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 p-3 rounded-lg font-bold">
                              <AlertCircle className="h-4 w-4" />
                              <p>{error}</p>
                            </div>
                          )}
                        </div>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setIsDialogOpen(false)}
                          >
                            {t.novelDetail.cancel}
                          </Button>
                          <Button
                            type="submit"
                            disabled={submitReview.isPending || text.length < 70 || Object.values(ratings).some(v => v === 0)}
                            className="px-8 font-black"
                          >
                            {submitReview.isPending ? "..." : t.reviews.submit}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                )
              ) : (
                <div className="flex items-center gap-2 text-muted-foreground font-semibold bg-muted px-4 py-2 rounded-lg">
                  <Lock className="h-4 w-4" />
                  {t.reviews.loginRequired}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* REVIEWS LIST */}
      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="animate-pulse flex gap-4 p-6 glass-card rounded-xl">
              <div className="h-10 w-10 bg-muted rounded-full" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-32 bg-muted rounded" />
                <div className="h-16 w-full bg-muted rounded" />
              </div>
            </div>
          ))
        ) : reviews.length === 0 ? (
          <div className="text-center py-12 glass-card rounded-xl">
            <MessageSquare className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-lg font-bold text-muted-foreground">{t.reviews.noReviews}</p>
          </div>
        ) : (
          reviews.map((review) => (
            <Card key={review.id} className="glass-card border-none hover:bg-white/5 transition-colors">
              <CardContent className="p-4 sm:p-6 flex gap-4">
                <div className="hidden sm:flex h-12 w-12 rounded-full bg-primary/10 items-center justify-center flex-shrink-0 border border-primary/20">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm sm:text-base text-foreground break-all">
                        {review.display_name}
                      </h4>
                      <span className="text-[10px] uppercase font-black tracking-widest text-primary bg-primary/10 px-2 py-0.5 rounded-sm">
                        {t.reviews.userReader}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground font-semibold">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mb-4 inline-block bg-background/50 px-3 py-1.5 rounded-lg border border-border">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-primary leading-none text-lg">
                        {review.rating.toFixed(1)}
                      </span>
                      <ReadOnlyStars rating={review.rating} />
                    </div>
                  </div>
                  <p className="text-sm font-medium text-foreground/80 leading-relaxed whitespace-pre-wrap break-words">
                    {review.text}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}