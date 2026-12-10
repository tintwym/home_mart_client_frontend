'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { loginHref } from '@/lib/auth-redirect';
import { BackLink, PageHeader, PageLoading } from '@/components/page-kit';
import { ValidatedField } from '@/components/validated-field';
import { Button } from '@/components/ui/button';
import { useFieldValidation } from '@/hooks/use-field-validation';
import { useTranslations } from '@/hooks/use-translations';
import { validateName, validatePhone } from '@/lib/form-validation';

export default function ProfileSettingsPage() {
    const { t } = useTranslations();
    const { user, loading, refresh } = useAuth();
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [hydrated, setHydrated] = useState(false);

    const isBusiness = user?.seller_type === 'business';

    const { values, errors, setValue, blurField, validateAll, setValues } =
        useFieldValidation(
            { name: '', phone: '', address: '', storeName: '' },
            {
                name: (value) => validateName(value),
                phone: (value) => validatePhone(value),
                address: () => undefined,
                storeName: () => undefined,
            },
        );

    useEffect(() => {
        if (!loading && !user) router.replace(loginHref('/settings/profile'));
        if (user && !hydrated) {
            setValues({
                name: user.name || '',
                phone: (user.phone as string) || '',
                address: (user.address as string) || '',
                storeName: (user.store_name as string) || '',
            });
            setHydrated(true);
        }
    }, [loading, user, router, hydrated, setValues]);

    if (loading) return <PageLoading label={t('profile.loading')} />;
    if (!user) return <PageLoading label={t('profile.redirecting')} />;

    return (
        <div className="mx-auto max-w-lg">
            <BackLink href="/settings" label={t('settings.title')} />
            <PageHeader title={t('profile.title')} />
            <form
                className="space-y-4"
                noValidate
                onSubmit={async (e) => {
                    e.preventDefault();
                    if (!validateAll()) return;
                    setSaving(true);
                    setError(null);
                    setMessage(null);
                    try {
                        await apiFetch('/api/profile', {
                            method: 'PATCH',
                            body: {
                                name: values.name.trim(),
                                phone: values.phone.trim(),
                                address: values.address.trim(),
                                ...(isBusiness
                                    ? {
                                          store_name: values.storeName.trim(),
                                      }
                                    : {}),
                            },
                        });
                        await refresh();
                        setMessage(t('profile.updated'));
                    } catch (err) {
                        setError(
                            err instanceof Error
                                ? err.message
                                : t('profile.update_failed'),
                        );
                    } finally {
                        setSaving(false);
                    }
                }}
            >
                <ValidatedField
                    id="name"
                    label={t('profile.name_label')}
                    autoComplete="name"
                    value={values.name}
                    onChange={(value) => setValue('name', value)}
                    onBlur={() => blurField('name')}
                    error={errors.name}
                    disabled={saving}
                />
                <ValidatedField
                    id="email"
                    label={t('profile.email')}
                    value={user.email}
                    onChange={() => undefined}
                    disabled
                />
                {isBusiness ? (
                    <ValidatedField
                        id="store_name"
                        label={t('profile.store_name')}
                        autoComplete="organization"
                        placeholder={t('profile.store_placeholder')}
                        value={values.storeName}
                        onChange={(value) => setValue('storeName', value)}
                        onBlur={() => blurField('storeName')}
                        error={errors.storeName}
                        disabled={saving}
                    />
                ) : null}
                <ValidatedField
                    id="phone"
                    label={t('profile.phone')}
                    type="tel"
                    autoComplete="tel"
                    placeholder={t('profile.phone_optional')}
                    value={values.phone}
                    onChange={(value) => setValue('phone', value)}
                    onBlur={() => blurField('phone')}
                    error={errors.phone}
                    disabled={saving}
                />
                <ValidatedField
                    id="address"
                    label={t('profile.address')}
                    autoComplete="street-address"
                    placeholder={t('profile.address_optional')}
                    value={values.address}
                    onChange={(value) => setValue('address', value)}
                    onBlur={() => blurField('address')}
                    error={errors.address}
                    disabled={saving}
                />
                {error ? (
                    <p className="text-sm text-destructive" role="alert">
                        {error}
                    </p>
                ) : null}
                {message ? (
                    <p className="text-sm text-primary">{message}</p>
                ) : null}
                <Button type="submit" disabled={saving}>
                    {saving ? t('common.saving') : t('common.save')}
                </Button>
            </form>
        </div>
    );
}
