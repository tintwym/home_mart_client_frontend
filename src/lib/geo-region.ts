'use client';

import { apiFetch } from '@/lib/api';
import {
    isRegionManual,
    saveDetectedShopPrefs,
} from '@/lib/shop-prefs';
import {
    currencyForRegion,
    localeForRegion,
} from '@/lib/shop-region';

const GPS_COOKIE = 'user_gps';
const TZ_COOKIE = 'user_timezone';

export type DetectedRegion = {
    region: string;
    currency: string;
    locale: string;
};

/** Always stamp timezone so /api/detect-region can resolve VN without GPS. */
export function ensureTimezoneCookie(): string | null {
    if (typeof document === 'undefined') return null;
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (!tz) return null;
        document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)};path=/;max-age=${60 * 60 * 24 * 30};samesite=lax`;
        return tz;
    } catch {
        return null;
    }
}

function setGpsCookie(lat: number, lng: number) {
    if (typeof document === 'undefined') return;
    const value = encodeURIComponent(`${lat},${lng}`);
    document.cookie = `${GPS_COOKIE}=${value};path=/;max-age=${60 * 60 * 24 * 30};samesite=lax`;
    ensureTimezoneCookie();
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

/**
 * Client-side safety net when the API still returns a proxy IP region (US)
 * but the device timezone is clearly Vietnam / Myanmar / Singapore.
 */
function regionFromDeviceTimezone(): string | null {
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const map: Record<string, string> = {
            'Asia/Ho_Chi_Minh': 'VN',
            'Asia/Saigon': 'VN',
            'Asia/Yangon': 'MM',
            'Asia/Rangoon': 'MM',
            'Asia/Singapore': 'SG',
        };
        return map[tz] ?? null;
    } catch {
        return null;
    }
}

export async function detectRegionFromGps(): Promise<DetectedRegion | null> {
    const tz = ensureTimezoneCookie();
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
        if (tz) headers.set('X-User-Timezone', tz);

        const data = await apiFetch<DetectedRegion>('/api/detect-region', {
            auth: false,
            headers,
        });
        if (!data?.region) return null;

        let region = data.region.toUpperCase();
        // If GPS was unavailable and API mirrored Vercel’s US egress, trust device TZ.
        if (!gpsHeader) {
            const tzRegion = regionFromDeviceTimezone();
            if (tzRegion && region === 'US' && tzRegion !== 'US') {
                region = tzRegion;
            }
        }

        return {
            region,
            currency: currencyForRegion(region),
            locale: localeForRegion(region),
        };
    } catch {
        const tzRegion = regionFromDeviceTimezone();
        if (!tzRegion) return null;
        return {
            region: tzRegion,
            currency: currencyForRegion(tzRegion),
            locale: localeForRegion(tzRegion),
        };
    }
}

/**
 * Allow Location / timezone → current region, then language + currency follow.
 * Skips only when the user manually picked a country/region.
 */
export async function maybeAutoDetectShopRegion(): Promise<DetectedRegion | null> {
    if (typeof localStorage === 'undefined') return null;
    if (isRegionManual()) return null;

    const detected = await detectRegionFromGps();
    if (!detected) return null;

    saveDetectedShopPrefs(detected);
    return detected;
}
