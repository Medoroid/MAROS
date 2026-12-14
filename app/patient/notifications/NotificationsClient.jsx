"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, Mail, Truck, Package, AlertCircle, CheckCircle, X, Filter, ChevronDown, ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Select } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, StatusBadge } from "@/components/ui";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { mockPatientService } from "@/services/mock/patient.service";

const typeLabels = {
  patient_order_new: "طلب جديد",
  order_accepted: "تم قبول الطلب",
  order_rejected: "تم رفض الطلب",
  order_shipped: "تم شحن الطلب",
  order_delivered: "تم تسليم الطلب",
  shipment_created: "تم إنشاء شحنة",
  shipment_delivered: "تم تسليم الشحنة",
  low_stock: "مخزون منخفض",
  expiry_warning: "انتهاء صلاحية قريب",
  price_update: "تحديث السعر",
  offer_active: "عرض نشط",
  system: "النظام",
};

const typeIcons = {
  patient_order_new: Package,
  order_accepted: CheckCircle,
  order_rejected: AlertCircle,
  order_shipped: Truck,
  order_delivered: CheckCircle,
  shipment_created: Truck,
  shipment_delivered: CheckCircle,
  low_stock: AlertCircle,
  expiry_warning: AlertCircle,
  price_update: Mail,
  offer_active: Truck,
  system: Bell,
};

export default function NotificationsClient() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const n = await mockPatientService.getNotifications();
      setNotifications(n);
    } catch (error) {
      console.error("Error loading notifications:", error);
      toast.error("فشل تحميل الإشعارات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadNotifications(), 0);
    return () => clearTimeout(timer);
  }, []);

  const markAsRead = async (id) => {
    try {
      await mockPatientService.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (error) {
      toast.error(error.message);
    }
  };

  const markAllAsRead = async () => {
    try {
      await mockPatientService.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      toast.success("تم تحديد جميع الإشعارات كمقروءة");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === "unread") return !n.read;
    if (filter === "read") return n.read;
    return true;
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) {
    return <NotificationsSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">الإشعارات</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {notifications.length} إشعار {unreadCount > 0 && `— ${unreadCount} غير مقروء`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={filter}
            onValueChange={setFilter}
            placeholder="تصفية"
            options={[
              { value: "all", label: "الكل" },
              { value: "unread", label: "غير مقروء" },
              { value: "read", label: "مقروء" },
            ]}
            className="w-full sm:w-[160px]"
          />
          {unreadCount > 0 && (
            <Button onClick={markAllAsRead} className="gap-2">
              <Check className="size-4" />
              تعليم الكل كمقروء
            </Button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <EmptyState
          illustration="notifications"
          title={notifications.length === 0 ? "لا توجد إشعارات" : "لا توجد إشعارات مطابقة للتصفية"}
          description={notifications.length === 0 
            ? "ستظهر الإشعارات هنا عند وصول طلبات جديدة أو تحديثات"
            : "جرب تغيير التصفية"}
          action={{
            label: "مسح التصفية",
            onClick: () => setFilter("all"),
            variant: "outline",
          }}
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification, index) => (
            <NotificationCard key={index} notification={notification} onRead={markAsRead} />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationCard({ notification, onRead }) {
  const Icon = typeIcons[notification.type] || Bell;
  const label = typeLabels[notification.type] || notification.type;
  const timeAgo = getTimeAgo(notification.createdAt);
  const isRead = notification.read;
  const actionUrl =
    notification.actionUrl ||
    (notification.entityType === "order" && notification.entityId
      ? `/patient/orders/${notification.entityId}`
      : null);

  return (
    <Card className={cn("p-4 transition-all", !isRead && "bg-teal/5 border-teal/20")}>
      <div className="flex items-start gap-4">
        <div className={cn("size-10 rounded-lg flex items-center justify-center flex-shrink-0", !isRead ? "bg-teal/10" : "bg-muted/50")}>
          <Icon className={cn("size-5", !isRead ? "text-teal" : "text-muted-foreground")} />
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-navy">{notification.title}</span>
              <Badge variant="outline" size="sm">{label}</Badge>
              {!isRead && <span className="size-2 rounded-full bg-teal" aria-label="غير مقروء" />}
            </div>
            <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo}</span>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">{notification.body}</p>
          {actionUrl && (
            <Link href={actionUrl} className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
              عرض التفاصيل
              <ChevronLeft className="size-3" />
            </Link>
          )}
          {!isRead && (
            <Button variant="ghost" size="sm" onClick={() => onRead(notification.id)} className="gap-1">
              <Check className="size-3.5" />
              تعليم كمقروء
            </Button>
          )}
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
  return date.toLocaleDateString("ar-EG");
}

function NotificationsSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[...Array(5)].map((_, i) => (
        <Card key={i} className="p-4">
          <div className="flex items-start gap-4">
            <Skeleton className="size-10 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}