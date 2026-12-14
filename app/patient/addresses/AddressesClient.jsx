"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Plus, Edit, Trash2, Check, Home, Building, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge } from "@/components/ui";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { mockPatientService } from "@/services/mock/patient.service";

const labelIcons = {
  home: Home,
  work: Building,
  other: MapPin,
};

export default function AddressesClient() {
  const router = useRouter();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const addr = await mockPatientService.getAddresses();
      setAddresses(addr);
      // Find default address
      const defaultAddr = addr.find(a => a.isDefault);
      if (defaultAddr) setSelectedAddressId(defaultAddr.id);
    } catch (error) {
      console.error("Error loading addresses:", error);
      toast.error("فشل تحميل العناوين");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadAddresses(), 0);
    return () => clearTimeout(timer);
  }, [loadAddresses]);

  const setDefault = async (id) => {
    try {
      await mockPatientService.setDefaultAddress(id);
      setSelectedAddressId(id);
      toast.success("تم تعيين العنوان كافتراضي");
      loadAddresses();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const deleteAddress = async (id) => {
    if (addresses.length <= 1) {
      toast.error("يجب أن يبقى عنوان واحد على الأقل");
      return;
    }
    try {
      await mockPatientService.deleteAddress(id);
      toast.success("تم حذف العنوان");
      loadAddresses();
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading) {
    return <AddressesSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">عناويني</h1>
          <p className="text-sm text-muted-foreground mt-1">
            إدارة عناوين التوصيل
          </p>
        </div>
        <Button asChild>
          <Link href="/patient/addresses/new">
            <Plus className="size-4 me-2" />
            إضافة عنوان جديد
          </Link>
        </Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          illustration="profile"
          title="لا توجد عناوين محفوظة"
          description="أضف عنوانك الأول لتسهيل عملية الطلب والتوصيل"
          action={{
            label: "إضافة عنوان جديد",
            onClick: () => router.push("/patient/addresses/new"),
            variant: "primary",
          }}
        />
      ) : (
        <div className="space-y-4">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              isSelected={selectedAddressId === address.id}
              onSelect={() => setDefault(address.id)}
              onEdit={() => router.push(`/patient/addresses/${address.id}/edit`)}
              onDelete={() => deleteAddress(address.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function AddressCard({ address, isSelected, onSelect, onEdit, onDelete }) {
  const LabelIcon = labelIcons[address.label] || MapPin;

  return (
    <Card className={cn("transition-all border-2", isSelected ? "border-teal bg-teal/5" : "border-border hover:border-navy/20")}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className={cn("size-12 rounded-xl flex items-center justify-center flex-shrink-0", isSelected ? "bg-teal/10 text-teal" : "bg-muted/50 text-muted-foreground")}>
            <LabelIcon className="size-6" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <Badge variant={isSelected ? "teal" : "outline"} size="sm">
                {address.label === "home" ? "المنزل" : address.label === "work" ? "العمل" : "أخرى"}
              </Badge>
              {isSelected && (
                <Badge variant="success" size="sm">
                  <CheckCircle className="size-3 me-1" />
                  العنوان الافتراضي
                </Badge>
              )}
              {!isSelected && (
                <Button variant="ghost" size="sm" onClick={onSelect} className="gap-1">
                  <Check className="size-3.5" />
                  تعيين كافتراضي
                </Button>
              )}
            </div>
            <p className="font-semibold text-navy">{address.street}</p>
            <p className="text-sm text-muted-foreground">
              {address.building && `مبنى ${address.building} • `}
              {address.floor && `طابق ${address.floor} • `}
              {address.apt && `شقة ${address.apt}`}
            </p>
            {address.notes && (
              <p className="text-xs text-muted-foreground/70">ملاحظات: {address.notes}</p>
            )}
            <p className="text-xs text-muted-foreground/60 flex items-center gap-1">
              <MapPin className="size-3" />
              هاتف الاستلام: {address.phone}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="outline" size="sm" onClick={onEdit} className="gap-1">
              <Edit className="size-3.5" />
              تعديل
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive hover:text-destructive/80 gap-1">
              <Trash2 className="size-3.5" />
              حذف
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AddressesSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              <Skeleton className="size-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}