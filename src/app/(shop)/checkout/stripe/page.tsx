'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CreditCard, Lock } from 'lucide-react';
import { startStripeCheckout } from '@/lib/checkout';
import { getCart } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/auth-redirect';
import { BackLink, PageHeader, PageLoading } from '@/components/page-kit';
import { ShopTrustStrip } from '@/components/shop-trust-strip';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/hooks/use-translations';

function StripeCheckoutInner() {
    const { t } = useTranslations();
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get('orderId') ?? '';
    const [itemCount, setItemCount] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) {
            router.replace(
                loginHref(
                    orderId
                        ? `/checkout/stripe?orderId=${encodeURIComponent(orderId)}`
                        : '/checkout/stripe',
                ),
            );
            return;
        }
        if (!user) return;
        void (async () => {
            try {
                const cart = await getCart();
                setItemCount(cart.items?.length ?? 0);
            } finally {
                setLoading(false);
            }
        })();
    }, [authLoading, user, router, orderId]);

    const start = async () => {
        if (!orderId) {
            setError(t('checkout.missing_order'));
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const url = await startStripeCheckout(orderId);
            window.location.href = url;
        } catch (e) {
            setError(
                e instanceof Error ? e.message : t('checkout.failed'),
            );
        } finally {
            setBusy(false);
        }
    };

    if (authLoading || loading) return <PageLoading />;

    const cartItemsHint =
        orderId && itemCount > 0
            ? itemCount === 1
                ? t('checkout.stripe_items_in_cart', { count: itemCount })
                : t('checkout.stripe_items_in_cart_plural', {
                      count: itemCount,
                  })
            : null;

    return (
        <div className="mx-auto max-w-md">
            <BackLink href="/cart" label={t('cart.title')} />
            <PageHeader
                title={t('checkout.stripe_title')}
                description={t('checkout.stripe_description')}
            />

            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                        <CreditCard className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold">
                            {t('checkout.stripe_order_ready')}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {orderId
                                ? `${t('orders.order_id')}${orderId.slice(0, 8)}…`
                                : t('checkout.stripe_no_order')}
                            {cartItemsHint ? ` ${cartItemsHint}` : null}
                        </p>
                    </div>
                </div>

                {error ? (
                    <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                    </p>
                ) : null}

                <Button
                    className="mt-5 w-full gap-2 shadow-sm"
                    size="lg"
                    disabled={busy || !orderId}
                    onClick={() => void start()}
                >
                    <Lock className="size-4" aria-hidden />
                    {busy
                        ? t('checkout.stripe_redirecting')
                        : t('checkout.stripe_continue')}
                </Button>

                <ShopTrustStrip
                    className="mt-4"
                    message={t('checkout.stripe_trust')}
                />

                {!orderId ? (
                    <p className="mt-3 text-sm text-muted-foreground">
                        <Link
                            href="/cart"
                            className="font-medium text-primary underline-offset-2 hover:underline"
                        >
                            {t('checkout.back_to_cart')}
                        </Link>{' '}
                        {t('checkout.stripe_create_first')}
                    </p>
                ) : null}
            </div>
        </div>
    );
}

export default function StripeCheckoutPage() {
    return (
        <Suspense fallback={<PageLoading />}>
            <StripeCheckoutInner />
        </Suspense>
    );
}
