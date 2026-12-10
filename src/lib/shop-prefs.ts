const REGION_KEY = 'hm_shop_region';
const CURRENCY_KEY = 'hm_shop_currency';
const LOCALE_KEY = 'hm_shop_locale';
const MANUAL_KEY = 'hm_shop_prefs_manual';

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

/** User picked region/language in the UI — GPS must not overwrite. */
export function isShopPrefsManual(): boolean {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(MANUAL_KEY) === '1';
}

export function markShopPrefsManual(): void {
    localStorage.setItem(MANUAL_KEY, '1');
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

/** Persist GPS/IP result: region drives locale + currency (VN → vi + VND). */
export function saveDetectedShopPrefs(prefs: {
    region: string;
    locale: string;
    currency: string;
}): void {
    saveShopRegion(prefs.region);
    saveShopLocale(prefs.locale);
    saveShopCurrency(prefs.currency);
}
