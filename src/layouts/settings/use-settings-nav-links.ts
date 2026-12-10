import type { AppHref } from '@/types/href';
import type { LucideIcon } from 'lucide-react';
import {
    CreditCard,
    Key,
    Package,
    Shield,
    Store,
    User,
} from 'lucide-react';
import { paths } from '@/lib/paths';
import { useTranslations } from '@/hooks/use-translations';

export type SettingsNavLink = {
    title: string;
    href: AppHref;
    icon: LucideIcon;
};

function labelOr(translated: string, key: string, fallback: string) {
    return translated === key ? fallback : translated;
}

export function useSettingsNavLinks(): SettingsNavLink[] {
    const { t } = useTranslations();

    return [
        {
            title: t('settings.profile'),
            href: paths.settings.profile,
            icon: User,
        },
        {
            title: t('settings.password'),
            href: paths.settings.password,
            icon: Key,
        },
        {
            title: t('settings.payment'),
            href: paths.settings.payment,
            icon: CreditCard,
        },
        {
            title: t('settings.two_factor'),
            href: paths.settings.twoFactor,
            icon: Shield,
        },
        {
            title: labelOr(
                t('settings.purchases'),
                'settings.purchases',
                'Purchases',
            ),
            href: paths.settings.orders,
            icon: Package,
        },
        {
            title: labelOr(t('settings.sales'), 'settings.sales', 'Sales'),
            href: paths.settings.sales,
            icon: Store,
        },
    ];
}
