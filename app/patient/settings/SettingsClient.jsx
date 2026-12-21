"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, Shield, Globe, Palette, Trash2, RefreshCw, LogOut, Moon, Sun, Save, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Switch } from "@/components/ui";
import { Select } from "@/components/ui";
import { Badge } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { Skeleton } from "@/components/ui";
import { mockPatientService } from "@/services/mock/patient.service";
import { mockAuthService } from "@/lib/auth/auth-service";
import { ChangePasswordCard } from "@/components/change-password-card";
import { cn } from "@/lib/utils";

export default function SettingsClient() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState({
    notifications: {
      push: true,
      email: true,
      sms: false,
      orderUpdates: true,
      priceAlerts: true,
      promotions: false,
    },
    privacy: {
      profileVisibility: "private",
      searchHistory: true,
      analytics: false,
    },
    appearance: {
      theme: "system",
      language: "ar",
      compactMode: false,
    },
  });

  const loadProfile = async () => {
    setLoading(true);
    try {
      const auth = await mockAuthService.getCurrentUser();
      const patient = await mockPatientService.getProfile();
      setProfile({ ...auth, ...patient });
      if (patient?.preferences) {
        setSettings((prev) => ({
          notifications: { ...prev.notifications, ...(patient.preferences.notifications || {}) },
          privacy: { ...prev.privacy, ...(patient.preferences.privacy || {}) },
          appearance: { ...prev.appearance, ...(patient.preferences.appearance || {}) },
        }));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadProfile(), 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSettingChange = async (category, key, value) => {
    const next = {
      ...settings,
      [category]: { ...settings[category], [key]: value },
    };
    setSettings(next);
    try {
      await mockPatientService.updateProfile({ preferences: next });
      toast.success("تم حفظ الإعداد");
    } catch (error) {
      toast.error(error.message || "تعذر حفظ الإعداد");
    }
  };

  const handleResetData = async () => {
    if (confirm("هل أنت متأكد من إعادة تعيين جميع البيانات التجريبية؟ هذا الإجراء لا يمكن التراجع عنه.")) {
      try {
        await mockPatientService.resetDemoData();
        toast.success("تم إعادة تعيين البيانات التجريبية");
        setTimeout(() => window.location.reload(), 700);
      } catch (error) {
        toast.error(error.message);
      }
    }
  };

  const handleLogout = async () => {
    await mockAuthService.logout();
    toast.success("تم تسجيل الخروج");
    router.push("/auth/patient/login");
  };

  if (loading) {
    return <SettingsSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">الإعدادات</h1>
          <p className="text-sm text-muted-foreground mt-1">إدارة تفضيلات حسابك وتطبيقك</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="teal" size="sm">حساب تجريبي</Badge>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 mb-6" role="tablist">
        {[
          { id: "general", label: "عام", icon: Shield },
          { id: "notifications", label: "الإشعارات", icon: Bell },
          { id: "privacy", label: "الخصوصية", icon: Shield },
          { id: "appearance", label: "المظهر", icon: Palette },
          { id: "data", label: "البيانات", icon: RefreshCw },
        ].map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              activeTab === tab.id
                ? "bg-navy text-white"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <tab.icon className="size-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "general" && <GeneralSettings profile={profile} />}
      {activeTab === "notifications" && <NotificationSettings settings={settings.notifications} onChange={handleSettingChange} />}
      {activeTab === "privacy" && <PrivacySettings settings={settings.privacy} onChange={handleSettingChange} />}
      {activeTab === "appearance" && <AppearanceSettings settings={settings.appearance} onChange={handleSettingChange} />}
      {activeTab === "data" && <DataSettings onReset={handleResetData} onLogout={handleLogout} />}
    </div>
  );
}

function GeneralSettings({ profile }) {
  return (
    <div className="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="size-5" />
          معلومات الحساب
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 max-w-md">
        <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-xl">
          <Avatar
            src={profile?.avatar}
            fallback={profile?.name || "مستخدم"}
            size="lg"
          />
          <div>
            <p className="text-sm text-muted-foreground">الاسم</p>
            <p className="font-medium text-navy">{profile?.name || "—"}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-xl">
          <div className="size-10 rounded-lg bg-teal/10 flex items-center justify-center">
            <Mail className="size-5 text-teal" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
            <p className="font-medium text-navy">{profile?.email || "—"}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-xl">
          <div className="size-10 rounded-lg bg-teal/10 flex items-center justify-center">
            <Phone className="size-5 text-teal" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">رقم الهاتف</p>
            <p className="font-medium text-navy">{profile?.phone || "غير مضاف"}</p>
          </div>
        </div>
        <Button variant="outline" asChild>
          <Link href="/patient/profile">تعديل الملف الشخصي</Link>
        </Button>
      </CardContent>
    </Card>

    <ChangePasswordCard />
    </div>
  );
}

function NotificationSettings({ settings, onChange }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="size-5" />
          تفضيلات الإشعارات
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <h4 className="font-medium text-navy">إشعارات الطلبات</h4>
          <SettingRow label="تحديثات حالة الطلب" description="عند تغيير حالة طلبك" value={settings.orderUpdates} onChange={v => onChange("notifications", "orderUpdates", v)} />
          <SettingRow label="تأكيد التسليم" description="عند تسليم طلبك" value={settings.push} onChange={v => onChange("notifications", "push", v)} />
        </div>
        <div className="space-y-3">
          <h4 className="font-medium text-navy">تنبيهات الأسعار والعروض</h4>
          <SettingRow label="تنبيهات انخفاض السعر" description="للأدوية المحفوظة" value={settings.priceAlerts} onChange={v => onChange("notifications", "priceAlerts", v)} />
          <SettingRow label="العروض الترويجية" description="خصومات وعروض جديدة" value={settings.promotions} onChange={v => onChange("notifications", "promotions", v)} />
        </div>
        <div className="space-y-3">
          <h4 className="font-medium text-navy">قنوات الإشعارات</h4>
          <SettingRow label="إشعارات التطبيق" description="داخل التطبيق" value={true} onChange={() => {}} disabled />
          <SettingRow label="البريد الإلكتروني" description="إشعارات مهمة" value={settings.email} onChange={v => onChange("notifications", "email", v)} />
          <SettingRow label="الرسائل النصية" description="تنبيهات عاجلة" value={settings.sms} onChange={v => onChange("notifications", "sms", v)} />
        </div>
      </CardContent>
    </Card>
  );
}

function PrivacySettings({ settings, onChange }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="size-5" />
          الخصوصية والأمان
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <h4 className="font-medium text-navy">رؤية الملف الشخصي</h4>
          <Select
            value={settings.profileVisibility}
            onValueChange={v => onChange("privacy", "profileVisibility", v)}
            placeholder="اختر مستوى الرؤية"
            options={[
              { value: "private", label: "خاص - لا يراه أحد" },
              { value: "friends", label: "الأصدقاء فقط" },
              { value: "public", label: "عام" },
            ]}
          />
        </div>
        <div className="space-y-3">
          <h4 className="font-medium text-navy">البيانات والتحليلات</h4>
          <SettingRow label="حفظ سجل البحث" description="للاقتراحات الشخصية" value={settings.searchHistory} onChange={v => onChange("privacy", "searchHistory", v)} />
          <SettingRow label="مشاركة بيانات الاستخدام" description="لتحسين الخدمة" value={settings.analytics} onChange={v => onChange("privacy", "analytics", v)} />
        </div>
        <div className="pt-4 border-t border-border">
          <Button variant="destructive" className="w-full">
            حذف الحساب نهائياً
          </Button>
          <p className="text-sm text-muted-foreground text-center mt-2">
            هذا الإجراء لا يمكن التراجع عنه وسيتم حذف جميع بياناتك
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function AppearanceSettings({ settings, onChange }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="size-5" />
          المظهر واللغة
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <h4 className="font-medium text-navy">السمة</h4>
          <Select
            value={settings.theme}
            onValueChange={v => onChange("appearance", "theme", v)}
            placeholder="اختر السمة"
            options={[
              { value: "system", label: "النظام (تلقائي)" },
              { value: "light", label: "فاتح" },
              { value: "dark", label: "داكن" },
            ]}
          />
        </div>
        <div className="space-y-3">
          <h4 className="font-medium text-navy">اللغة</h4>
          <Select
            value={settings.language}
            onValueChange={v => onChange("appearance", "language", v)}
            placeholder="اختر اللغة"
            options={[
              { value: "ar", label: "العربية" },
              { value: "en", label: "English" },
            ]}
          />
        </div>
        <SettingRow label="الوضع المضغوط" description="تقليل المسافات للعرض الكثيف" value={settings.compactMode} onChange={v => onChange("appearance", "compactMode", v)} />
      </CardContent>
    </Card>
  );
}

function DataSettings({ onReset, onLogout }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCw className="size-5" />
          إدارة البيانات
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="p-4 bg-teal/5 border border-teal/20 rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-navy">إعادة تعيين البيانات التجريبية</h4>
              <p className="text-sm text-muted-foreground mt-1">
                سيؤدي هذا إلى مسح جميع بياناتك التجريبية (السجل، المفضلة، السلة، الإشعارات) وإعادة تعيينها للبيانات الافتراضية.
              </p>
            </div>
            <Button variant="outline" onClick={onReset} className="gap-2">
              <RefreshCw className="size-4" />
              إعادة التعيين
            </Button>
          </div>
        </div>
        <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-destructive">تسجيل الخروج</h4>
              <p className="text-sm text-muted-foreground mt-1">
                سيتم تسجيل خروجك من الحساب التجريبي. يمكنك تسجيل الدخول مرة أخرى في أي وقت.
              </p>
            </div>
            <Button variant="destructive" onClick={onLogout} className="gap-2">
              <LogOut className="size-4" />
              تسجيل الخروج
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SettingRow({ label, description, value, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-navy">{label}</p>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      <Switch
        checked={value}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label={label}
      />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <Card>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-10 w-1/4" />
          <Skeleton className="h-10 w-1/4" />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </CardContent>
      </Card>
    </div>
  );
}