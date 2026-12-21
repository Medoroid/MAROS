"use client";

import { MapPin, Phone, Clock, Mail, List, Building2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui";

/**
 * Pharmacy Information
 * Displays pharmacy details: description, hours, services, contact.
 */
export function PharmacyInformation({ pharmacy }) {
  const services = pharmacy?.services || [];
  const hours = pharmacy?.hours || pharmacy?.workingHours || "غير محددة";

  return (
    <section className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="size-5" />
            معلومات الصيدلية
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-xl">
            <div className="flex-shrink-0 size-10 rounded-lg bg-navy/10 flex items-center justify-center text-navy">
              <Building2 className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-navy">{pharmacy?.name}</h3>
              <p className="text-sm text-muted-foreground">
                {pharmacy?.description || "صيدلية موثوقة تقدم خدمات Pharmaceutical عالية الجودة مع توصيل سريع للمناطق المجاورة."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoRow label="الاسم الكامل" value={pharmacy?.name} icon={MapPin} />
            <InfoRow label="الهاتف" value={pharmacy?.phone || "غير متوفر"} icon={Phone} isLink link={`tel:${pharmacy?.phone}`} />
            <InfoRow label="البريد الإلكتروني" value={pharmacy?.email || "غير متوفر"} icon={Mail} />
            <InfoRow label="ساعات العمل" value={hours} icon={Clock} />
            <InfoRow label="الحالة" value={pharmacy?.isOpen ? "مفتوح الآن" : "مغلق"} icon={List} />
            <InfoRow label="التوصيل" value={pharmacy?.deliveryFee ? `${pharmacy.deliveryFee} ج.م` : "غير متوفر"} icon={Phone} />
          </div>

          {services.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-navy mb-3">الخدمات المتاحة</h4>
              <div className="flex flex-wrap gap-2">
                {services.map((service, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center rounded-full bg-soft-teal px-3 py-1 text-xs font-medium text-accent-foreground"
                  >
                    {service}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function InfoRow({ label, value, icon: Icon, isLink, link }) {
  return (
    <div className="flex items-start gap-4 p-3 bg-muted/50 rounded-lg">
      {Icon && <span className="size-5 text-teal flex-shrink-0 mt-0.5">{typeof Icon === "function" ? <Icon /> : Icon}</span>}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {isLink ? (
          <a href={link} className="font-medium text-navy text-sm hover:underline">
            {value}
          </a>
        ) : (
          <p className="font-medium text-navy text-sm">{value}</p>
        )}
      </div>
    </div>
  );
}
