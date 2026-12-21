"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp?: number;
}

export interface UseUserLocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  autoRequest?: boolean;
  watchPosition?: boolean;
}

export interface UseUserLocationReturn {
  location: UserLocation | null;
  error: GeolocationPositionError | null;
  loading: boolean;
  requestLocation: () => Promise<UserLocation | null>;
  clearLocation: () => void;
  isSupported: boolean;
}

/**
 * Hook to get and watch user's geolocation
 * Handles permissions, errors, and provides a clean API
 */
export function useUserLocation(options: UseUserLocationOptions = {}): UseUserLocationReturn {
  const {
    enableHighAccuracy = true,
    timeout = 10000,
    maximumAge = 0,
    autoRequest = false,
    watchPosition = false,
  } = options;

  // Start as null so the first client render matches the server-rendered HTML.
  // The cached value is read after hydration (see effect below) to avoid a
  // hydration mismatch for returning visitors.
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [error, setError] = useState<GeolocationPositionError | null>(null);
  const [loading, setLoading] = useState(false);
  // Not rendered directly by any consumer, so a client-only value is safe here.
  const [isSupported] = useState<boolean>(
    () => typeof window !== "undefined" && "geolocation" in navigator
  );
  const watchIdRef = useRef<number | null>(null);

  // Restore the cached location once, after hydration. Deferred via microtask
  // so the effect body never triggers a synchronous state update
  // (react-hooks/set-state-in-effect).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const cached = localStorage.getItem("maros-user-location");
        if (!cached) return;
        const parsed = JSON.parse(cached);
        // Only use if less than 30 minutes old
        if (parsed?.timestamp && Date.now() - parsed.timestamp < 30 * 60 * 1000) {
          setLocation(parsed as UserLocation);
        }
      } catch {
        // Ignore cache errors
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const requestLocation = useCallback((): Promise<UserLocation | null> => {
    if (!isSupported) {
      setError({
        code: GeolocationPositionError.PERMISSION_DENIED,
        message: "المتصفح لا يدعم تحديد الموقع",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError);
      return Promise.resolve(null);
    }

    setLoading(true);
    setError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation: UserLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          };
          
          setLocation(newLocation);
          setLoading(false);
          
          // Cache location
          try {
            localStorage.setItem("maros-user-location", JSON.stringify(newLocation));
          } catch {
            // Ignore cache errors
          }
          
          resolve(newLocation);
        },
        (err) => {
          setError(err);
          setLoading(false);
          resolve(null);
        },
        { enableHighAccuracy, timeout, maximumAge }
      );
    });
  }, [isSupported, enableHighAccuracy, timeout, maximumAge]);

  const clearLocation = useCallback(() => {
    setLocation(null);
    setError(null);
    try {
      localStorage.removeItem("maros-user-location");
    } catch {
      // Ignore
    }
  }, []);

  // Auto-request on mount if enabled.
  // Deferred via microtask so the effect body itself never triggers a
  // synchronous state update (react-hooks/set-state-in-effect).
  useEffect(() => {
    if (!autoRequest || !isSupported) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void requestLocation();
    });
    return () => {
      cancelled = true;
    };
  }, [autoRequest, isSupported, requestLocation]);

  // Watch position if enabled
  useEffect(() => {
    if (!watchPosition || !isSupported) return;

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation: UserLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        };
        setLocation(newLocation);
        
        // Update cache
        try {
          localStorage.setItem("maros-user-location", JSON.stringify(newLocation));
        } catch {
          // Ignore
        }
      },
      (err) => {
        setError(err);
      },
      { enableHighAccuracy, timeout, maximumAge }
    );

    watchIdRef.current = id;

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [watchPosition, isSupported, enableHighAccuracy, timeout, maximumAge]);

  return {
    location,
    error,
    loading,
    requestLocation,
    clearLocation,
    isSupported,
  };
}

/**
 * Hook to calculate distance between two coordinates (Haversine formula)
 * Returns distance in kilometers
 */
export function useDistance(
  userLocation: UserLocation | null,
  targetLat: number,
  targetLng: number
): number | null {
  if (!userLocation) return null;

  const R = 6371; // Earth's radius in km
  const dLat = toRad(targetLat - userLocation.lat);
  const dLng = toRad(targetLng - userLocation.lng);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(userLocation.lat)) * Math.cos(toRad(targetLat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Format distance for display
 */
export function formatDistance(km: number | null): string {
  if (km === null) return "—";
  if (km < 1) return `${Math.round(km * 1000)} م`;
  if (km < 10) return `${km.toFixed(1)} كم`;
  return `${Math.round(km)} كم`;
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 * Returns distance in kilometers
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}