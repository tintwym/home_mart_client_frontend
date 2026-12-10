'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getSoldOrders } from '@/lib/api';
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

function orderTitle(o: Order): string {
    const fromItems = o.items
        ?.map((i) => i.listing?.title)
        .filter(Boolean) as string[] | undefined;
    if (fromItems && fromItems.length > 0) {
        if (fromItems.length === 1) return fromItems[0]!;
        return `${fromItems[0]} +${fromItems.length - 1} more`;
    }
    return o.listing?.title || `Order ${o.id.slice(0, 8)}…`;
}

function canMarkPaid(status?: string) {
    return (
        status === 'arranged' ||
        status === 'pending' ||
        status === 'reserved' ||
        status === 'buyer_paid'
    );
}

function canComplete(status?: string) {
    return status === 'paid' || status === 'arranged' || status === 'buyer_paid';
}

function canCancel(status?: string) {
    return (
        status === 'arranged' ||
        status === 'pending' ||
        status === 'reserved' ||
        status === 'buyer_paid'
    );
}

function statusTone(status?: string) {
    switch (status) {
        case 'paid':
        case 'completed':
            return 'bg-primary/10 text-primary';
        case 'arranged':
        case 'pending':
        case 'buyer_paid':
            return 'bg-secondary/30 text-secondary-foreground';
        case 'cancelled':
            return 'bg-muted text-muted-foreground';
        default:
            return 'bg-muted/60 text-muted-foreground';
    }
}

export default function SalesSettingsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionId, setActionId] = useState<string | null>(null);

    const load = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getSoldOrders();
            const rows = Array.isArray(res)
                ? res
                : ((res as { data?: Order[]; orders?: Order[] }).data ??
                  (res as { orders?: Order[] }).orders ??
                  []);
            setOrders(rows as Order[]);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to load sales');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!authLoading && !user) {
            router.replace(loginHref('/settings/sales'));
            return;
        }
        if (user) void load();
    }, [authLoading, user, router]);

    const runAction = async (
        orderId: string,
        path: 'mark-paid' | 'complete' | 'cancel',
    ) => {
        setActionId(`${orderId}:${path}`);
        try {
            await apiFetch(`/api/orders/${orderId}/${path}`, {
                method: 'POST',
                body: {},
            });
            await load();
        } catch (e) {
            alert(e instanceof Error ? e.message : 'Failed');
        } finally {
            setActionId(null);
        }
    };

    return (
        <div className="mx-auto max-w-lg">
            <BackLink href="/settings" label="Settings" />
            <PageHeader
                as="h1"
                title="My sales"
                description="Confirm payments and complete sold orders"
            />
            {loading || authLoading ? (
                <PageLoading label="Loading sales…" />
            ) : error ? (
                <PageError message={error} onRetry={() => void load()} />
            ) : orders.length === 0 ? (
                <EmptyState
                    type="generic"
                    title="No sales yet"
                    description="When someone buys from your listings, orders will show up here."
                    actionLabel="Browse listings"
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
                                        'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize',
                                        statusTone(o.status),
                                    )}
                                >
                                    {o.status || 'unknown'}
                                </span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {canMarkPaid(o.status) ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={actionId !== null}
                                        onClick={() =>
                                            void runAction(o.id, 'mark-paid')
                                        }
                                    >
                                        {actionId === `${o.id}:mark-paid`
                                            ? 'Updating…'
                                            : 'Mark paid'}
                                    </Button>
                                ) : null}
                                {canComplete(o.status) ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={actionId !== null}
                                        onClick={() =>
                                            void runAction(o.id, 'complete')
                                        }
                                    >
                                        {actionId === `${o.id}:complete`
                                            ? 'Updating…'
                                            : 'Complete'}
                                    </Button>
                                ) : null}
                                {canCancel(o.status) ? (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={actionId !== null}
                                        onClick={() =>
                                            void runAction(o.id, 'cancel')
                                        }
                                    >
                                        {actionId === `${o.id}:cancel`
                                            ? 'Cancelling…'
                                            : 'Cancel'}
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
