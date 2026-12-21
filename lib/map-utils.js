/**
 * MARO - Unified Map Utilities
 * Validation and helpers for map coordinates and locations
 */

export const COORDINATE_RANGES = {
  lat: { min: -90, max: 90 },
  lng: { min: -180, max: 180 },
};

/**
 * Check if a value is a valid finite number
 */
export function isValidNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Validate latitude
 */
export function isValidLatitude(lat) {
  return isValidNumber(lat) && lat >= COORDINATE_RANGES.lat.min && lat <= COORDINATE_RANGES.lat.max;
}

/**
 * Validate longitude
 */
export function isValidLongitude(lng) {
  return isValidNumber(lng) && lng >= COORDINATE_RANGES.lng.min && lng <= COORDINATE_RANGES.lng.max;
}

/**
 * Validate a coordinate pair
 * Returns { valid: boolean, lat?: number, lng?: number, error?: string }
 */
export function validateCoordinates(lat, lng) {
  if (!isValidNumber(lat)) {
    return { valid: false, error: 'Invalid latitude: not a finite number' };
  }
  if (!isValidNumber(lng)) {
    return { valid: false, error: 'Invalid longitude: not a finite number' };
  }
  if (!isValidLatitude(lat)) {
    return { valid: false, error: `Invalid latitude: must be between ${COORDINATE_RANGES.lat.min} and ${COORDINATE_RANGES.lat.max}` };
  }
  if (!isValidLongitude(lng)) {
    return { valid: false, error: `Invalid longitude: must be between ${COORDINATE_RANGES.lng.min} and ${COORDINATE_RANGES.lng.max}` };
  }
  return { valid: true, lat, lng };
}

/**
 * Extract and validate coordinates from a location object
 * Supports both camelCase (latitude/longitude) and snake_case (lat/lng) from different APIs
 * Returns { valid: boolean, lat?: number, lng?: number, error?: string, source?: string }
 */
export function extractValidCoordinates(location) {
  if (!location || typeof location !== 'object') {
    return { valid: false, error: 'Location object is null or undefined' };
  }

  // Try camelCase first (latitude/longitude)
  const lat = location.latitude ?? location.lat;
  const lng = location.longitude ?? location.lng;

  if (lat === undefined || lat === null || lng === undefined || lng === null) {
    return { 
      valid: false, 
      error: 'Missing coordinates: both latitude/longitude (or lat/lng) required',
      source: Object.keys(location).join(', ')
    };
  }

  const result = validateCoordinates(lat, lng);
  if (!result.valid) {
    return { ...result, source: 'camelCase' };
  }

  return { valid: true, lat: result.lat, lng: result.lng, source: 'camelCase' };
}

/**
 * Filter locations to only those with valid coordinates
 * Returns { validLocations: Array, invalidLocations: Array }
 */
export function filterValidLocations(locations) {
  if (!Array.isArray(locations)) {
    return { validLocations: [], invalidLocations: [] };
  }

  const validLocations = [];
  const invalidLocations = [];

  for (const loc of locations) {
    const result = extractValidCoordinates(loc);
    if (result.valid) {
      validLocations.push({ ...loc, _validCoords: { lat: result.lat, lng: result.lng } });
    } else {
      invalidLocations.push({ ...loc, _validationError: result.error });
    }
  }

  return { validLocations, invalidLocations };
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const toRad = (deg) => deg * (Math.PI / 180);
  
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Format distance for display
 */
export function formatDistance(km) {
  if (!isValidNumber(km) || km === null) return '—';
  if (km < 1) return `${Math.round(km * 1000)} م`;
  if (km < 10) return `${km.toFixed(1)} كم`;
  return `${Math.round(km)} كم`;
}

/**
 * Default fallback center (Cairo, Egypt)
 */
export const DEFAULT_CENTER = { lat: 30.0444, lng: 31.2357 };

/**
 * Get a valid center coordinate, falling back to default
 */
export function getValidCenter(center) {
  if (center && isValidLatitude(center.lat) && isValidLongitude(center.lng)) {
    return { lat: center.lat, lng: center.lng };
  }
  return DEFAULT_CENTER;
}