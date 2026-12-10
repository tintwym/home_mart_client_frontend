'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getOrders } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/auth-redirect';
import {
    BackLink,
    PageError,
    PageHeader,
    PageLoading,
} from '@/components/page-kit';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { CurrencyFormatter } from '@/components/currency-formatter';
import { useTranslations } from '@/hooks/use-translations';
import { cn } from '@/lib/utils';

type OrderItem = {
    listing?: { title?: string } | null;
};

type Order = {
    id: string;
    status?: string;
    total?: number;
    created_at?: string;
    listing?: { title?: string };
    items?: OrderItem[];
};

function canMarkComplete(status?: string) {
    return status === 'paid';
}

function statusTone(status?: string) {
    switch (status) {
        case 'paid':
        case 'completed':
            return 'bg-primary/10 text-primary';
        case 'arranged':
        case 'buyer_paid':
        case 'pending':
            return 'bg-secondary/30 text-secondary-foreground';
        case 'cancelled':
            return 'bg-muted text-muted-foreground';
        default:
            return 'bg-muted/60 text-muted-foreground';
    }
}

export default function OrdersSettingsPage() {
    const { t } = useTranslations();
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const orderTitle = (o: Order): string => {
        const fromItems = o.items
            ?.map((i) => i.listing?.title)
            .filter(Boolean) as string[] | undefined;
        if (fromItems && fromItems.length > 0) {
            if (fromItems.length === 1) return fromItems[0]!;
            return `${fromItems[0]} ${t('orders.more_items', { count: fromItems.length - 1 })}`;
        }
        return o.listing?.title || `${t('orders.order_id')}${o.id.slice(0, 8)}…`;
    };

    const statusLabel = (status?: string) => {
        switch (status) {
            case 'paid':
                return t('orders.status_paid');
            case 'completed':
                return t('orders.status_completed');
            case 'arranged':
                return t('orders.status_arranged');
            case 'buyer_paid':
                return t('orders.status_buyer_paid');
            case 'reserved':
                return t('orders.status_reserved');
            case 'pending':
                return t('orders.status_pending');
            case 'cancelled':
                return t('orders.status_cancelled');
            default:
                return status || t('common.unknown');
        }
    };

    const load = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getOrders();
            const rows = Array.isArray(res)
                ? res
                : ((res as { data?: Order[]; orders?: Order[] }).data ??
                  (res as { orders?: Order[] }).orders ??
                  []);
            setOrders(rows as Order[]);
        } catch (e) {
            setError(
                e instanceof Error ? e.message : t('orders.load_failed'),
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!authLoading && !user) {
            router.replace(loginHref('/settings/orders'));
            return;
        }
        if (user) void load();
    }, [authLoading, user, router]);

    return (
        <div className="mx-auto max-w-lg">
            <BackLink href="/settings" label={t('settings.title')} />
            <PageHeader
                as="h1"
                title={t('orders.purchases_title')}
                description={t('orders.purchases_description')}
            />
            {loading || authLoading ? (
                <PageLoading label={t('orders.loading_purchases')} />
            ) : error ? (
                <PageError message={error} onRetry={() => void load()} />
            ) : orders.length === 0 ? (
                <EmptyState
                    type="generic"
                    title={t('orders.no_purchases')}
                    description={t('orders.no_purchases_description')}
                    actionLabel={t('orders.browse_listings')}
                    actionHref="/"
                />
            ) : (
                <ul className="space-y-3">
                    {orders.map((o) => (
                        <li
                            key={o.id}
                            className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="font-medium">
                                        {orderTitle(o)}
                                    </div>
                                    {o.total != null ? (
                                        <p className="mt-1 text-sm font-semibold text-primary">
                                            <CurrencyFormatter amount={o.total} />
                                        </p>
                                    ) : null}
                                    {o.created_at ? (
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {new Date(
                                                o.created_at,
                                            ).toLocaleString()}
                                        </p>
                                    ) : null}
                                </div>
                                <span
                                    className={cn(
                                        'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                        statusTone(o.status),
                                    )}
                                >
                                    {statusLabel(o.status)}
                                </span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {o.status === 'arranged' ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={async () => {
                                            try {
                                                await apiFetch(
                                                    `/api/orders/${o.id}/buyer-paid`,
                                                    {
                                                        method: 'POST',
                                                        body: {},
                                                    },
                                                );
                                                await load();
                                            } catch (e) {
                                                alert(
                                                    e instanceof Error
                                                        ? e.message
                                                        : t('orders.action_failed'),
                                                );
                                            }
                                        }}
                                    >
                                        {t('orders.ive_paid')}
                                    </Button>
                                ) : null}
                                {canMarkComplete(o.status) ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={async () => {
                                            try {
                                                await apiFetch(
                                                    `/api/orders/${o.id}/complete`,
                                                    {
                                                        method: 'POST',
                                                        body: {},
                                                    },
                                                );
                                                await load();
                                            } catch (e) {
                                                alert(
                                                    e instanceof Error
                                                        ? e.message
                                                        : t('orders.action_failed'),
                                                );
                                            }
                                        }}
                                    >
                                        {t('orders.mark_complete')}
                                    </Button>
                                ) : null}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
