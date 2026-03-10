import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getMediaUrl(path: string | null) {
  if (!path) return "/placeholder.jpg";
  if (path.startsWith("http")) return path;
  return `http://localhost:8000${path}`;
}
