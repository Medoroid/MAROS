"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Heart, Building2, Package, Clock, MapPin, Pill, Bell, Plus, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { Badge, RxBadge } from "@/components/ui";
import { MedicineThumb } from "@/components/maros";
import { cn } from "@/lib/utils";
import { egp, n, patientService } from "@/lib/services/patient";

export default function PatientDashboardPage() {
  const router = useRouter();
  const [summary, setSummary] = useState(null);
  const [profile, setProfile] = useState(null);
  const [saved, setSaved] = useState([]);
  const [history, setHistory] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      patientService.getDashboardSummary(),
      patientService.getProfile(),
      patientService.getSavedMedicines(),
      patientService.getSearchHistory(),
      patientService.getPharmacies({ limit: 3 }),
    ])
      .then(([nextSummary, nextProfile, nextSaved, nextHistory, nextPharmacies]) => {
        if (!active) return;
        setSummary(nextSummary);
        setProfile(nextProfile);
        setSaved(nextSaved);
        setHistory(nextHistory.slice(0, 6));
        setPharmacies(nextPharmacies);
      })
      .catch((error) => active && setLoadError(error.message || "تعذر تحميل لوحة التحكم"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const cartCount = summary?.cartCount ?? 0;
  const unread = summary?.unreadNotifications ?? 0;
  const savedMedsCount = summary?.favorites ?? saved.length;
  const recentSearches = history.map((item) => item.query).filter(Boolean);

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/patient/medicines?q=${encodeURIComponent(value)}` : "/patient/medicines");
  };

  if (loading) return <LoadingState message="جاري تحميل لوحة التحكم..." />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => window.location.reload()} />;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">مرحباً بعودتك، {profile?.name?.split(" ")[0] || "بك"}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              ابحث عن أدويتك، قارن الأسعار، واطلب التوصيل بكل سهولة
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild className="hidden sm:flex">
              <Link href="/patient/medicines">
                <Plus className="size-4 me-2" />
                بحث جديد
              </Link>
            </Button>
            <Button asChild className="hidden sm:flex">
              <Link href="/patient/cart">
                <Package className="size-4 me-2" />
                السلة ({cartCount})
              </Link>
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            icon={Search}
            label="عمليات البحث"
            value={history.length}
            color="blue"
            href="/patient/search-history"
          />
          <StatCard
            icon={Heart}
            label="أدوية محفوظة"
            value={savedMedsCount}
            color="red"
            href="/patient/saved-medicines"
          />
          <StatCard
            icon={Package}
            label="طلبات نشطة"
            value={summary?.activeOrders ?? 0}
            color="green"
            href="/patient/orders"
          />
          <StatCard
            icon={Bell}
            label="إشعارات غير مقروءة"
            value={unread}
            color="teal"
            href="/patient/notifications"
          />
        </div>
      </section>

      {/* Main Search Bar */}
      <section>
        <Card className="border-navy/20">
          <CardContent className="p-6">
            <form className="relative max-w-3xl mx-auto" onSubmit={submitSearch}>
              <Search className="absolute start-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث عن دواء بالاسم، المادة الفعالة، أو الشركة..."
                className="w-full h-14 rounded-lg border-2 border-navy/20 bg-background ps-12 pe-12 text-base outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 placeholder:text-muted-foreground"
                aria-label="البحث عن دواء"
              />
              <Button type="submit" className="absolute end-2 top-1/2 -translate-y-1/2 h-10 px-5" variant="primary">
                بحث
                <ArrowRight className="size-4 ms-2" />
              </Button>
            </form>
            <div className="flex flex-wrap justify-center gap-2 mt-4 text-sm text-muted-foreground">
              <span>بحث سريع:</span>
              {[
                { id: "pain", label: "مسكنات" },
                { id: "antibiotic", label: "مضادات حيوية" },
                { id: "vitamins", label: "فيتامينات" },
                { id: "heart", label: "أدوية الضغط" },
              ].map((cat) => (
                <Button key={cat.id} variant="ghost" size="sm" className="text-xs" asChild>
                  <Link href={`/patient/medicines?category=${cat.id}`}>{cat.label}</Link>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Recent Searches */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="size-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Clock className="size-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy">آخر عمليات البحث</h2>
              <p className="text-sm text-muted-foreground">اضغط لإعادة البحث</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/patient/search-history">عرض الكل <ArrowRight className="size-3 ms-1" /></Link>
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {recentSearches.length === 0 && (
            <p className="text-sm text-muted-foreground">لا يوجد سجل بحث بعد — ابدأ بالبحث عن دواء.</p>
          )}
          {recentSearches.map((search, i) => (
            <Button
              key={i}
              variant="outline"
              size="sm"
              asChild
              className="h-9"
            >
              <Link href={`/patient/medicines?q=${encodeURIComponent(search)}`}>
                <Search className="size-3.5 me-1" />
                {search}
              </Link>
            </Button>
          ))}
        </div>
      </section>

      {/* Saved Medicines */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="size-10 rounded-xl bg-red-100 flex items-center justify-center">
              <Heart className="size-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy">أدويتك المحفوظة</h2>
              <p className="text-sm text-muted-foreground">{savedMedsCount} دواء محفوظ</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/patient/saved-medicines">عرض الكل <ArrowRight className="size-3 ms-1" /></Link>
          </Button>
        </div>
        {savedMedsCount === 0 ? (
          <EmptyState
            illustration="favorites"
            title="لا توجد أدوية محفوظة"
            description="ابدأ بحفظ أدويتك المفضلة للوصول السريع إليها وتفعيل تنبيهات الأسعار."
            action={{
              label: "ابحث عن أدوية",
              onClick: () => router.push("/patient/medicines"),
              variant: "primary",
            }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {saved.slice(0, 4).map((entry) => {
              const med = entry.medicine;
              if (!med) return null;
              return <SavedMedicineCard key={med.id} medicine={med} />;
            })}
          </div>
        )}
      </section>

      {/* Nearby Pharmacies */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="size-10 rounded-xl bg-green-100 flex items-center justify-center">
              <Building2 className="size-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy">الصيدليات القريبة</h2>
              <p className="text-sm text-muted-foreground">{n(pharmacies.length)} صيدلية متاحة</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/patient/pharmacies">عرض الكل <ArrowRight className="size-3 ms-1" /></Link>
          </Button>
        </div>
        {pharmacies.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد صيدليات مسجلة حالياً.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pharmacies.slice(0, 3).map((pharmacy) => (
              <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />
            ))}
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="text-lg font-bold text-navy mb-4">اختصارات سريعة</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickActionCard
            icon={Search}
            label="بحث الأدوية"
            description="ابحث وقارن الأسعار"
            href="/patient/medicines"
            color="blue"
          />
          <QuickActionCard
            icon={Heart}
            label="محفوظاتي"
            description="أدويتك المفضلة"
            href="/patient/saved-medicines"
            color="red"
          />
          <QuickActionCard
            icon={Package}
            label="طلباتي"
            description="تتبع الطلبات النشطة"
            href="/patient/orders"
            color="green"
          />
          <QuickActionCard
            icon={MapPin}
            label="الصيدليات"
            description="ابحث عن صيدلية قريبة"
            href="/patient/pharmacies"
            color="teal"
          />
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, href }) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    red: "bg-red-50 text-red-600 border-red-100",
    green: "bg-green-50 text-green-600 border-green-100",
    teal: "bg-teal-50 text-teal-600 border-teal-100",
  };

  return (
    <Link href={href} className={cn("surface p-4 transition-all hover:shadow-md", colorClasses[color])}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <div className="size-12 rounded-xl flex items-center justify-center bg-white/50">
          <Icon className="size-6" />
        </div>
      </div>
    </Link>
  );
}

function SavedMedicineCard({ medicine }) {
  const referencePrice = medicine.price ?? medicine.referencePriceEgp ?? null;
  return (
    <Link href={`/patient/medicines/${medicine.id}`}>
      <Card className="p-4 transition-shadow hover:shadow-md">
        <div className="flex items-start gap-3">
          <MedicineThumb id={medicine.id} name={medicine.name} />
          <div className="flex-1 min-w-0 space-y-2">
            <h4 className="font-semibold text-navy truncate">{medicine.nameAr}</h4>
            <p className="text-sm text-muted-foreground">{medicine.activeIngredient} • {medicine.strength}</p>
            <div className="flex items-center gap-2">
              {medicine.requiresPrescription && <RxBadge />}
              {referencePrice && <span className="text-sm font-bold text-teal">{egp(referencePrice)}</span>}
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function PharmacyCard({ pharmacy }) {
  return (
    <Link href={`/patient/pharmacies/${pharmacy.id}`}>
      <Card className="p-4 transition-shadow hover:shadow-md">
        <div className="flex items-start gap-3">
          <div className="size-12 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
            <Building2 className="size-6 text-green-600" />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <h4 className="font-semibold text-navy">{pharmacy.name}</h4>
            <p className="text-sm text-muted-foreground">{pharmacy.area}</p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {pharmacy.distanceKm !== undefined && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" />
                  {n(pharmacy.distanceKm)} كم
                </span>
              )}
              <span className="flex items-center gap-1">
                <Pill className="size-3" />
                {egp(pharmacy.deliveryFee || 0)} توصيل
              </span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function QuickActionCard({ icon: Icon, label, description, href, color }) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    red: "bg-red-50 text-red-600 border-red-100",
    green: "bg-green-50 text-green-600 border-green-100",
    teal: "bg-teal-50 text-teal-600 border-teal-100",
  };

  return (
    <Link href={href} className={cn("surface p-4 text-center transition-all hover:shadow-md hover:-translate-y-1", colorClasses[color])}>
      <div className="size-12 rounded-xl flex items-center justify-center mx-auto mb-3 bg-white/50">
        <Icon className="size-6" />
      </div>
      <h3 className="font-semibold text-navy">{label}</h3>
      <p className="text-sm text-muted-foreground mt-1">{description}</p>
    </Link>
  );
}