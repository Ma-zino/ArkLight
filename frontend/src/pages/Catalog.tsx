import { useMemo, useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import NovelCard from "@/components/NovelCard";
import { useNovels, useTags } from "@/hooks/useLibrary";
import TopNav from "@/components/TopNav";
import { useLanguage } from "@/context/LanguageContext";

const Catalog = () => {
  const { data: novels = [], isLoading } = useNovels();
  const { data: tags = [] } = useTags();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("search") || "");
  const [selectedTag, setSelectedTag] = useState("all");
  const [sortBy, setSortBy] = useState("chapters");
  const { t } = useLanguage();

  // Sync URL search param → local state whenever the param changes (e.g. TopNav search)
  useEffect(() => {
    const q = searchParams.get("search") || "";
    setSearchQuery(q);
  }, [searchParams]);

  const filteredNovels = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const bySearch = novels.filter((novel) => {
      const target = `${novel.title} ${novel.author_name}`.toLowerCase();
      return target.includes(query);
    });

    const byTag = selectedTag === "all"
      ? bySearch
      : bySearch.filter((novel) => novel.tags.some((tag) => tag.slug === selectedTag));

    return [...byTag].sort((a, b) => {
      if (sortBy === "chapters") {
        return b.chapters_count - a.chapters_count;
      }
      if (sortBy === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return a.title.localeCompare(b.title);
    });
  }, [novels, searchQuery, selectedTag, sortBy]);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4 mb-4">
            <Link to="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-foreground">{t.catalog.title}</h1>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t.catalog.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={selectedTag} onValueChange={setSelectedTag}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder={t.catalog.filterTag} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.catalog.allTags}</SelectItem>
                {tags.map((tag) => (
                  <SelectItem key={tag.id} value={tag.slug}>
                    {tag.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder={t.catalog.sort} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="chapters">{t.catalog.mostChapters}</SelectItem>
                <SelectItem value="newest">{t.catalog.newest}</SelectItem>
                <SelectItem value="title">{t.catalog.titleAZ}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <p className="text-center text-muted-foreground">{t.catalog.loading}</p>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-muted-foreground">{filteredNovels.length} {t.catalog.results}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredNovels.map((novel) => (
                <NovelCard key={novel.id} novel={novel} />
              ))}
            </div>

            {filteredNovels.length === 0 && (
              <div className="text-center py-16">
                <p className="text-xl text-muted-foreground">{t.catalog.noResults}</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Catalog;
