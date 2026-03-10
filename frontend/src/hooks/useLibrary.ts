import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Arc, Chapter, Comment, NovelDetail, NovelListItem, Tag } from "@/types/library";

export const useNovels = () =>
  useQuery<NovelListItem[]>({
    queryKey: ["novels"],
    queryFn: () => api.get<NovelListItem[]>("/library/novels/"),
  });

export const useNovel = (slug?: string) =>
  useQuery<NovelDetail>({
    queryKey: ["novel", slug],
    enabled: Boolean(slug),
    queryFn: () => api.get<NovelDetail>(`/library/novels/${slug}/`),
  });

export const useNovelChapters = (slug?: string) =>
  useQuery<Chapter[]>({
    queryKey: ["chapters", slug],
    enabled: Boolean(slug),
    queryFn: () => api.get<Chapter[]>(`/library/chapters/?novel=${slug}`),
  });

export const useChapter = (chapterId?: string) =>
  useQuery<Chapter>({
    queryKey: ["chapter", chapterId],
    enabled: Boolean(chapterId),
    queryFn: () => api.get<Chapter>(`/library/chapters/${chapterId}/`),
  });

export const useTags = () =>
  useQuery<Tag[]>({
    queryKey: ["tags"],
    queryFn: () => api.get<Tag[]>("/library/tags/"),
  });

export const useRecentChapters = (limit = 10) =>
  useQuery<Chapter[]>({
    queryKey: ["recent-chapters", limit],
    queryFn: () => api.get<Chapter[]>(`/library/chapters/?ordering=-published_at&limit=${limit}`),
  });

// ─── Arc queries ──────────────────────────────────────────────────────────────

export const useArcs = (novelId?: number) =>
  useQuery<Arc[]>({
    queryKey: ["arcs", novelId],
    enabled: Boolean(novelId),
    queryFn: () => api.get<Arc[]>(`/library/arcs/?novel=${novelId}`),
  });

export const useCreateArc = (novelId: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { novel: number; title: string; order: number; summary?: string }) =>
      api.post<Arc>("/library/arcs/", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["arcs", novelId] });
      qc.invalidateQueries({ queryKey: ["novels"] });
    },
  });
};

// ─── Reviews ─────────────────────────────────────────────────────────────────

export interface Review {
  id: number;
  username: string;
  display_name: string;
  rating_writing: number;
  rating_updates: number;
  rating_story: number;
  rating_character: number;
  rating_world: number;
  rating: number;
  text: string;
  created_at: string;
}

export const useReviews = (novelSlug?: string) =>
  useQuery<Review[]>({
    queryKey: ["reviews", novelSlug],
    enabled: Boolean(novelSlug),
    queryFn: () => api.get<Review[]>(`/library/reviews/?novel=${novelSlug}`),
  });

export const useSubmitReview = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      novel: number;
      rating_writing: number;
      rating_updates: number;
      rating_story: number;
      rating_character: number;
      rating_world: number;
      text: string;
    }) => api.post<Review>("/library/reviews/", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews", novelSlug] });
      qc.invalidateQueries({ queryKey: ["novel", novelSlug] });
    },
  });
};

// ─── Arc mutations ────────────────────────────────────────────────────────────

export const useUpdateArc = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; title?: string; summary?: string }) =>
      api.patch(`/library/arcs/${id}/`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["novel", novelSlug] }),
  });
};

export const useDeleteArc = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/library/arcs/${id}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["novel", novelSlug] });
      qc.invalidateQueries({ queryKey: ["chapters", novelSlug] });
    },
  });
};

// ─── Chapter mutations ────────────────────────────────────────────────────────

export const useUpdateChapter = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; title?: string; content?: string; number?: number }) =>
      api.patch(`/library/chapters/${id}/`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["novel", novelSlug] });
      qc.invalidateQueries({ queryKey: ["chapters", novelSlug] });
    },
  });
};

export const useDeleteChapter = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/library/chapters/${id}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["novel", novelSlug] });
      qc.invalidateQueries({ queryKey: ["chapters", novelSlug] });
    },
  });
};

// ─── Favorites ────────────────────────────────────────────────────────────────

export const useFavorites = () =>
  useQuery<NovelListItem[]>({
    queryKey: ["favorites"],
    queryFn: () => api.get<NovelListItem[]>("/library/favorites/"),
  });

export const useFavoriteToggle = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post<{ favorited: boolean; favorites_count: number }>(
        `/library/novels/${novelSlug}/favorite/`,
        {}
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["novel", novelSlug] });
      qc.invalidateQueries({ queryKey: ["novels"] });
      qc.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
};

// ─── Comments ────────────────────────────────────────────────────────────────

export const useNovelComments = (novelSlug?: string) =>
  useQuery<Comment[]>({
    queryKey: ["novel-comments", novelSlug],
    enabled: Boolean(novelSlug),
    queryFn: () => api.get<Comment[]>(`/library/novels/${novelSlug}/comments/`),
  });

export const useChapterComments = (chapterId?: string) =>
  useQuery<Comment[]>({
    queryKey: ["chapter-comments", chapterId],
    enabled: Boolean(chapterId),
    queryFn: () => api.get<Comment[]>(`/library/chapters/${chapterId}/comments/`),
  });

export const usePostNovelComment = (novelSlug: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { content: string; parent?: number }) =>
      api.post<Comment>(`/library/novels/${novelSlug}/comments/`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["novel-comments", novelSlug] }),
  });
};

export const usePostChapterComment = (chapterId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { content: string; parent?: number }) =>
      api.post<Comment>(`/library/chapters/${chapterId}/comments/`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["chapter-comments", chapterId] }),
  });
};

export const useDeleteComment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/library/comments/${id}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["novel-comments"] });
      qc.invalidateQueries({ queryKey: ["chapter-comments"] });
    },
  });
};

// ─── Public profile ──────────────────────────────────────────────────────────

export interface PublicProfile {
  id: number;
  username: string;
  display_name: string;
  role: string;
  date_joined: string;
  novels_count: number;
  avatar_initials: string;
  avatar_url: string | null;
}

export const usePublicProfile = (username?: string) =>
  useQuery<PublicProfile>({
    queryKey: ["profile", username],
    enabled: Boolean(username),
    queryFn: () => api.get<PublicProfile>(`/auth/profile/${username}/`),
  });
