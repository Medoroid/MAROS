"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import { MapPin, Navigation, Crosshair, Locate, AlertTriangle, WifiOff, Map, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { Icon, icon } from "leaflet";
import { 
  validateCoordinates, 
  extractValidCoordinates, 
  filterValidLocations, 
  DEFAULT_CENTER,
  getValidCenter 
} from "@/lib/map-utils";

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

// Error state types
const ErrorState = {
  NONE: "none",
  LOADING: "loading",
  TILE_ERROR: "tile_error",
  LOCATION_PERMISSION_DENIED: "location_permission_denied",
  GEOLOCATION_UNAVAILABLE: "geolocation_unavailable",
  API_ERROR: "api_error",
  INVALID_COORDINATES: "invalid_coordinates",
  NO_LOCATIONS: "no_locations",
};

// Error messages in Arabic
const ERROR_MESSAGES = {
  [ErrorState.TILE_ERROR]: {
    title: "تعذر تحميل صور الخريطة",
    message: "فشل تحميل صور OpenStreetMap. تحقق من اتصالك بالإنترنت.",
    icon: WifiOff,
    retryable: true,
  },
  [ErrorState.LOCATION_PERMISSION_DENIED]: {
    title: "تم رفض إذن الموقع",
    message: "لم يتم منح إذن الوصول للموقع. يرجى تفعيله من إعدادات المتصفح.",
    icon: ShieldAlert,
    retryable: false,
  },
  [ErrorState.GEOLOCATION_UNAVAILABLE]: {
    title: "خدمة الموقع غير متاحة",
    message: "جهازك أو متصفحك لا يدعم تحديد الموقع الجغرافي.",
    icon: Map,
    retryable: false,
  },
  [ErrorState.API_ERROR]: {
    title: "فشل تحميل بيانات المواقع",
    message: "تعذر جلب بيانات الصيدليات/المخازن من الخادم.",
    icon: AlertTriangle,
    retryable: true,
  },
  [ErrorState.INVALID_COORDINATES]: {
    title: "إحداثيات غير صالحة",
    message: "بعض المواقع لديها إحداثيات غير صحيحة أو مفقودة.",
    icon: AlertTriangle,
    retryable: false,
  },
  [ErrorState.NO_LOCATIONS]: {
    title: "لا توجد مواقع للعرض",
    message: "لم يتم العثور على صيدليات أو مخازن في المنطقة المحددة.",
    icon: Map,
    retryable: false,
  },
};

// Tile layer retry logic
function TileLayerWithRetry({ 
  url, 
  attribution, 
  maxZoom, 
  minZoom, 
  onTileError,
  onTileLoad,
  retries = 3,
  retryDelay = 1000,
}) {
  const [tileUrl, setTileUrl] = useState(url);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed && attempt < retries) {
      const timer = setTimeout(() => {
        setAttempt(a => a + 1);
        setFailed(false);
      }, retryDelay * (attempt + 1));
      return () => clearTimeout(timer);
    }
  }, [failed, attempt, retries, retryDelay]);

  const handleTileError = useCallback((e) => {
    console.warn("Tile load error:", e.target.src);
    onTileError?.(e);
    if (attempt < retries) {
      setFailed(true);
    }
  }, [onTileError, attempt, retries]);

  const handleTileLoad = useCallback((e) => {
    onTileLoad?.(e);
    setFailed(false);
    setAttempt(0);
  }, [onTileLoad]);

  if (failed && attempt >= retries) {
    // After all retries failed, trigger error state
    setTimeout(() => onTileError?.(new Error("Max retries exceeded")), 0);
  }

  return (
    <TileLayer
      url={tileUrl}
      attribution={attribution}
      maxZoom={maxZoom}
      minZoom={minZoom}
      onTileError={handleTileError}
      onTileLoad={handleTileLoad}
    />
  );
}

// Component to handle map interactions
function MapInteractions({ 
  onMapClick, 
  onZoomChange,
  userLocation,
  setUserLocation,
  userZoom = 13,
  locations,
  selectedLocationId,
  onLocationClick 
}) {
  const mapRef = useRef(null);

  // NOTE: deliberately NO auto-centering effect here. The parent fits the view
  // to (markers ∪ user location); having a second centering rule on top of it
  // used to yank the view back from anyone who was panning or zooming.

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
      return { error: ErrorState.GEOLOCATION_UNAVAILABLE };
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation?.(newLocation);
          if (mapRef.current) {
            mapRef.current.setView([newLocation.lat, newLocation.lng], userZoom);
          }
          resolve({ success: true });
        },
        (error) => {
          console.error("Geolocation error:", error);
          let errorState;
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorState = ErrorState.LOCATION_PERMISSION_DENIED;
              break;
            case error.POSITION_UNAVAILABLE:
              errorState = ErrorState.GEOLOCATION_UNAVAILABLE;
              break;
            case error.TIMEOUT:
              errorState = ErrorState.GEOLOCATION_UNAVAILABLE;
              break;
            default:
              errorState = ErrorState.GEOLOCATION_UNAVAILABLE;
          }
          resolve({ error: errorState });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }, [setUserLocation, userZoom]);

  // NOTE: useMapEvents registers the handlers as a side effect and returns
  // the Leaflet map instance — rendering that object would throw
  // "Objects are not valid as a React child" (React error #31).
  useMapEvents({
    click: handleMapClick,
    zoomend: handleZoomChange,
  });

  return (
    <>
      {/* Only when the host page accepts a location back — otherwise the
          button would have nowhere to put the result. */}
      {setUserLocation && (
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
      )}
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
  const [errorState, setErrorState] = useState(ErrorState.NONE);
  const [tileLoadAttempt, setTileLoadAttempt] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;
  const containerRef = useRef(null);

  const handleMapRef = useCallback((instance) => {
    if (instance) {
      // react-leaflet v5 hands the Leaflet Map instance straight to the ref
      // (there is no `.leafletElement` wrapper as in v2).
      setMapInstance(instance);
    }
  }, []);

  // ── View fitting ────────────────────────────────────────────────────────
  // The view used to be pinned to `center` @ `zoom` while the markers spread
  // across a whole city, so every marker rendered in the DOM but sat outside
  // the visible frame: the map looked empty even with 10 (home) / 50
  // (patient) markers on it. Fit everything that should be visible instead.
  const boundsData = useMemo(() => {
    const pts = [];
    for (const l of locations) {
      const la = l?.latitude ?? l?.lat;
      const lo = l?.longitude ?? l?.lng;
      if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) {
        pts.push([la, lo]);
      }
    }
    // Include the user's own position so granting geolocation can never push
    // the "me" marker outside the frame.
    if (showUserLocation && userLocation && Number.isFinite(userLocation.lat) && Number.isFinite(userLocation.lng)) {
      pts.push([userLocation.lat, userLocation.lng]);
    }
    if (!pts.length) return null;
    const lats = pts.map((p) => p[0]);
    const lngs = pts.map((p) => p[1]);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    return {
      // Identity of the DATA, not of the array: re-renders must not re-fit
      // (that would cancel a pan the user just did).
      key: `${locations.map((l) => String(l?.id ?? "")).join("|")}@${userLocation ? `${userLocation.lat},${userLocation.lng}` : ""}`,
      bounds: [[minLat, minLng], [maxLat, maxLng]],
      fallback: [(minLat + maxLat) / 2, (minLng + maxLng) / 2],
    };
  }, [locations, userLocation, showUserLocation]);

  const fittedRef = useRef(null);

  const fitToData = useCallback(() => {
    if (!mapInstance || !boundsData || fittedRef.current === boundsData.key) return;
    // A container with no size yet (hidden tab / pre-layout) would compute
    // garbage bounds — leave it unfitted and retry on the next resize event.
    const size = mapInstance.getSize();
    if (size.x === 0 || size.y === 0) return;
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

  // Handle container resize and visibility changes
  useEffect(() => {
    if (!mapInstance) return;
    
    const handleResize = () => {
      mapInstance.invalidateSize();
      fitToData(); // the container may have been hidden when we first tried
    };

    window.addEventListener("resize", handleResize);
    
    // Also handle when container becomes visible (e.g., tab switching)
    const observer = new ResizeObserver(() => {
      mapInstance.invalidateSize();
      fitToData();
    });
    
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
    };
  }, [mapInstance, fitToData]);

  // Tile error handling
  const handleTileError = useCallback((e) => {
    console.warn("Tile load error:", e?.target?.src || e);
    setTileLoadAttempt(prev => prev + 1);
    if (tileLoadAttempt + 1 >= 3) {
      setErrorState(ErrorState.TILE_ERROR);
    }
  }, [tileLoadAttempt]);

  const handleTileLoad = useCallback(() => {
    setTileLoadAttempt(0);
    if (errorState === ErrorState.TILE_ERROR) {
      setErrorState(ErrorState.NONE);
    }
  }, [errorState]);

  const handleRetry = useCallback(() => {
    setErrorState(ErrorState.NONE);
    setTileLoadAttempt(0);
    setRetryCount(prev => prev + 1);
    // Force re-render of TileLayer by changing key
    // This is handled by the component remounting
  }, []);

  // Validate locations and filter out invalid ones
  const { validLocations, invalidLocations } = filterValidLocations(locations);

  // Show warning if some locations were filtered out
  useEffect(() => {
    if (invalidLocations.length > 0) {
      console.warn(`${invalidLocations.length} locations filtered out due to invalid coordinates:`, 
        invalidLocations.map(l => ({ id: l.id, name: l.name || l.nameAr, error: l._validationError })));
    }
  }, [invalidLocations]);

  // Determine map center
  const mapCenter = getValidCenter(center || userLocation);

  const getIcon = (isSelected, type) => {
    if (isSelected) return selectedIcon;
    return type === "warehouse" ? warehouseIcon : pharmacyIcon;
  };

  const getLocationCoords = (location) => {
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

  // Render error state
  const renderErrorState = () => {
    const error = ERROR_MESSAGES[errorState] || ERROR_MESSAGES[ErrorState.API_ERROR];
    const Icon = error.icon;
    
    return (
      <div className={cn("surface flex flex-col items-center justify-center gap-4 p-6", className)} style={{ height, width }}>
        <Icon className="size-12 text-warning" />
        <div className="text-center">
          <h3 className="font-bold text-navy">{error.title}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
          {error.retryable && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleRetry}
              className="mt-4 gap-2"
            >
              <RefreshCw className="size-4" />
              إعادة المحاولة
            </Button>
          )}
          {!error.retryable && (
            <p className="mt-4 text-xs text-muted-foreground">
              إذا استمرت المشكلة، يرجى المحاولة لاحقاً أو التواصل مع الدعم.
            </p>
          )}
        </div>
      </div>
    );
  };

  // Render empty state
  const renderEmptyState = () => {
    const error = ERROR_MESSAGES[ErrorState.NO_LOCATIONS];
    const Icon = error.icon;
    
    return (
      <div className={cn("surface flex flex-col items-center justify-center gap-4 p-6", className)} style={{ height, width }}>
        <Icon className="size-12 text-muted-foreground" />
        <div className="text-center">
          <h3 className="font-bold text-navy">{error.title}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        </div>
      </div>
    );
  };

  // Show error state if any
  if (errorState !== ErrorState.NONE) {
    return renderErrorState();
  }

  // Show empty state if no valid locations
  if (validLocations.length === 0 && locations.length > 0) {
    return renderEmptyState();
  }

  // NOTE: MapContainer must render unconditionally. Gating it behind a
  // `mapReady` flag deadlocks the component: `mapReady` is only set from
  // MapContainer's own ref callback, so the skeleton below would never be
  // replaced by an actual map.
  return (
    <div 
      ref={containerRef}
      className={cn("relative rounded-2xl overflow-hidden border border-border", className)} 
      style={{ height, width }}
    >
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
        <TileLayerWithRetry
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={attribution}
          maxZoom={19}
          minZoom={3}
          onTileError={handleTileError}
          onTileLoad={handleTileLoad}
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

        {/* Location Markers */}
        {validLocations.map((location) => {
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
              // Keep the marker's click from bubbling to the map, otherwise
              // the map's closePopupOnClick closes the popup we just opened.
              bubblingMouseEvents={false}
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
            userZoom={zoom}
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

      {/* Legend (raised so it never covers Leaflet's attribution control) */}
      <div className="absolute bottom-8 end-4 z-10 rtl:end-auto rtl:start-4">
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