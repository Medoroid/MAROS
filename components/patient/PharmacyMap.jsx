"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import { MapPin, Navigation, Crosshair, Locate } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { Icon, icon } from "leaflet";

// Fix Leaflet default icon paths
const DefaultIcon = icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Custom marker icons
const pharmacyIcon = icon({
  ...DefaultIcon.options,
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230d9488' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/%3E%3Ccircle cx='12' cy='10' r='3'/%3E%3C/svg%3E",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  className: "pharmacy-marker",
});

const userLocationIcon = icon({
  ...DefaultIcon.options,
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%232563eb' stroke='white' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='8'/%3E%3Ccircle cx='12' cy='12' r='4' fill='%232563eb'/%3E%3C/svg%3E",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  className: "user-location-marker",
});

const selectedPharmacyIcon = icon({
  ...DefaultIcon.options,
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23f59e0b' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/%3E%3Ccircle cx='12' cy='10' r='3'/%3E%3C/svg%3E",
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  className: "selected-pharmacy-marker",
});

// Component to handle map interactions
function MapInteractions({ 
  onMapClick, 
  onZoomChange,
  userLocation,
  setUserLocation,
  pharmacies,
  selectedPharmacyId,
  onPharmacyClick 
}) {
  const mapRef = useRef(null);

  // NOTE: deliberately NO auto-centering effect here — the parent fits the
  // view to (pharmacies ∪ user location). Two centering rules stacked on top
  // of each other used to yank the view away from whoever was panning.

  const handleMapClick = useCallback((e) => {
    if (onMapClick) onMapClick(e.latlng);
  }, [onMapClick]);

  const handleZoomChange = useCallback(() => {
    if (onZoomChange && mapRef.current) {
      onZoomChange(mapRef.current.getZoom());
    }
  }, [onZoomChange]);

  const locateUser = useCallback(async () => {
    if (!navigator.geolocation) {
      alert("المتصفح لا يدعم تحديد الموقع");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(newLocation);
        if (mapRef.current) {
          mapRef.current.setView([newLocation.lat, newLocation.lng], 14);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("تعذر الحصول على موقعك. يرجى تفعيل خدمة الموقع.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [setUserLocation]);

  // NOTE: useMapEvents registers the handlers as a side effect and returns
  // the Leaflet map instance — rendering that object would throw
  // "Objects are not valid as a React child" (React error #31).
  useMapEvents({
    click: handleMapClick,
    zoomend: handleZoomChange,
  });

  return (
    <>
      <div className="absolute top-4 start-4 z-10 flex flex-col gap-2 rtl:start-auto rtl:end-4">
        <Button
          variant="outline"
          size="sm"
          onClick={locateUser}
          className="gap-1.5 shadow-lg"
          title="تحديد موقعي"
        >
          <Locate className="size-4" />
          <span className="hidden sm:inline">موقعي</span>
        </Button>
      </div>
    </>
  );
}

MapInteractions.displayName = "MapInteractions";

export function PharmacyMap({
  pharmacies = [],
  userLocation,
  onUserLocationChange,
  selectedPharmacyId,
  onPharmacyClick,
  onMapClick,
  onZoomChange,
  center,
  zoom = 13,
  height = "500px",
  width = "100%",
  className,
  showUserLocation = true,
  showPharmacyList = false,
  interactive = true,
  attribution = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}) {
  const [mapInstance, setMapInstance] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const containerRef = useRef(null);

  const handleMapRef = useCallback((instance) => {
    if (instance) {
      // react-leaflet v5 passes the Leaflet Map instance directly to the ref;
      // `.leafletElement` only existed in v2, so reading it here would store
      // `undefined` and silently disable every mapInstance effect.
      setMapInstance(instance);
      setMapReady(true);
    }
  }, []);

  // ── View fitting ────────────────────────────────────────────────────────
  // Without this the view stayed pinned to `center` @ `zoom` while the
  // pharmacy list spanned the whole city: 50 markers in the DOM but only a
  // handful inside the visible frame — the map looked empty.
  const boundsData = useMemo(() => {
    const pts = [];
    for (const p of pharmacies) {
      const la = p?.latitude ?? p?.lat;
      const lo = p?.longitude ?? p?.lng;
      if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) {
        pts.push([la, lo]);
      }
    }
    if (showUserLocation && userLocation && Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lng)) {
      pts.push([userLocation.lat, userLocation.lng]);
    }
    if (!pts.length) return null;
    const lats = pts.map((p) => p[0]);
    const lngs = pts.map((p) => p[1]);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    return {
      // Identity of the DATA, not of the array, so re-renders never cancel a
      // pan the user just did.
      key: `${pharmacies.map((p) => String(p?.id ?? "")).join("|")}@${userLocation ? `${userLocation.lat},${userLocation.lng}` : ""}`,
      bounds: [[minLat, minLng], [maxLat, maxLng]],
      fallback: [(minLat + maxLat) / 2, (minLng + maxLng) / 2],
    };
  }, [pharmacies, userLocation, showUserLocation]);

  const fittedRef = useRef(null);

  const fitToData = useCallback(() => {
    if (!mapInstance || !boundsData || fittedRef.current === boundsData.key) return;
    const size = mapInstance.getSize();
    if (size.x === 0 || size.y === 0) return; // hidden container — retry later
    fittedRef.current = boundsData.key;
    const latSpan = Math.abs(boundsData.bounds[1][0] - boundsData.bounds[0][0]);
    const lngSpan = Math.abs(boundsData.bounds[1][1] - boundsData.bounds[0][1]);
    if (latSpan === 0 && lngSpan === 0) {
      mapInstance.setView(boundsData.fallback, zoom, { animate: false });
    } else {
      mapInstance.fitBounds(boundsData.bounds, { padding: [40, 40], maxZoom: 15, animate: false });
    }
  }, [mapInstance, boundsData, zoom]);

  useEffect(() => {
    fitToData();
  }, [fitToData]);

  // Keep the map in sync with its container. Leaflet measures the container
  // once at creation, so a map mounted inside a hidden tab (or a tab that is
  // revealed later) stays blank/unsized until invalidateSize() runs — the
  // retry also gives fitToData a second chance at a container with real size.
  useEffect(() => {
    if (!mapInstance) return;
    const handleResize = () => {
      mapInstance.invalidateSize();
      fitToData();
    };
    window.addEventListener("resize", handleResize);
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => {
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
    };
  }, [mapInstance, fitToData]);

  // Center map on selected pharmacy
  useEffect(() => {
    if (mapInstance && selectedPharmacyId) {
      const pharmacy = pharmacies.find(p => String(p.id) === String(selectedPharmacyId));
      if (pharmacy?.lat && pharmacy?.lng) {
        mapInstance.setView([pharmacy.lat, pharmacy.lng], 15, { animate: true });
      }
    }
  }, [mapInstance, selectedPharmacyId, pharmacies]);

  const mapCenter = center || userLocation || { lat: 30.0444, lng: 31.2357 }; // Default to Cairo

  return (
    <div ref={containerRef} className={cn("relative rounded-2xl overflow-hidden border border-border", className)} style={{ height, width }}>
      <MapContainer
        ref={handleMapRef}
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={zoom}
        zoomControl={false}
        scrollWheelZoom={interactive}
        dragging={interactive}
        touchZoom={interactive}
        doubleClickZoom={interactive}
        boxZoom={interactive}
        keyboard={interactive}
        tap={interactive}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={attribution}
          maxZoom={19}
          minZoom={3}
        />

        {/* User Location Marker */}
        {showUserLocation && userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon} zIndexOffset={1000} bubblingMouseEvents={false}>
            <Popup>
              <div className="text-center p-1">
                <p className="font-medium text-navy">موقعك الحالي</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Pharmacy Markers */}
        {pharmacies.map((pharmacy) => {
          const isSelected = String(pharmacy.id) === String(selectedPharmacyId);
          const hasValidCoords = pharmacy.lat && pharmacy.lng && 
            !isNaN(pharmacy.lat) && !isNaN(pharmacy.lng) &&
            pharmacy.lat >= -90 && pharmacy.lat <= 90 &&
            pharmacy.lng >= -180 && pharmacy.lng <= 180;

          if (!hasValidCoords) return null;

          return (
            <Marker
              key={pharmacy.id}
              position={[pharmacy.lat, pharmacy.lng]}
              icon={isSelected ? selectedPharmacyIcon : pharmacyIcon}
              zIndexOffset={isSelected ? 500 : 100}
              // Keep the marker's click from bubbling to the map, otherwise
              // the map's closePopupOnClick closes the popup we just opened.
              bubblingMouseEvents={false}
            >
              <Popup
                className="pharmacy-popup"
                onClose={() => onPharmacyClick?.(null)}
              >
                <div className="p-2 min-w-[200px] max-w-[280px]" dir="rtl">
                  <div className="flex items-start gap-2">
                    <div className="flex-shrink-0 size-10 rounded-lg bg-teal/10 flex items-center justify-center">
                      <MapPin className="size-5 text-teal" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-navy truncate">{pharmacy.name}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {pharmacy.address || pharmacy.area}، {pharmacy.city}
                      </p>
                      {pharmacy.phone && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          <a href={`tel:${pharmacy.phone}`} className="hover:underline">
                            {pharmacy.phone}
                          </a>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                        {pharmacy.distanceKm && (
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3" />
                            {pharmacy.distanceKm} كم
                          </span>
                        )}
                        {pharmacy.deliveryFee !== undefined && (
                          <span className="flex items-center gap-1">
                            <span>🚚</span>
                            {pharmacy.deliveryFee} ج.م
                          </span>
                        )}
                        {pharmacy.etaMin && (
                          <span className="flex items-center gap-1">
                            <span>⏱</span>
                            {pharmacy.etaMin[0]}-{pharmacy.etaMin[1]} د
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-border flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => onPharmacyClick?.(pharmacy)}
                    >
                      <MapPin className="size-3.5 me-1" />
                      عرض التفاصيل
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      asChild
                    >
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.lat},${pharmacy.lng}`} target="_blank" rel="noopener noreferrer">
                        <Navigation className="size-3.5 me-1" />
                        الاتجاهات
                      </a>
                    </Button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Map Interactions */}
        {interactive && (
          <MapInteractions
            onMapClick={onMapClick}
            onZoomChange={onZoomChange}
            userLocation={userLocation}
            setUserLocation={onUserLocationChange}
            pharmacies={pharmacies}
            selectedPharmacyId={selectedPharmacyId}
            onPharmacyClick={onPharmacyClick}
          />
        )}
      </MapContainer>

      {/* Zoom Controls */}
      <div className="absolute bottom-4 start-4 z-10 flex flex-col gap-1 rtl:start-auto rtl:end-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => mapInstance?.zoomIn()}
          className="shadow-lg"
          aria-label="تكبير"
        >
          <span className="text-lg font-bold">+</span>
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => mapInstance?.zoomOut()}
          className="shadow-lg"
          aria-label="تصغير"
        >
          <span className="text-lg font-bold">−</span>
        </Button>
      </div>

      {/* Legend (raised so it never covers Leaflet's attribution control) */}
      <div className="absolute bottom-8 end-4 z-10 rtl:end-auto rtl:start-4">
        <div className="bg-card/95 backdrop-blur-sm rounded-lg border border-border p-3 shadow-lg text-xs">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-4 h-4 rounded-full bg-teal flex items-center justify-center">
              <span className="text-[8px] text-white">🏥</span>
            </div>
            <span className="text-muted-foreground">صيدلية</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
              <span className="text-[8px] text-white">●</span>
            </div>
            <span className="text-muted-foreground">موقعك</span>
          </div>
          {selectedPharmacyId && (
            <div className="flex items-center gap-2 mt-1 pt-1 border-t border-border">
              <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
                <span className="text-[8px] text-white">★</span>
              </div>
              <span className="text-muted-foreground">مختارة</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PharmacyMapSkeleton({ height = "500px", className }) {
  return (
    <div className={cn("relative rounded-2xl overflow-hidden border border-border animate-pulse", className)} style={{ height }}>
      <div className="absolute inset-0 bg-muted" />
      <div className="absolute top-4 start-4 z-10 flex gap-2 rtl:start-auto rtl:end-4">
        <div className="w-20 h-10 rounded bg-muted-foreground/20" />
      </div>
      <div className="absolute bottom-4 start-4 z-10 flex flex-col gap-1 rtl:start-auto rtl:end-4">
        <div className="w-10 h-10 rounded bg-muted-foreground/20" />
        <div className="w-10 h-10 rounded bg-muted-foreground/20" />
      </div>
    </div>
  );
}

PharmacyMap.displayName = "PharmacyMap";
PharmacyMapSkeleton.displayName = "PharmacyMapSkeleton";