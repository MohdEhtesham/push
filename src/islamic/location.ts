import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';

export class LocationError extends Error {
  constructor(public kind: 'denied' | 'failed') {
    super(kind);
  }
}

function position(highAccuracy: boolean): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      e => reject(e),
      {
        enableHighAccuracy: highAccuracy,
        timeout: highAccuracy ? 25000 : 15000,
        maximumAge: 10 * 60 * 1000,
      },
    );
  });
}

const round = (n: number) => Math.round(n * 10000) / 10000;

/** Asks for permission, then tries a quick network fix before falling back to GPS. */
export async function getCurrentCoords(): Promise<{ lat: number; lon: number }> {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    const granted = Object.values(result).some(v => v === PermissionsAndroid.RESULTS.GRANTED);
    if (!granted) throw new LocationError('denied');
  }
  let coords: { lat: number; lon: number };
  try {
    coords = await position(false);
  } catch (first: any) {
    if (first?.code === 1) throw new LocationError('denied');
    try {
      coords = await position(true);
    } catch (second: any) {
      throw new LocationError(second?.code === 1 ? 'denied' : 'failed');
    }
  }
  return { lat: round(coords.lat), lon: round(coords.lon) };
}
