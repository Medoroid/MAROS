"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { n } from "@/lib/data";
import { cn } from "@/lib/utils";

/**
 * Google Maps panel — ported from the reference template.
 * Requires NEXT_PUBLIC_GOOGLE_MAPS_KEY; without it the component renders the
 * designed loading state followed by the designed fallback panel
 * («تعذّر تحميل الخريطة دلوقتي»), which is an intentional part of the system.
 */

function loadGoogleMaps() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (loadGoogleMaps.promise) return loadGoogleMaps.promise;

  loadGoogleMaps.promise = new Promise((resolve, reject) => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
    if (!key) {
      reject(new Error("missing google maps key"));
      return;
    }
    const callbackName = "__marosGMapsInit";
    window[callbackName] = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("google maps failed to initialize"));
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => reject(new Error("failed to load google maps script"));
    document.head.appendChild(script);
  });
  return loadGoogleMaps.promise;
}
loadGoogleMaps.promise = null;

export function PharmacyMap({ pharmacies, className, height = 200 }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then(() => !cancelled && setStatus("ready"))
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status !== "ready" || !elRef.current) return;
    const g = window.google?.maps;
    if (!g) return;

    if (!mapRef.current) {
      mapRef.current = new g.Map(elRef.current, {
        center: pharmacies[0] ? { lat: pharmacies[0].lat, lng: pharmacies[0].lng } : { lat: 30.06, lng: 31.32 },
        zoom: 12,
        disableDefaultUI: true,
        zoomControl: true,
        clickableIcons: false,
        styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
      });
    }

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    if (pharmacies.length === 0) return;

    const bounds = new g.LatLngBounds();
    const infoWindow = new g.InfoWindow({});
    pharmacies.forEach((p) => {
      const marker = new g.Marker({ position: { lat: p.lat, lng: p.lng }, map: mapRef.current, title: p.name });
      marker.addListener("click", () => {
        infoWindow.open({ map: mapRef.current, anchor: marker });
        infoWindow.setContent(
          `<div dir="rtl" style="font-family:Cairo,system-ui,sans-serif;min-width:150px">
            <strong style="color:var(--navy)">${p.name}</strong>
            <div style="font-size:12px;color:var(--muted-foreground);margin-top:2px">${p.area}</div>
            <div style="font-size:12px;margin-top:4px;font-weight:600;color:${p.open ? "var(--success)" : "var(--muted-foreground)"}">${p.open ? "مفتوحة" : "مقفولة"} · ${n(p.distanceKm)} كم</div>
          </div>`,
        );
      });
      bounds.extend({ lat: p.lat, lng: p.lng });
      markersRef.current.push(marker);
    });

    if (pharmacies.length > 1) mapRef.current.fitBounds(bounds, 36);
    else {
      mapRef.current.setCenter({ lat: pharmacies[0].lat, lng: pharmacies[0].lng });
      mapRef.current.setZoom(14);
    }
  }, [status, pharmacies]);

  if (status === "error") {
    return (
      <div className={cn("surface flex items-center justify-center gap-2 text-sm text-muted-foreground", className)} style={{ height }}>
        <MapPin className="size-4" /> تعذّر تحميل الخريطة دلوقتي
      </div>
    );
  }

  return (
    <div className={cn("surface overflow-hidden", className)} style={{ height }}>
      {status === "loading" && (
        <div className="grid h-full place-items-center text-sm text-muted-foreground">جاري تحميل الخريطة…</div>
      )}
      <div ref={elRef} className={cn("size-full", status !== "ready" && "hidden")} />
    </div>
  );
}
