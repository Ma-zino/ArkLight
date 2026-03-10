import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Book, Languages, Moon, Sun, Search, User, LayoutDashboard, LogOut, Shield, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { getMediaUrl } from "@/lib/utils";

const TopNav = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const displayName = user?.display_name || user?.username;
  const [searchQuery, setSearchQuery] = useState("");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const toggleLanguage = () => {
    setLanguage(language === "ar" ? "en" : "ar");
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const isCreatorOrAdmin = user?.role === "creator" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  return (
    <nav className="sticky top-0 z-50 glass border-b">
      <div className="container mx-auto px-4 py-2 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group flex-shrink-0">
          <div className="p-1.5 bg-primary rounded-lg group-hover:rotate-12 transition-transform shadow-lg shadow-primary/25">
            <Book className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-black tracking-tighter text-glow hidden sm:block">ArcLight</span>
        </Link>

        {/* Links & Global Search */}
        <div className="flex-1 flex items-center gap-4 max-w-2xl mx-auto pl-4 lg:pl-8">
          <div className="hidden md:flex items-center gap-6 text-sm font-semibold flex-shrink-0">
            <Link to="/catalog" className="hover:text-primary transition-colors">{t.nav.library}</Link>
            {isCreatorOrAdmin && (
              <Link to="/dashboard" className="hover:text-primary transition-colors">{t.nav.creatorDashboard}</Link>
            )}
            {isAdmin && (
              <Link to="/admin-panel" className="hover:text-primary transition-colors">{t.nav.adminPanel}</Link>
            )}
          </div>

          <form onSubmit={handleSearch} className="flex-1 max-w-sm relative">
            <div className={`absolute inset-y-0 ${language === 'ar' ? 'left-3' : 'right-3'} flex items-center pointer-events-none`}>
              <Search className="h-4 w-4 text-muted-foreground" />
            </div>
            <Input
              type="text"
              placeholder={t.home?.keywordSearch || 'Search...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`h-9 bg-background/50 border-input w-full rounded-full text-xs box-border ${language === 'ar' ? 'pl-9 pr-4' : 'pr-9 pl-4'}`}
            />
          </form>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 p-1 bg-muted rounded-full">
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="rounded-full h-8 w-8 hover:bg-background shadow-sm">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleLanguage} className="rounded-full h-8 w-8 hover:bg-background shadow-sm">
              <Languages className="h-4 w-4" />
            </Button>
          </div>

          <div className="h-6 w-px bg-border mx-1" />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 hover:opacity-80 transition-opacity outline-none">
                  {/* Avatar or initials */}
                  <div className="h-8 w-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[11px] font-black text-primary">
                        {(displayName || "?").slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-medium hidden sm:block">{displayName}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link to={`/profile/${user.username}`} className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    {t.nav.myProfile}
                  </Link>
                </DropdownMenuItem>
                {isCreatorOrAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="flex items-center gap-2">
                      <LayoutDashboard className="h-4 w-4" />
                      {t.nav.creatorDashboard}
                    </Link>
                  </DropdownMenuItem>
                )}
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin-panel" className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      {t.nav.adminPanel}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="flex items-center gap-2 text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4" />
                  {t.nav.signOut}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="shadow-lg shadow-primary/20">
                {t.nav.signIn}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default TopNav;
