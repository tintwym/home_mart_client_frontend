'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/auth-redirect';
import { LogoutConfirmDialog } from '@/components/logout-confirm-dialog';
import { PageHeader, PageLoading } from '@/components/page-kit';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { useTranslations } from '@/hooks/use-translations';
import {
    User,
    Lock,
    CreditCard,
    Package,
    Store,
    Shield,
    ChevronRight,
    Sparkles,
    Smartphone,
    LogOut,
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type SettingsLink = {
    href: string;
    labelKey: string;
    descKey: string;
    icon: LucideIcon;
};

const LINK_DEFS: SettingsLink[] = [
    {
        href: '/settings/profile',
        labelKey: 'settings.profile',
        descKey: 'settings.profile_desc',
        icon: User,
    },
    {
        href: '/settings/password',
        labelKey: 'settings.password',
        descKey: 'settings.password_desc',
        icon: Lock,
    },
    {
        href: '/settings/payment',
        labelKey: 'settings.payment_methods',
        descKey: 'settings.payment_methods_desc',
        icon: CreditCard,
    },
    {
        href: '/settings/orders',
        labelKey: 'settings.purchases',
        descKey: 'settings.purchases_desc',
        icon: Package,
    },
    {
        href: '/settings/sales',
        labelKey: 'settings.sales',
        descKey: 'settings.sales_desc',
        icon: Store,
    },
    {
        href: '/settings/two-factor',
        labelKey: 'settings.two_factor',
        descKey: 'settings.two_factor_desc',
        icon: Shield,
    },
    {
        href: '/upgrades',
        labelKey: 'settings.upgrades',
        descKey: 'settings.upgrades_desc',
        icon: Sparkles,
    },
    {
        href: '/download',
        labelKey: 'settings.get_app',
        descKey: 'settings.get_app_desc',
        icon: Smartphone,
    },
];

export default function SettingsPage() {
    const { t } = useTranslations();
    const { user, loading } = useAuth();
    const router = useRouter();
    const getInitials = useInitials();
    const [logoutOpen, setLogoutOpen] = useState(false);

    const links = useMemo(
        () =>
            LINK_DEFS.map((link) => ({
                ...link,
                label: t(link.labelKey),
                desc: t(link.descKey),
            })),
        [t],
    );

    useEffect(() => {
        if (!loading && !user) router.replace(loginHref('/settings'));
    }, [loading, user, router]);

    if (loading) return <PageLoading label={t('common.loading')} />;
    if (!user) return <PageLoading label={t('common.loading')} />;

    return (
        <div className="mx-auto max-w-lg">
            <div className="mb-8 flex items-center gap-4 rounded-2xl border border-border/70 bg-secondary/40 p-5">
                <Avatar className="size-14 shrink-0 rounded-2xl">
                    <AvatarImage
                        src={user.avatar ?? undefined}
                        alt={user.name}
                        className="rounded-2xl"
                    />
                    <AvatarFallback className="rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
                        {getInitials(user.name)}
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <p className="font-display truncate text-lg font-semibold text-primary">
                        {user.name}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                        {user.email}
                    </p>
                </div>
            </div>

            <PageHeader as="h2" title={t('settings.title')} />

            <ul className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                {links.map(({ href, label, icon: Icon, desc }, index) => (
                    <li
                        key={href}
                        className={cn(index > 0 && 'border-t border-border/60')}
                    >
                        <Link
                            href={href}
                            className="flex items-center gap-3 p-4 transition-all duration-200 hover:bg-muted/40 active:scale-[0.995]"
                        >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
                                <Icon className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block font-medium">{label}</span>
                                <span className="block text-xs text-muted-foreground">
                                    {desc}
                                </span>
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                        </Link>
                    </li>
                ))}
            </ul>

            <button
                type="button"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/25 px-4 py-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/5"
                onClick={() => setLogoutOpen(true)}
                data-test="settings-logout-button"
            >
                <LogOut className="size-4" />
                {t('settings.logout')}
            </button>

            <LogoutConfirmDialog
                open={logoutOpen}
                onOpenChange={setLogoutOpen}
            />
        </div>
    );
}
