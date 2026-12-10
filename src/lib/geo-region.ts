'use client';

import { apiFetch } from '@/lib/api';
import {
    isShopPrefsManual,
    saveDetectedShopPrefs,
} from '@/lib/shop-prefs';
import {
    currencyForRegion,
    localeForRegion,
} from '@/lib/shop-region';

const GPS_COOKIE = 'user_gps';

export type DetectedRegion = {
    region: string;
    currency: string;
    locale: string;
};

function setGpsCookie(lat: number, lng: number) {
    if (typeof document === 'undefined') return;
    const value = encodeURIComponent(`${lat},${lng}`);
    document.cookie = `${GPS_COOKIE}=${value};path=/;max-age=${60 * 60 * 24 * 30};samesite=lax`;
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
            { enableHighAccuracy: false, timeout: 12_000, maximumAge: 60_000 },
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
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (tz) headers.set('X-User-Timezone', tz);
        } catch {
            /* ignore */
        }
        const data = await apiFetch<DetectedRegion>('/api/detect-region', {
            auth: false,
            headers,
        });
        if (!data?.region) return null;
        const region = data.region.toUpperCase();
        return {
            region,
            currency: data.currency || currencyForRegion(region),
            locale: data.locale || localeForRegion(region),
        };
    } catch {
        return null;
    }
}

/**
 * Allow Location → current region, then language + currency follow (VN → vi + VND).
 * Skips only when the user manually picked region/language in the UI.
 */
export async function maybeAutoDetectShopRegion(): Promise<DetectedRegion | null> {
    if (typeof localStorage === 'undefined') return null;
    if (isShopPrefsManual()) return null;

    const detected = await detectRegionFromGps();
    if (!detected) return null;

    saveDetectedShopPrefs(detected);
    return detected;
}
