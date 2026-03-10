import { createContext, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { UserProfile } from "@/types/auth";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  setTokens: (access: string, refresh: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const profile = await api.get<UserProfile>("/auth/profile/");
      setUser(profile);
    } catch (error) {
      console.error("Profile fetch failed", error);
      setUser(null);
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
    }
  }, []);

  const setTokens = useCallback(
    async (access: string, refresh: string) => {
      localStorage.setItem("accessToken", access);
      localStorage.setItem("refreshToken", refresh);
      await fetchProfile();
    },
    [fetchProfile]
  );

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    setUser(null);
  };

  const refreshProfile = async () => {
    await fetchProfile();
  };

  useEffect(() => {
    (async () => {
      await fetchProfile();
      setIsLoading(false);
    })();
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{ user, isLoading, setTokens, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};