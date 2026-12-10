'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { AuthDivider, AuthPanel } from '@/components/auth/auth-panel';
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import { ValidatedField } from '@/components/validated-field';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useFieldValidation } from '@/hooks/use-field-validation';
import { useTranslations } from '@/hooks/use-translations';
import {
    validateEmail,
    validateName,
    validatePassword,
    validatePasswordConfirmation,
} from '@/lib/form-validation';
import { cn } from '@/lib/utils';

export default function RegisterPage() {
    const { t } = useTranslations();
    const { register } = useAuth();
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [sellerType, setSellerType] = useState<'individual' | 'business'>(
        'individual',
    );

    const {
        values,
        errors,
        setValue,
        blurField,
        validateAll,
        clearErrors,
    } = useFieldValidation(
        {
            name: '',
            email: '',
            password: '',
            passwordConfirmation: '',
        },
        {
            name: (value) => validateName(value),
            email: (value) => validateEmail(value),
            password: (value) => validatePassword(value),
            passwordConfirmation: (value, all) =>
                validatePasswordConfirmation(all.password, value),
        },
    );

    const formDisabled = busy;
    const socialAvailable = isFirebaseConfigured();

    return (
        <AuthPanel
            title={t('register.title')}
            description={t('register.description')}
            footer={
                <>
                    {t('register.have_account')}{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                        {t('register.sign_in')}
                    </Link>
                </>
            }
        >
            <form
                className="space-y-4"
                noValidate
                onSubmit={async (e) => {
                    e.preventDefault();
                    if (!validateAll()) {
                        return;
                    }
                    setBusy(true);
                    setError(null);
                    clearErrors();
                    try {
                        await register({
                            name: values.name.trim(),
                            email: values.email.trim(),
                            password: values.password,
                            password_confirmation: values.passwordConfirmation,
                            seller_type: sellerType,
                        });
                        router.push('/');
                    } catch (err) {
                        setError(
                            err instanceof Error
                                ? err.message
                                : t('register.failed'),
                        );
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                <ValidatedField
                    id="name"
                    label={t('register.full_name')}
                    autoComplete="name"
                    placeholder={t('register.name_placeholder')}
                    value={values.name}
                    onChange={(value) => setValue('name', value)}
                    onBlur={() => blurField('name')}
                    error={errors.name}
                    disabled={formDisabled}
                />
                <ValidatedField
                    id="email"
                    label={t('register.email')}
                    type="email"
                    autoComplete="email"
                    placeholder={t('register.email_placeholder')}
                    value={values.email}
                    onChange={(value) => setValue('email', value)}
                    onBlur={() => blurField('email')}
                    error={errors.email}
                    disabled={formDisabled}
                />
                <div className="space-y-2">
                    <Label>{t('register.seller_type')}</Label>
                    <div className="grid grid-cols-2 gap-2">
                        {(
                            [
                                {
                                    value: 'individual' as const,
                                    label: t('register.individual'),
                                    hint: t('register.individual_hint'),
                                },
                                {
                                    value: 'business' as const,
                                    label: t('register.business'),
                                    hint: t('register.business_hint'),
                                },
                            ] as const
                        ).map((option) => {
                            const selected = sellerType === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    disabled={formDisabled}
                                    onClick={() => setSellerType(option.value)}
                                    className={cn(
                                        'rounded-xl border px-3 py-3 text-left transition-colors',
                                        selected
                                            ? 'border-primary bg-primary/5 shadow-xs'
                                            : 'border-border/80 bg-card hover:bg-muted/40',
                                        formDisabled &&
                                            'cursor-not-allowed opacity-60',
                                    )}
                                >
                                    <span className="block text-sm font-semibold">
                                        {option.label}
                                    </span>
                                    <span className="mt-0.5 block text-xs text-muted-foreground">
                                        {option.hint}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
                <ValidatedField
                    id="password"
                    label={t('register.password')}
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('register.password_placeholder')}
                    value={values.password}
                    onChange={(value) => setValue('password', value)}
                    onBlur={() => blurField('password')}
                    error={errors.password}
                    disabled={formDisabled}
                />
                <ValidatedField
                    id="confirm"
                    label={t('register.confirm_password')}
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('register.confirm_placeholder')}
                    value={values.passwordConfirmation}
                    onChange={(value) =>
                        setValue('passwordConfirmation', value)
                    }
                    onBlur={() => blurField('passwordConfirmation')}
                    error={errors.passwordConfirmation}
                    disabled={formDisabled}
                />

                {error ? (
                    <p
                        className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                        role="alert"
                    >
                        {error}
                    </p>
                ) : null}

                <Button type="submit" className="h-11 w-full" disabled={formDisabled}>
                    {busy ? t('register.creating') : t('register.submit')}
                </Button>

                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                    {t('register.terms')}
                </p>
            </form>

            {socialAvailable ? (
                <>
                    <AuthDivider label={t('register.or')} />
                    <SocialAuthButtons
                        disabled={formDisabled}
                        onError={(message) => setError(message)}
                    />
                </>
            ) : null}
        </AuthPanel>
    );
}
