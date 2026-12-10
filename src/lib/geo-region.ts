'use client';

import { apiFetch } from '@/lib/api';
import {
    readShopPrefs,
    saveShopCurrency,
    saveShopLocale,
    saveShopRegion,
} from '@/lib/shop-prefs';
import {
    currencyForRegion,
    localeForRegion,
} from '@/lib/shop-region';

const GPS_COOKIE = 'user_gps';
const GPS_PROMPTED_KEY = 'hm_gps_prompted';

export type DetectedRegion = {
    region: string;
    currency: string;
    locale: string;
};

function setGpsCookie(lat: number, lng: number) {
    if (typeof document === 'undefined') return;
    const value = encodeURIComponent(`${lat},${lng}`);
    document.cookie = `${GPS_COOKIE}=${value};path=/;max-age=${60 * 60 * 24 * 30};samesite=lax`;
    // Helps private-IP / VPN fallbacks on the backend.
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (tz) {
            document.cookie = `user_timezone=${encodeURIComponent(tz)};path=/;max-age=${60 * 60 * 24 * 30};samesite=lax`;
        }
    } catch {
        /* ignore */
    }
}

function readGpsCookie(): string | null {
    if (typeof document === 'undefined') return null;
    const match = document.cookie
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${GPS_COOKIE}=`));
    if (!match) return null;
    return decodeURIComponent(match.slice(GPS_COOKIE.length + 1));
}

async function readDeviceGps(): Promise<{ lat: number; lng: number } | null> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
    return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                resolve({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                });
            },
            () => resolve(null),
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
        );
    });
}

export async function detectRegionFromGps(): Promise<DetectedRegion | null> {
    const coords = await readDeviceGps();
    if (coords) {
        setGpsCookie(coords.lat, coords.lng);
    }
    const gpsHeader = coords
        ? `${coords.lat},${coords.lng}`
        : readGpsCookie();

    try {
        const headers = new Headers();
        if (gpsHeader) headers.set('X-User-Gps', gpsHeader);
        const data = await apiFetch<DetectedRegion>('/api/detect-region', {
            auth: false,
            headers,
        });
        if (!data?.region) return null;
        return {
            region: data.region.toUpperCase(),
            currency: data.currency || currencyForRegion(data.region),
            locale: data.locale || localeForRegion(data.region),
        };
    } catch {
        return null;
    }
}

/**
 * First-visit auto region: only when the user has no saved shop prefs.
 * Saves region + matching locale + currency (VN → vi + VND).
 */
export async function maybeAutoDetectShopRegion(): Promise<DetectedRegion | null> {
    if (typeof localStorage === 'undefined') return null;
    const prefs = readShopPrefs();
    if (prefs.region) return null;

    const prompted = localStorage.getItem(GPS_PROMPTED_KEY);
    // Still try IP/GPS detect even if permission was denied once —
    // backend falls back to IP when X-User-Gps is absent.
    if (!prompted) {
        localStorage.setItem(GPS_PROMPTED_KEY, '1');
    }

    const detected = await detectRegionFromGps();
    if (!detected) return null;

    saveShopRegion(detected.region);
    saveShopLocale(detected.locale);
    saveShopCurrency(detected.currency);
    return detected;
}
