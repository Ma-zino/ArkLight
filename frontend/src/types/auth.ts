export interface UserProfile {
  id: number;
  username: string;
  email: string;
  display_name: string;
  role: "reader" | "creator" | "vip" | "admin";
  first_name: string;
  last_name: string;
  avatar_url: string | null;
}