const R = 6371; // Earth radius, km
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

export function distanceKm(lat1, lon1, lat2, lon2) {
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Initial bearing from point 1 to point 2, degrees clockwise from north (0-360). */
export function bearingDeg(lat1, lon1, lat2, lon2) {
  const dLon = rad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(rad(lat2));
  const x =
    Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
    Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(dLon);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** Bounding box that fully contains a circle of radiusKm around the point. */
export function boundingBox(lat, lon, radiusKm) {
  const dLat = deg(radiusKm / R);
  const dLon = deg(radiusKm / (R * Math.cos(rad(lat))));
  return {
    lamin: Math.max(-90, lat - dLat),
    lamax: Math.min(90, lat + dLat),
    lomin: Math.max(-180, lon - dLon),
    lomax: Math.min(180, lon + dLon),
  };
}

/** Radar-plane position (x right, y down) as a fraction of the radius; r <= 1 is in range. */
export function radarPosition(userLat, userLon, lat, lon, rangeKm) {
  const d = distanceKm(userLat, userLon, lat, lon);
  const b = rad(bearingDeg(userLat, userLon, lat, lon));
  const r = d / rangeKm;
  return { x: r * Math.sin(b), y: -r * Math.cos(b), r, distanceKm: d };
}

const CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function cardinal(bearing) {
  return CARDINALS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
}
