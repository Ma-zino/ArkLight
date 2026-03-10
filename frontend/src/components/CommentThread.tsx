import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Trash2, CornerDownRight, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/hooks/useAuth";
import {
  useNovelComments,
  useChapterComments,
  usePostNovelComment,
  usePostChapterComment,
  useDeleteComment,
} from "@/hooks/useLibrary";
import { Comment } from "@/types/library";

interface Props {
  novelSlug?: string;
  chapterId?: string;
  isRtl?: boolean;
}

function Initials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const letters =
    parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  return (
    <div className="h-8 w-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0">
      <span className="text-[10px] font-black text-primary">{letters}</span>
    </div>
  );
}

interface CommentRowProps {
  comment: Comment;
  onDelete: (id: number) => void;
  onReply: (parentId: number) => void;
  currentUsername?: string;
  currentRole?: string;
  isRtl: boolean;
}

function CommentRow({ comment, onDelete, onReply, currentUsername, currentRole, isRtl }: CommentRowProps) {
  const { t } = useLanguage();
  const [showReplies, setShowReplies] = useState(false);
  const canDelete =
    currentUsername === comment.username || currentRole === "admin";

  return (
    <div className="space-y-2">
      <div className="flex gap-3 group">
        <Initials name={comment.display_name} />
        <div className="flex-1 min-w-0">
          <div className="bg-muted/30 rounded-xl px-4 py-3 border border-border/50">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-bold text-foreground">{comment.display_name}</span>
              <span className="text-[10px] text-muted-foreground">
                {new Date(comment.created_at).toLocaleDateString()}
              </span>
            </div>
            <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap break-words">
              {comment.content}
            </p>
          </div>
          <div className={`flex items-center gap-3 mt-1 px-1 ${isRtl ? "flex-row-reverse" : ""}`}>
            {currentUsername && (
              <button
                onClick={() => onReply(comment.id)}
                className="text-[11px] font-bold text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
              >
                <CornerDownRight className="h-3 w-3" />
                {t.comments.reply}
              </button>
            )}
            {comment.replies.length > 0 && (
              <button
                onClick={() => setShowReplies((v) => !v)}
                className="text-[11px] font-bold text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
              >
                {showReplies ? (
                  <><ChevronUp className="h-3 w-3" />{t.comments.hideReplies}</>
                ) : (
                  <><ChevronDown className="h-3 w-3" />{t.comments.showReplies} ({comment.replies.length})</>
                )}
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => onDelete(comment.id)}
                className="text-[11px] font-bold text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1 opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
                {t.comments.delete}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Replies */}
      {showReplies && comment.replies.length > 0 && (
        <div className={`space-y-2 ${isRtl ? "mr-11" : "ml-11"}`}>
          {comment.replies.map((reply) => (
            <div key={reply.id} className="flex gap-3 group">
              <Initials name={reply.display_name} />
              <div className="flex-1 min-w-0">
                <div className="bg-muted/20 rounded-xl px-4 py-3 border border-border/40">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-foreground">{reply.display_name}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(reply.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap break-words">
                    {reply.content}
                  </p>
                </div>
                {(currentUsername === reply.username || currentRole === "admin") && (
                  <button
                    onClick={() => onDelete(reply.id)}
                    className="text-[11px] font-bold text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1 mt-1 px-1 opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                    {t.comments.delete}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentThread({ novelSlug, chapterId, isRtl = false }: Props) {
  const { t } = useLanguage();
  const { user } = useAuth();

  const { data: comments = [], isLoading } = novelSlug
    ? useNovelComments(novelSlug)
    : useChapterComments(chapterId);

  const postNovel = novelSlug ? usePostNovelComment(novelSlug) : null;
  const postChapter = chapterId ? usePostChapterComment(chapterId) : null;
  const postMutation = postNovel ?? postChapter!;

  const deleteComment = useDeleteComment();

  const [text, setText] = useState("");
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");

  const handlePost = () => {
    if (!text.trim()) return;
    postMutation.mutate(
      { content: text.trim() },
      { onSuccess: () => setText("") }
    );
  };

  const handleReply = (parentId: number) => {
    if (!replyText.trim()) return;
    postMutation.mutate(
      { content: replyText.trim(), parent: parentId },
      {
        onSuccess: () => {
          setReplyText("");
          setReplyingTo(null);
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    deleteComment.mutate(id);
  };

  return (
    <div className={`space-y-6 ${isRtl ? "rtl" : "ltr"}`} dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h3 className="text-xl font-black">
          {chapterId ? t.comments.chapterComments : t.comments.title}
        </h3>
        <span className="text-muted-foreground text-sm font-bold bg-muted px-2 py-0.5 rounded-full">
          {isLoading ? "..." : comments.length}
        </span>
      </div>

      {/* Post box */}
      {user ? (
        <div className="flex gap-3">
          <Initials name={user.display_name || user.username} />
          <div className="flex-1 space-y-2">
            <Textarea
              placeholder={t.comments.placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              className="bg-muted/20 border-border/50 resize-none text-sm"
            />
            <Button
              size="sm"
              onClick={handlePost}
              disabled={!text.trim() || postMutation.isPending}
              className="font-bold"
            >
              {postMutation.isPending ? "..." : t.comments.post}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 py-4 px-5 bg-muted/30 rounded-xl border border-border/40">
          <MessageCircle className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground font-semibold">
            {t.comments.loginToComment}
          </span>
          <Link to="/auth">
            <Button size="sm" variant="outline" className="ms-auto font-bold">
              {t.nav.signIn}
            </Button>
          </Link>
        </div>
      )}

      {/* Comment list */}
      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="animate-pulse flex gap-3">
              <div className="h-8 w-8 rounded-full bg-muted flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 bg-muted rounded" />
                <div className="h-12 bg-muted rounded-xl" />
              </div>
            </div>
          ))
        ) : comments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            {t.comments.noComments}
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id}>
              <CommentRow
                comment={comment}
                onDelete={handleDelete}
                onReply={(parentId) => {
                  setReplyingTo(parentId);
                  setReplyText("");
                }}
                currentUsername={user?.username}
                currentRole={user?.role}
                isRtl={isRtl}
              />
              {replyingTo === comment.id && (
                <div className={`flex gap-3 mt-3 ${isRtl ? "mr-11" : "ml-11"}`}>
                  <Initials name={user?.display_name || user?.username || ""} />
                  <div className="flex-1 space-y-2">
                    <Textarea
                      placeholder={t.comments.replyPlaceholder}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={2}
                      className="bg-muted/20 border-border/50 resize-none text-sm"
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleReply(comment.id)}
                        disabled={!replyText.trim() || postMutation.isPending}
                        className="font-bold"
                      >
                        {t.comments.reply}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setReplyingTo(null)}
                      >
                        {t.novelDetail.cancel}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
