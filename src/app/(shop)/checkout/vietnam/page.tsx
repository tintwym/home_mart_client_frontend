'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { arrangeMeetup, submitLocalPayment } from '@/lib/checkout';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useBootstrap } from '@/lib/bootstrap';
import { BackLink, PageHeader, PageLoading } from '@/components/page-kit';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslations } from '@/hooks/use-translations';

/** Matches backend ShopConfig.VIETNAM_PAYMENT_METHODS + meetup. */
const VN_METHOD_VALUES = [
    'meetup',
    'vnqr',
    'momo',
    'zalopay',
    'shopeepay',
    'atm_card',
    'bank',
    'vietqr',
] as const;

export default function VietnamCheckoutPage() {
    return (
        <Suspense fallback={<PageLoading />}>
            <VietnamCheckoutInner />
        </Suspense>
    );
}

function VietnamCheckoutInner() {
    const { t } = useTranslations();
    const { user, loading: authLoading } = useAuth();
    const { refresh } = useBootstrap();
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get('orderId') ?? '';
    const [method, setMethod] = useState('meetup');
    const [identifier, setIdentifier] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);
    const [buyerPaidBusy, setBuyerPaidBusy] = useState(false);
    const [buyerPaidDone, setBuyerPaidDone] = useState(false);

    const methodLabel = (value: string) => t(`checkout.vn_method_${value}`);

    useEffect(() => {
        if (!authLoading && !user) {
            router.replace('/login');
        }
    }, [authLoading, user, router]);

    if (authLoading || !user) {
        return authLoading ? <PageLoading /> : null;
    }

    if (!orderId) {
        return (
            <div className="mx-auto max-w-md">
                <BackLink href="/cart" label={t('cart.title')} />
                <PageHeader title={t('checkout.vn_title')} />
                <p className="text-sm text-destructive">
                    {t('checkout.missing_order')}
                </p>
                <Button className="mt-4" asChild>
                    <a href="/cart">{t('checkout.back_to_cart')}</a>
                </Button>
            </div>
        );
    }

    const isMeetup = method === 'meetup';

    const markBuyerPaid = async () => {
        setBuyerPaidBusy(true);
        setError(null);
        try {
            await apiFetch(`/api/orders/${orderId}/buyer-paid`, {
                method: 'POST',
                body: {},
            });
            setBuyerPaidDone(true);
            await refresh();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : t('checkout.mark_paid_failed'),
            );
        } finally {
            setBuyerPaidBusy(false);
        }
    };

    if (done) {
        return (
            <div className="mx-auto max-w-md">
                <BackLink href="/cart" label={t('cart.title')} />
                <PageHeader
                    title={t('checkout.vn_title')}
                    description={t('checkout.vn_submitted')}
                />
                <p className="text-sm text-foreground/85">
                    {t('checkout.vn_seller_confirm')}
                </p>
                {error ? (
                    <p className="mt-3 text-sm text-destructive">{error}</p>
                ) : null}
                <div className="mt-4 flex flex-col gap-2">
                    {!buyerPaidDone ? (
                        <Button
                            type="button"
                            disabled={buyerPaidBusy}
                            onClick={() => void markBuyerPaid()}
                        >
                            {buyerPaidBusy
                                ? t('common.updating')
                                : t('orders.ive_paid')}
                        </Button>
                    ) : (
                        <p className="text-sm text-primary">
                            {t('checkout.vn_waiting_seller')}
                        </p>
                    )}
                    <Button variant="outline" asChild>
                        <Link href="/settings/orders">
                            {t('checkout.view_purchases')}
                        </Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-md">
            <BackLink href="/cart" label={t('cart.title')} />
            <PageHeader
                title={t('checkout.vn_title')}
                description={t('checkout.vn_description')}
            />
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    if (isMeetup) return;
                    setBusy(true);
                    setError(null);
                    try {
                        await submitLocalPayment(
                            'VN',
                            orderId,
                            method,
                            identifier,
                        );
                        await refresh();
                        setDone(true);
                    } catch (err) {
                        setError(
                            err instanceof Error
                                ? err.message
                                : t('checkout.payment_failed'),
                        );
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                <div className="space-y-2">
                    <Label htmlFor="method">{t('checkout.method')}</Label>
                    <select
                        id="method"
                        className="border-input bg-background flex h-10 w-full rounded-md border px-3 text-sm"
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                    >
                        {VN_METHOD_VALUES.map((value) => (
                            <option key={value} value={value}>
                                {methodLabel(value)}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                        {t('checkout.vn_prefer_hint')}
                    </p>
                </div>

                {!isMeetup ? (
                    <div className="space-y-2">
                        <Label htmlFor="identifier">
                            {t('checkout.transaction_reference')}
                        </Label>
                        <Input
                            id="identifier"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            required
                        />
                    </div>
                ) : null}

                {error ? (
                    <p className="text-sm text-destructive">{error}</p>
                ) : null}

                {isMeetup ? (
                    <Button
                        type="button"
                        disabled={busy}
                        className="w-full"
                        onClick={async () => {
                            setBusy(true);
                            setError(null);
                            try {
                                await arrangeMeetup('VN', orderId);
                                await refresh();
                                setDone(true);
                            } catch (err) {
                                setError(
                                    err instanceof Error
                                        ? err.message
                                        : t('checkout.failed'),
                                );
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        {busy
                            ? t('checkout.arranging')
                            : t('checkout.arrange_meetup')}
                    </Button>
                ) : (
                    <Button type="submit" disabled={busy} className="w-full">
                        {busy
                            ? t('common.submitting')
                            : t('common.submit')}
                    </Button>
                )}
            </form>
        </div>
    );
}
