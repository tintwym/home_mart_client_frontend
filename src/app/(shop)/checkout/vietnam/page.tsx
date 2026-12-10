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

/** Matches backend VN C2C list; meetup + vnqr emphasized first. */
const VN_METHODS = [
    { value: 'meetup', label: 'Meetup' },
    { value: 'vnqr', label: 'VNQR' },
    { value: 'momo', label: 'MoMo' },
    { value: 'zalopay', label: 'ZaloPay' },
    { value: 'bank', label: 'Bank transfer' },
] as const;

export default function VietnamCheckoutPage() {
    return (
        <Suspense fallback={<PageLoading />}>
            <VietnamCheckoutInner />
        </Suspense>
    );
}

function VietnamCheckoutInner() {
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
                <BackLink href="/cart" label="Cart" />
                <PageHeader title="Vietnam payment" />
                <p className="text-sm text-destructive">
                    Missing order. Start checkout from your cart.
                </p>
                <Button className="mt-4" asChild>
                    <a href="/cart">Back to cart</a>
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
                err instanceof Error ? err.message : 'Could not mark as paid',
            );
        } finally {
            setBuyerPaidBusy(false);
        }
    };

    if (done) {
        return (
            <div className="mx-auto max-w-md">
                <BackLink href="/cart" label="Cart" />
                <PageHeader
                    title="Vietnam payment"
                    description="Your arrangement was submitted."
                />
                <p className="text-sm text-foreground/85">
                    Seller must confirm payment before the order is marked paid.
                    Track status in{' '}
                    <Link
                        href="/settings/orders"
                        className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                        Purchases
                    </Link>
                    .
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
                            {buyerPaidBusy ? 'Updating…' : "I've paid"}
                        </Button>
                    ) : (
                        <p className="text-sm text-primary">
                            Marked as paid. Waiting for seller confirmation.
                        </p>
                    )}
                    <Button variant="outline" asChild>
                        <Link href="/settings/orders">View purchases</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-md">
            <BackLink href="/cart" label="Cart" />
            <PageHeader
                title="Vietnam payment"
                description="Meetup or local payment — seller confirms when paid."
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
                                : 'Payment failed',
                        );
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                <div className="space-y-2">
                    <Label htmlFor="method">Method</Label>
                    <select
                        id="method"
                        className="border-input bg-background flex h-10 w-full rounded-md border px-3 text-sm"
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                    >
                        {VN_METHODS.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                        Prefer meetup or VNQR for peer-to-peer deals.
                    </p>
                </div>

                {!isMeetup ? (
                    <div className="space-y-2">
                        <Label htmlFor="identifier">Transaction reference</Label>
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
                                        : 'Failed',
                                );
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        {busy ? 'Arranging…' : 'Arrange meetup'}
                    </Button>
                ) : (
                    <Button type="submit" disabled={busy} className="w-full">
                        {busy ? 'Submitting…' : 'Submit payment'}
                    </Button>
                )}
            </form>
        </div>
    );
}
