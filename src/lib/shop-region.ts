/** Mirrors backend ShopConfig.REGION_LOCALES / currencyCodeForRegion. */
export const REGION_LOCALES: Record<string, string> = {
    VN: 'vi',
    MM: 'my',
    SG: 'en',
    US: 'en',
};

export const REGION_CURRENCIES: Record<string, string> = {
    VN: 'VND',
    MM: 'MMK',
    SG: 'SGD',
    US: 'USD',
};

export function localeForRegion(region: string): string {
    return REGION_LOCALES[region.toUpperCase()] ?? 'en';
}

export function currencyForRegion(region: string): string {
    return REGION_CURRENCIES[region.toUpperCase()] ?? 'USD';
}
