"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MapPin, ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Select } from "@/components/ui";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { mockPatientService } from "@/services/mock/patient.service";
import { ClientOnlyWrapper } from "@/components/patient/ClientOnlyWrapper";

const labelOptions = [
  { value: "home", label: "المنزل" },
  { value: "work", label: "العمل" },
  { value: "other", label: "أخرى" },
];

function AddressFormContent({ mode, addressId, id: propId }) {
  const id = propId || addressId;
  const isEdit = mode === "edit" || id;
  const router = useRouter();

  const [formData, setFormData] = useState({
    label: "home",
    street: "",
    building: "",
    floor: "",
    apt: "",
    notes: "",
    phone: "",
    isDefault: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const loadAddress = useCallback(async () => {
    setLoading(true);
    try {
      const addresses = await mockPatientService.getAddresses();
      const address = addresses.find(a => a.id === id);
      if (address) {
        setFormData({
          label:
            address.labelKey ||
            (address.label === "المنزل" ? "home" : address.label === "العمل" ? "work" : "other"),
          street: address.street,
          building: address.building || "",
          floor: address.floor || "",
          apt: address.apt || "",
          notes: address.notes || "",
          phone: address.phone,
          isDefault: address.isDefault || false,
        });
      } else {
        toast.error("العنوان غير موجود");
        router.push("/patient/addresses");
      }
    } catch (error) {
      console.error("Error loading address:", error);
      toast.error("فشل تحميل العنوان");
      router.push("/patient/addresses");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isEdit) {
        loadAddress();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [id, isEdit, loadAddress]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.label) newErrors.label = "نوع العنوان مطلوب";
    if (!formData.street.trim()) newErrors.street = "الشارع مطلوب";
    if (!formData.phone.trim()) newErrors.phone = "رقم الهاتف مطلوب";
    else if (!/^01[0-9]{9}$/.test(formData.phone)) newErrors.phone = "رقم هاتف مصري غير صحيح";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const labels = { home: "المنزل", work: "العمل", other: "أخرى" };
      const payload = {
        ...formData,
        label: labels[formData.label],
        labelKey: formData.label,
      };
      if (isEdit) {
        await mockPatientService.updateAddress(id, payload);
        toast.success("تم تحديث العنوان بنجاح");
      } else {
        await mockPatientService.saveAddress(payload);
        toast.success("تم إضافة العنوان بنجاح");
      }
      if (typeof window !== "undefined") {
        router.push("/patient/addresses");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    router.back();
  };

  if (loading) {
    return <AddressFormSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={goBack} className="gap-1">
          <ArrowLeft className="size-4" />
          رجوع
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-navy">{isEdit ? "تعديل العنوان" : "إضافة عنوان جديد"}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isEdit ? "تعديل بيانات العنوان" : "إضافة عنوان توصيل جديد"}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isEdit ? "تعديل بيانات العنوان" : "بيانات العنوان الجديد"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl" noValidate>
            <Select
              label="نوع العنوان"
              value={formData.label}
              onValueChange={v => handleChange("label", v)}
              error={errors.label}
              placeholder="اختر نوع العنوان"
              options={labelOptions}
              required
            />

            <Input
              label="الشارع/المنطقة"
              value={formData.street}
              onChange={e => handleChange("street", e.target.value)}
              error={errors.street}
              placeholder="مثال: شارع النيل — المعادي"
              required
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="المبنى"
                value={formData.building}
                onChange={e => handleChange("building", e.target.value)}
                placeholder="مثال: 12"
              />
              <Input
                label="الطابق"
                value={formData.floor}
                onChange={e => handleChange("floor", e.target.value)}
                placeholder="مثال: 3"
              />
              <Input
                label="الشقة"
                value={formData.apt}
                onChange={e => handleChange("apt", e.target.value)}
                placeholder="مثال: 8"
              />
            </div>

            <Input
              label="ملاحظات (اختياري)"
              value={formData.notes}
              onChange={e => handleChange("notes", e.target.value)}
              placeholder="مثال: الباب الأزرق يمين الشقة"
            />

            <Input
              label="هاتف الاستلام"
              type="tel"
              value={formData.phone}
              onChange={e => handleChange("phone", e.target.value)}
              error={errors.phone}
              placeholder="01012345678"
              required
            />

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isDefault"
                checked={formData.isDefault}
                onChange={e => handleChange("isDefault", e.target.checked)}
                className="rounded border-border text-brand-blue focus:ring-brand-blue"
              />
              <label htmlFor="isDefault" className="text-sm font-medium text-navy cursor-pointer">
                تعيين كعنوان افتراضي للتوصيل
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={goBack}>
                إلغاء
              </Button>
              <Button type="submit" loading={saving}>
                <Save className="size-4 me-2" />
                {isEdit ? "حفظ التغييرات" : "إضافة العنوان"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function handleChange(field, value) {
  // This is used inline in the form
}

function AddressFormSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <Card>
        <CardContent className="space-y-4 max-w-2xl">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-1/3" />
        </CardContent>
      </Card>
    </div>
  );
}

export default function AddressFormClient({ mode, addressId, id: propId }) {
  return (
    <ClientOnlyWrapper fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <AddressFormContent mode={mode} addressId={addressId} id={propId} />
    </ClientOnlyWrapper>
  );
}