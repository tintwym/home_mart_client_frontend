'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import {
    getBootstrap,
    type BootstrapData,
} from '@/lib/api';
import { getLocaleCatalog } from '@/lib/locale-catalog';
import {
    ensureTimezoneCookie,
    maybeAutoDetectShopRegion,
} from '@/lib/geo-region';
import {
    readShopPrefs,
    saveShopCurrency,
    saveShopLocale,
    saveShopRegion,
} from '@/lib/shop-prefs';
import type { SharedData } from '@/types';
import { useAuthOptional } from '@/lib/auth';

type BootstrapContextValue = {
    data: BootstrapData | null;
    shared: SharedData;
    loading: boolean;
    error: string | null;
    refresh: (params?: {
        region?: string;
        currency?: string;
        locale?: string;
    }) => Promise<void>;
};

const emptyShared: SharedData = {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'Home Mart',
    auth: {
        user: null,
        cartListingIds: [],
        favoriteListingIds: [],
        chatUnreadCount: 0,
    },
    sidebarOpen: false,
    categories: [],
    categoryTree: [],
    locations: [],
    // Seed bundled English so first paint never shows raw i18n keys.
    translations: getLocaleCatalog('en'),
    locale: 'en',
};

const BootstrapContext = createContext<BootstrapContextValue | null>(null);

function toShared(data: BootstrapData | null, appName: string): SharedData {
    if (!data) return { ...emptyShared, name: appName };

    const authUser = data.auth?.user ?? null;
    const cartIds = (data.auth?.cart_listing_ids ?? []) as string[];
    const favIds = (data.auth?.favorite_listing_ids ?? []) as string[];
    const unread = Number(data.auth?.unread_messages ?? 0);

    let currency = data.currency as SharedData['currency'];
    if (typeof data.currency === 'string' && data.currencies) {
        const currenciesMap = data.currencies as Record<
            string,
            SharedData['currency']
        >;
        const code = data.currency;
        const byCode = Object.values(currenciesMap).find(
            (entry) =>
                entry &&
                typeof entry === 'object' &&
                (entry as { code?: string }).code === code,
        );
        currency =
            (byCode as SharedData['currency']) ??
            (currenciesMap[code] as SharedData['currency']) ??
            currency;
    }

    return {
        name: appName,
        auth: {
            user: authUser as SharedData['auth']['user'],
            cartListingIds: cartIds,
            favoriteListingIds: favIds,
            cartCount: cartIds.length,
            chatUnreadCount: unread,
        },
        sidebarOpen: false,
        categories: (data.categories ?? []) as SharedData['categories'],
        categoryTree: (data.category_tree ??
            []) as SharedData['categoryTree'],
        locations: (data.locations ?? []) as SharedData['locations'],
        region: data.region,
        currency,
        currencies: data.currencies as SharedData['currencies'],
        exchangeRates: data.exchange_rates,
        locale: data.locale ?? 'en',
        translations: data.translations ?? {},
        regionLabel:
            data.region && data.region_labels
                ? data.region_labels[data.region]
                : undefined,
    };
}

export function BootstrapProvider({ children }: { children: ReactNode }) {
    const auth = useAuthOptional();
    const [data, setData] = useState<BootstrapData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const appName = process.env.NEXT_PUBLIC_APP_NAME || 'Home Mart';

    const refresh = useCallback(
        async (params?: {
            region?: string;
            currency?: string;
            locale?: string;
        }) => {
            setLoading(true);
            setError(null);
            try {
                // Timezone cookie first — Vercel proxy IPs look like US without it.
                ensureTimezoneCookie();
                // Allow Location / TZ → live region (unless user manually picked country).
                if (!params?.region) {
                    await maybeAutoDetectShopRegion();
                }
                const prefs = readShopPrefs();
                const boot = await getBootstrap({
                    region: params?.region ?? prefs.region,
                    currency: params?.currency ?? prefs.currency,
                    locale: params?.locale ?? prefs.locale,
                });
                setData(boot);
                // Keep local prefs aligned with bootstrap — but never clobber a
                // manual picker choice, and prefer GPS-detected prefs already saved.
                const prefsAfterDetect = readShopPrefs();
                if (boot.region && !prefsAfterDetect.region) {
                    saveShopRegion(boot.region);
                    if (boot.locale) saveShopLocale(boot.locale);
                    const currencyCode =
                        typeof boot.currency === 'string'
                            ? boot.currency
                            : (boot.currency as { code?: string } | undefined)
                                  ?.code;
                    if (currencyCode) saveShopCurrency(currencyCode);
                }
            } catch (e) {
                setError(
                    e instanceof Error ? e.message : 'Failed to load bootstrap',
                );
            } finally {
                setLoading(false);
            }
        },
        [auth?.token],
    );

    useEffect(() => {
        void refresh();
    }, [refresh, auth?.token]);

    useEffect(() => {
        (
            globalThis as unknown as {
                __hmBootstrapRefresh?: () => void;
            }
        ).__hmBootstrapRefresh = () => {
            void refresh();
        };
        return () => {
            delete (
                globalThis as unknown as {
                    __hmBootstrapRefresh?: () => void;
                }
            ).__hmBootstrapRefresh;
        };
    }, [refresh]);

    const shared = useMemo(() => {
        let base = toShared(data, appName);
        // Before bootstrap returns, seed the user's preferred locale from localStorage
        // so cart drawer / header never flash raw keys during API cold starts.
        if (!data) {
            const prefs = readShopPrefs();
            const locale = prefs.locale ?? 'en';
            base = {
                ...base,
                locale,
                translations: getLocaleCatalog(locale),
            };
        }
        if (auth?.user) {
            return {
                ...base,
                auth: {
                    ...base.auth,
                    user: auth.user as SharedData['auth']['user'],
                },
            };
        }
        return base;
    }, [data, appName, auth?.user]);

    const value = useMemo(
        () => ({ data, shared, loading, error, refresh }),
        [data, shared, loading, error, refresh],
    );

    return (
        <BootstrapContext.Provider value={value}>
            {children}
        </BootstrapContext.Provider>
    );
}

export function useBootstrap(): BootstrapContextValue {
    const ctx = useContext(BootstrapContext);
    if (!ctx) {
        throw new Error('useBootstrap must be used within BootstrapProvider');
    }
    return ctx;
}

export function useBootstrapOptional(): BootstrapContextValue | null {
    return useContext(BootstrapContext);
}

export function useSharedProps(): SharedData {
    const ctx = useBootstrapOptional();
    return ctx?.shared ?? emptyShared;
}
