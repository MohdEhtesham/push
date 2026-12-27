import { useEffect, useState } from 'react';
import { NativeEventEmitter, NativeModules } from 'react-native';

type NativeCompass = {
  isAvailable(): Promise<boolean>;
  start(): void;
  stop(): void;
  getDeclination(lat: number, lon: number): Promise<number>;
};

const Native: NativeCompass | undefined = NativeModules.QiblaCompass;

if (!Native && __DEV__) {
  console.warn('QiblaCompass native module is missing: rebuild the Android app (npm run android).');
}

export type CompassState = {
  /** Heading of the top of the phone, degrees clockwise from true North; null until the first reading. */
  heading: number | null;
  /** 0 = unreliable … 3 = high (Android SensorManager accuracy). */
  accuracy: number;
  /** null while checking, false when the phone has no compass sensor. */
  supported: boolean | null;
};

/** Live compass from the QiblaCompass native module (android/app/.../QiblaCompassModule.kt). */
export function useCompass(lat: number | null, lon: number | null): CompassState {
  const [supported, setSupported] = useState<boolean | null>(Native ? null : false);
  const [magnetic, setMagnetic] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState(3);
  const [declination, setDeclination] = useState(0);

  useEffect(() => {
    if (!Native) return;
    let alive = true;
    const emitter = new NativeEventEmitter(NativeModules.QiblaCompass);
    const sub = emitter.addListener('QiblaCompassHeading', (e: { heading: number; accuracy: number }) => {
      if (!alive) return;
      setMagnetic(e.heading);
      setAccuracy(e.accuracy);
    });
    Native.isAvailable()
      .then(ok => {
        if (!alive) return;
        setSupported(ok);
        if (ok) Native.start();
      })
      .catch(() => alive && setSupported(false));
    return () => {
      alive = false;
      sub.remove();
      Native.stop();
    };
  }, []);

  useEffect(() => {
    if (!Native || lat === null || lon === null) return;
    Native.getDeclination(lat, lon)
      .then(setDeclination)
      .catch(() => setDeclination(0));
  }, [lat, lon]);

  const heading = magnetic === null ? null : (magnetic + declination + 360) % 360;
  return { heading, accuracy, supported };
}
