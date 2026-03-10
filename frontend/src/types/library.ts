export interface Tag {
  id: number;
  name: string;
  slug: string;
}

export interface Chapter {
  id: number;
  novel: number;
  novel_title: string;
  novel_slug: string;
  arc: number | null;
  arc_title?: string | null;
  number: number;
  title: string;
  content: string;
  word_count: number;
  view_count: number;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Arc {
  id: number;
  title: string;
  order: number;
  summary: string;
  chapters: Chapter[];
}

export interface NovelListItem {
  id: number;
  title: string;
  slug: string;
  author_id: number;
  author_name: string;
  summary: string;
  cover_image: string;
  status: string;
  work_type: string;
  language_code: string;
  tags: Tag[];
  chapters_count: number;
  avg_rating: number | null;
  reviews_count: number;
  favorites_count: number;
  comments_count: number;
  is_favorited: boolean;
  view_count: number;
  featured: boolean;
  published_at: string | null;
  created_at: string;
}

export interface NovelDetail extends NovelListItem {
  description: string;
  arcs: Arc[];
  reviews: import("@/hooks/useLibrary").Review[];
  updated_at: string;
}

export interface Comment {
  id: number;
  username: string;
  display_name: string;
  content: string;
  parent: number | null;
  replies: Comment[];
  created_at: string;
}
