const KAABA = { lat: 21.4225, lon: 39.8262 };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Great-circle bearing from the given point to the Kaaba, in degrees clockwise from true North. */
export function qiblaBearing(lat: number, lon: number): number {
  const p1 = rad(lat);
  const p2 = rad(KAABA.lat);
  const dl = rad(KAABA.lon - lon);
  const y = Math.sin(dl);
  const x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** Distance to the Kaaba in kilometres (haversine). */
export function distanceToKaaba(lat: number, lon: number): number {
  const R = 6371;
  const dp = rad(KAABA.lat - lat);
  const dl = rad(KAABA.lon - lon);
  const a =
    Math.sin(dp / 2) ** 2 +
    Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Signed turn from `heading` to `target`, -180…180 (positive = turn right / clockwise). */
export function turnAngle(heading: number, target: number): number {
  return ((target - heading + 540) % 360) - 180;
}
