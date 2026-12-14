"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Clock, Trash2, X, Filter, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, CategoryBadge } from "@/components/ui";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { n } from "@/lib/data";
import { mockPatientService } from "@/services/mock/patient.service";

const categoryLabels = {
  pain: "مسكنات",
  cold: "برد",
  stomach: "معدة",
  heart: "قلب",
  antibiotic: "مضادات",
  vitamins: "فيتامينات",
  mental: "نفسية",
  diabetes: "سكري",
  dermatology: "جلدية",
  eye: "عيون",
  respiratory: "تنفسي",
};

export default function SearchHistoryClient() {
  const router = useRouter();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const loadHistory = async () => {
    setLoading(true);
    try {
      const h = await mockPatientService.getSearchHistory();
      setHistory(h);
    } catch (error) {
      console.error("Error loading search history:", error);
      toast.error("فشل تحميل سجل البحث");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadHistory(), 0);
    return () => clearTimeout(timer);
  }, []);

  const removeFromHistory = async (item) => {
    try {
      if (item.id) {
        await mockPatientService.deleteSearchHistory(item.id);
      } else {
        const fresh = await mockPatientService.getSearchHistory();
        const match = fresh.find((entry) => entry.query === item.query);
        if (match) await mockPatientService.deleteSearchHistory(match.id);
      }
      setHistory(prev => prev.filter(h => (item.id ? h.id !== item.id : h.query !== item.query)));
      toast.success("تم الحذف من السجل");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const clearAllHistory = async () => {
    try {
      await mockPatientService.clearSearchHistory();
      setHistory([]);
      toast.success("تم مسح سجل البحث بالكامل");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const repeatSearch = (item) => {
    const params = new URLSearchParams();
    if (item.query) params.set("q", item.query);
    if (item.filters?.category) params.set("category", item.filters.category);
    if (item.filters?.form) params.set("form", item.filters.form);
    router.push(`/patient/medicines?${params.toString()}`);
  };

  const filteredHistory = history.filter(h => 
    h.query.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return <SearchHistorySkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">سجل البحث</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {history.length} عملية بحث سابقة
          </p>
        </div>
        {history.length > 0 && (
          <Button variant="outline" onClick={clearAllHistory} className="gap-2">
            <Trash2 className="size-4" />
            مسح السجل بالكامل
          </Button>
        )}
      </div>

      {/* Search Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-md">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="تصفية السجل..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-lg border bg-background ps-10 pe-3 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10"
            />
          </div>
        </CardContent>
      </Card>

      {/* History List */}
      {filteredHistory.length === 0 ? (
        <EmptyState
          illustration="search"
          title={history.length === 0 ? "سجل البحث فارغ" : "لا توجد نتائج مطابقة"}
          description={history.length === 0 
            ? "ابدأ بالبحث عن الأدوية وسيظهر سجلك هنا تلقائياً"
            : "جرب كلمات بحث مختلفة"}
          action={{
            label: history.length === 0 ? "ابدأ البحث" : "مسح التصفية",
            onClick: () => { setSearchQuery(""); router.push("/patient/medicines"); },
            variant: "primary",
          }}
        />
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((item, index) => (
            <SearchHistoryItem key={item.id || index} item={item} onRepeat={repeatSearch} onRemove={removeFromHistory} />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchHistoryItem({ item, onRepeat, onRemove }) {
  const timeAgo = getTimeAgo(item.searchedAt);
  
  return (
    <Card className="p-3 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-4">
        <div className="size-10 rounded-lg bg-muted/50 flex items-center justify-center flex-shrink-0">
          <Clock className="size-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0 flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-navy truncate">{item.query}</span>
              {item.filters?.category && (
                <CategoryBadge category={item.filters.category} />
              )}
              {item.filters?.form && (
                <Badge variant="outline" size="sm">{item.filters.form}</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {item.resultsCount} نتيجة • {timeAgo}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="outline" size="sm" onClick={() => onRepeat(item)} className="gap-1">
              <Search className="size-3.5" />
              بحث مجدداً
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onRemove(item)} className="text-destructive" aria-label={`حذف ${item.query} من السجل`}>
              <X className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function getTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "الآن";
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays < 7) return `منذ ${diffDays} يوم`;
  if (diffDays < 30) return `منذ ${Math.floor(diffDays / 7)} أسبوع`;
  return date.toLocaleDateString("ar-EG");
}

function SearchHistorySkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[...Array(5)].map((_, i) => (
        <Card key={i} className="p-3">
          <div className="flex items-center gap-4">
            <Skeleton className="size-10 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-9 w-24" />
          </div>
        </Card>
      ))}
    </div>
  );
}