import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: "reader" | "creator" | "vip" | "admin";
  date_joined: string;
  is_active: boolean;
  novels_count: number;
}

export interface AdminStats {
  total_users: number;
  total_novels: number;
  total_chapters: number;
  total_comments: number;
  new_users_week: number;
  new_novels_week: number;
}

export const useAdminUsers = () =>
  useQuery<AdminUser[]>({
    queryKey: ["admin-users"],
    queryFn: () => api.get<AdminUser[]>("/auth/users/"),
  });

export const useAdminStats = () =>
  useQuery<AdminStats>({
    queryKey: ["admin-stats"],
    queryFn: () => api.get<AdminStats>("/auth/admin/stats/"),
  });

export const useAdminUpdateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; role?: string; is_active?: boolean }) =>
      api.patch<AdminUser>(`/auth/users/${id}/`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
};

export const useAdminDeleteUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/auth/users/${id}/`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
};

export const useAdminToggleFeature = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) =>
      api.post<{ featured: boolean }>(`/library/novels/${slug}/toggle-feature/`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["novels"] });
    },
  });
};

export const useAdminDeleteNovel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => api.delete(`/library/novels/${slug}/`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["novels"] }),
  });
};
