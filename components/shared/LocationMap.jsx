"use client";

import { useEffect, useRef, useState, useCallback } from "react";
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

const warehouseIcon = icon({
  ...DefaultIcon.options,
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z'/%3E%3Cpolyline points='3.27 6.96 12 12.01 20.73 6.96'/%3E%3Cline x1='12' y1='22.08' x2='12' y2='12'/%3E%3C/svg%3E",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  className: "warehouse-marker",
});

const userLocationIcon = icon({
  ...DefaultIcon.options,
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%232563eb' stroke='white' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='8'/%3E%3Ccircle cx='12' cy='12' r='4' fill='%232563eb'/%3E%3C/svg%3E",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  className: "user-location-marker",
});

const selectedIcon = icon({
  ...DefaultIcon.options,
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23f59e0b' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/%3E%3Ccircle cx='12' cy='10' r='3'/%3E%3C/svg%3E",
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  className: "selected-marker",
});

// Component to handle map interactions
function MapInteractions({ 
  onMapClick, 
  onZoomChange,
  userLocation,
  setUserLocation,
  locations,
  selectedLocationId,
  onLocationClick 
}) {
  const mapRef = useRef(null);

  useEffect(() => {
    if (mapRef.current && userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 13);
    }
  }, [userLocation]);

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

  const mapEvents = useMapEvents({
    click: handleMapClick,
    zoomend: handleZoomChange,
  });

  return (
    <>
      {mapEvents}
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

export function LocationMap({
  locations = [],
  userLocation,
  onUserLocationChange,
  selectedLocationId,
  onLocationClick,
  onMapClick,
  onZoomChange,
  center,
  zoom = 13,
  height = "500px",
  width = "100%",
  className,
  showUserLocation = true,
  locationType = "pharmacy", // "pharmacy" | "warehouse"
  interactive = true,
  attribution = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}) {
  const [mapInstance, setMapInstance] = useState(null);
  const [mapReady, setMapReady] = useState(false);

  const handleMapRef = useCallback((instance) => {
    if (instance) {
      setMapInstance(instance.leafletElement);
      setMapReady(true);
    }
  }, []);

  // Center map on user location when it changes
  useEffect(() => {
    if (mapInstance && userLocation) {
      mapInstance.setView([userLocation.lat, userLocation.lng], zoom, { animate: true });
    }
  }, [mapInstance, userLocation, zoom]);

  // Center map on selected location
  useEffect(() => {
    if (mapInstance && selectedLocationId) {
      const location = locations.find(p => String(p.id) === String(selectedLocationId));
      if (location?.latitude && location?.longitude) {
        mapInstance.setView([location.latitude, location.longitude], 15, { animate: true });
      } else if (location?.lat && location?.lng) {
        mapInstance.setView([location.lat, location.lng], 15, { animate: true });
      }
    }
  }, [mapInstance, selectedLocationId, locations]);

  const mapCenter = center || userLocation || { lat: 30.0444, lng: 31.2357 }; // Default to Cairo

  const getIcon = (isSelected, type) => {
    if (isSelected) return selectedIcon;
    return type === "warehouse" ? warehouseIcon : pharmacyIcon;
  };

  const getLocationCoords = (location) => {
    // Support both camelCase and snake_case from different APIs
    return {
      lat: location.latitude ?? location.lat,
      lng: location.longitude ?? location.lng,
    };
  };

  const getLocationName = (location) => {
    return location.nameAr || location.name;
  };

  const getLocationAddress = (location) => {
    return location.address || location.area;
  };

  const getLocationCity = (location) => {
    return location.city;
  };

  const getLocationPhone = (location) => {
    return location.phone;
  };

  const getLocationDistance = (location) => {
    return location.distanceKm;
  };

  const getLocationDeliveryFee = (location) => {
    return location.deliveryFee;
  };

  const getLocationEtaMin = (location) => {
    return location.etaMin;
  };

  const getLocationWorkingHours = (location) => {
    return location.workingHours;
  };

  return (
    <div className={cn("relative rounded-2xl overflow-hidden border border-border", className)} style={{ height, width }}>
      <MapContainer
        ref={handleMapRef}
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={zoom}
        zoomControl={false}
        attributionControl={false}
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
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon} zIndexOffset={1000}>
            <Popup>
              <div className="text-center p-1">
                <p className="font-medium text-navy">موقعك الحالي</p>
                <p className="text-xs text-muted-foreground">
                  دقة: ~{Math.round((navigator.geolocation?.getCurrentPosition?.()?.coords?.accuracy || 10))}م
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Location Markers */}
        {locations.map((location) => {
          const coords = getLocationCoords(location);
          const isSelected = String(location.id) === String(selectedLocationId);
          const hasValidCoords = coords.lat && coords.lng && 
            !isNaN(coords.lat) && !isNaN(coords.lng) &&
            coords.lat >= -90 && coords.lat <= 90 &&
            coords.lng >= -180 && coords.lng <= 180;

          if (!hasValidCoords) return null;

          return (
            <Marker
              key={location.id}
              position={[coords.lat, coords.lng]}
              icon={getIcon(isSelected, locationType)}
              zIndexOffset={isSelected ? 500 : 100}
            >
              <Popup
                className="location-popup"
                onClose={() => onLocationClick?.(null)}
              >
                <div className="p-2 min-w-[200px] max-w-[280px]" dir="rtl">
                  <div className="flex items-start gap-2">
                    <div className="flex-shrink-0 size-10 rounded-lg bg-teal/10 flex items-center justify-center">
                      <MapPin className="size-5 text-teal" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-navy truncate">{getLocationName(location)}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {getLocationAddress(location)}، {getLocationCity(location)}
                      </p>
                      {getLocationPhone(location) && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          <a href={`tel:${getLocationPhone(location)}`} className="hover:underline">
                            {getLocationPhone(location)}
                          </a>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                        {getLocationDistance(location) && (
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3" />
                            {getLocationDistance(location)} كم
                          </span>
                        )}
                        {getLocationDeliveryFee(location) !== undefined && (
                          <span className="flex items-center gap-1">
                            <span>🚚</span>
                            {getLocationDeliveryFee(location)} ج.م
                          </span>
                        )}
                        {getLocationEtaMin(location) && (
                          <span className="flex items-center gap-1">
                            <span>⏱</span>
                            {getLocationEtaMin(location)[0]}-{getLocationEtaMin(location)[1]} د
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
                      onClick={() => onLocationClick?.(location)}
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
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`} target="_blank" rel="noopener noreferrer">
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
            locations={locations}
            selectedLocationId={selectedLocationId}
            onLocationClick={onLocationClick}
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

      {/* Legend */}
      <div className="absolute bottom-4 end-4 z-10 rtl:end-auto rtl:start-4">
        <div className="bg-card/95 backdrop-blur-sm rounded-lg border border-border p-3 shadow-lg text-xs">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-4 h-4 rounded-full bg-teal flex items-center justify-center">
              <span className="text-[8px] text-white">{locationType === "warehouse" ? "🏭" : "🏥"}</span>
            </div>
            <span className="text-muted-foreground">{locationType === "warehouse" ? "مخزن" : "صيدلية"}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
              <span className="text-[8px] text-white">●</span>
            </div>
            <span className="text-muted-foreground">موقعك</span>
          </div>
          {selectedLocationId && (
            <div className="flex items-center gap-2 mt-1 pt-1 border-t border-border">
              <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
                <span className="text-[8px] text-white">★</span>
              </div>
              <span className="text-muted-foreground">مختار</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LocationMapSkeleton({ height = "500px", className }) {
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

LocationMap.displayName = "LocationMap";
LocationMapSkeleton.displayName = "LocationMapSkeleton";