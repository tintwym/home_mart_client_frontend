const REGION_KEY = 'hm_shop_region';
const CURRENCY_KEY = 'hm_shop_currency';
const LOCALE_KEY = 'hm_shop_locale';
/** User picked a country/region in the UI — GPS must not overwrite region/currency. */
const REGION_MANUAL_KEY = 'hm_shop_region_manual';
/** User picked a language in the UI — GPS may still update region/currency. */
const LOCALE_MANUAL_KEY = 'hm_shop_locale_manual';
/** Legacy flag from older builds (treated as region+locale manual). */
const LEGACY_MANUAL_KEY = 'hm_shop_prefs_manual';

export function readShopPrefs(): {
    region?: string;
    currency?: string;
    locale?: string;
} {
    if (typeof localStorage === 'undefined') return {};
    return {
        region: localStorage.getItem(REGION_KEY) ?? undefined,
        currency: localStorage.getItem(CURRENCY_KEY) ?? undefined,
        locale: localStorage.getItem(LOCALE_KEY) ?? undefined,
    };
}

function clearLegacyManualFlag(): void {
    // Old builds set one flag for any UI touch (including language-only),
    // which froze GPS and left people on US + Tiếng Việt + USD.
    if (localStorage.getItem(LEGACY_MANUAL_KEY) === '1') {
        localStorage.removeItem(LEGACY_MANUAL_KEY);
    }
}

export function isRegionManual(): boolean {
    if (typeof localStorage === 'undefined') return false;
    clearLegacyManualFlag();
    return localStorage.getItem(REGION_MANUAL_KEY) === '1';
}

export function isLocaleManual(): boolean {
    if (typeof localStorage === 'undefined') return false;
    clearLegacyManualFlag();
    return localStorage.getItem(LOCALE_MANUAL_KEY) === '1';
}

/** @deprecated use isRegionManual — kept for call sites that block all auto-detect */
export function isShopPrefsManual(): boolean {
    return isRegionManual();
}

export function markRegionManual(): void {
    localStorage.setItem(REGION_MANUAL_KEY, '1');
    // Clear legacy so language-only picks no longer freeze region forever.
    localStorage.removeItem(LEGACY_MANUAL_KEY);
}

export function markLocaleManual(): void {
    localStorage.setItem(LOCALE_MANUAL_KEY, '1');
    localStorage.removeItem(LEGACY_MANUAL_KEY);
}

/** @deprecated */
export function markShopPrefsManual(): void {
    markRegionManual();
}

export function saveShopRegion(region: string): void {
    localStorage.setItem(REGION_KEY, region);
}

export function saveShopCurrency(currency: string): void {
    localStorage.setItem(CURRENCY_KEY, currency);
}

export function saveShopLocale(locale: string): void {
    localStorage.setItem(LOCALE_KEY, locale);
}

/**
 * GPS/IP result: region always drives currency.
 * Locale follows region unless the user manually picked a language.
 */
export function saveDetectedShopPrefs(prefs: {
    region: string;
    locale: string;
    currency: string;
}): void {
    if (isRegionManual()) return;
    saveShopRegion(prefs.region);
    saveShopCurrency(prefs.currency);
    if (!isLocaleManual()) {
        saveShopLocale(prefs.locale);
    }
}
