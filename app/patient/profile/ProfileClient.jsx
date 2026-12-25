"use client";

import { patientService } from "@/lib/services/patient";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Mail, Phone, Camera, Save, Edit, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { Badge } from "@/components/ui";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { getAuthService } from "@/lib/auth";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import { getDataMode } from "@/lib/auth/data-mode";

export default function ProfileClient() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [errors, setErrors] = useState({});

  const loadProfile = async () => {
    setLoading(true);
    try {
      const auth = await getAuthService().getCurrentUser();
      const patient = await patientService.getProfile();
      setProfile({ ...auth, ...patient });
      if (auth) {
        setFormData({
          name: auth.name || "",
          email: auth.email || "",
          phone: patient.phone || "",
        });
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      toast.error("فشل تحميل الملف الشخصي");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadProfile(), 0);
    return () => clearTimeout(timer);
  }, []);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "الاسم مطلوب";
    else if (formData.name.trim().length < 2) newErrors.name = "الاسم قصير جداً";
    if (!formData.email.trim()) newErrors.email = "البريد الإلكتروني مطلوب";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "بريد إلكتروني غير صحيح";
    if (formData.phone && !/^01[0-9]{9}$/.test(formData.phone)) newErrors.phone = "رقم هاتف مصري غير صحيح";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await patientService.updateProfile({
        name: formData.name,
        phone: formData.phone,
        ...(avatarPreview ? { avatar: avatarPreview } : {}),
      });
      toast.success("تم حفظ التغييرات بنجاح");
      setEditMode(false);
      await loadProfile();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("حجم الصورة يجب أن يكون أقل من 2 ميجابايت");
        return;
      }
      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => setAvatarPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">الملف الشخصي</h1>
          <p className="text-sm text-muted-foreground mt-1">إدارة معلومات حسابك</p>
        </div>
        <Button onClick={() => setEditMode(!editMode)} variant={editMode ? "outline" : "primary"} className="gap-2">
          {editMode ? <Save className="size-4" /> : <Edit className="size-4" />}
          {editMode ? "حفظ" : "تعديل"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-6">
            <div className="relative">
              <Avatar
                src={avatarPreview || profile?.avatar}
                fallback={profile?.name || "مستخدم"}
                size="xl"
              />
              {editMode && (
                <label className="absolute bottom-0 end-0 size-10 rounded-full bg-navy text-white flex items-center justify-center cursor-pointer hover:bg-navy/90 transition-colors">
                  <Camera className="size-4" />
                  <input type="file" accept="image/*" onChange={handleAvatarChange} className="sr-only" />
                </label>
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-navy">{profile?.name || "مستخدم"}</h2>
              <p className="text-sm text-muted-foreground">{profile?.email || "بريد إلكتروني"}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" size="sm">مريض</Badge>
                {isDemoEnabled() && getDataMode() === "mock" && <Badge variant="teal" size="sm">حساب تجريبي</Badge>}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {editMode ? (
            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-4 max-w-md">
              <Input
                label="الاسم الكامل"
                value={formData.name}
                onChange={e => handleChange("name", e.target.value)}
                error={errors.name}
                placeholder="أحمد محمد"
                leftIcon={<User className="size-4" />}
                required
                disabled={saving}
              />
              <Input
                label="البريد الإلكتروني"
                type="email"
                value={formData.email}
                onChange={e => handleChange("email", e.target.value)}
                error={errors.email}
                placeholder="name@example.com"
                leftIcon={<Mail className="size-4" />}
                required
                disabled={true}
              />
              <Input
                label="رقم الهاتف"
                type="tel"
                value={formData.phone}
                onChange={e => handleChange("phone", e.target.value)}
                error={errors.phone}
                placeholder="01012345678"
                leftIcon={<Phone className="size-4" />}
                disabled={saving}
              />
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => { setEditMode(false); loadProfile(); }}>
                  إلغاء
                </Button>
                <Button type="submit" loading={saving}>
                  حفظ التغييرات
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 max-w-md">
              <div className="p-4 bg-muted/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-lg bg-navy/10 flex items-center justify-center">
                    <User className="size-5 text-navy" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">الاسم</p>
                    <p className="font-medium text-navy">{profile?.name || "—"}</p>
                  </div>
                </div>
              </div>
              <div className="p-4 bg-muted/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-lg bg-teal/10 flex items-center justify-center">
                    <Mail className="size-5 text-teal" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
                    <p className="font-medium text-navy">{profile?.email || "—"}</p>
                  </div>
                </div>
              </div>
              <div className="p-4 bg-muted/50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-lg bg-teal/10 flex items-center justify-center">
                    <Phone className="size-5 text-teal" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">رقم الهاتف</p>
                    <p className="font-medium text-navy">{profile?.phone || "غير مضاف"}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-6">
            <Skeleton className="size-20 rounded-full" />
            <div>
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-32" />
              <div className="flex gap-2 mt-2">
                <Skeleton className="h-6 w-20 rounded" />
                <Skeleton className="h-6 w-20 rounded" />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}