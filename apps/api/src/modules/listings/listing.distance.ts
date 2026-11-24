import type { DistanceBucket } from '@marketnear/shared';
export function haversineKm(a: readonly number[], b: readonly number[]): number {
  const rad = (degrees: number) => degrees * Math.PI / 180;
  const lat1 = rad(a[1]!); const lat2 = rad(b[1]!);
  const dLat = lat2 - lat1; const dLon = rad(b[0]! - a[0]!);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
export function bucketForKm(km: number, sameZone = false): DistanceBucket {
  if (sameZone || km < 1) return '<1km';
  if (km <= 3) return '1-3km';
  if (km <= 6) return '3-6km';
  return '>6km';
}

