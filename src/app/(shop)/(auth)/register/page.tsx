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
import {
    validateEmail,
    validateName,
    validatePassword,
    validatePasswordConfirmation,
} from '@/lib/form-validation';
import { cn } from '@/lib/utils';

export default function RegisterPage() {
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
            title="Create your account"
            description="Join Home Mart to list items and checkout securely"
            footer={
                <>
                    Already have an account?{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                        Sign in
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
                                : 'Registration failed',
                        );
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                <ValidatedField
                    id="name"
                    label="Full name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={values.name}
                    onChange={(value) => setValue('name', value)}
                    onBlur={() => blurField('name')}
                    error={errors.name}
                    disabled={formDisabled}
                />
                <ValidatedField
                    id="email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={(value) => setValue('email', value)}
                    onBlur={() => blurField('email')}
                    error={errors.email}
                    disabled={formDisabled}
                />
                <div className="space-y-2">
                    <Label>Seller type</Label>
                    <div className="grid grid-cols-2 gap-2">
                        {(
                            [
                                {
                                    value: 'individual' as const,
                                    label: 'Individual',
                                    hint: 'Personal selling',
                                },
                                {
                                    value: 'business' as const,
                                    label: 'Business',
                                    hint: 'Store / company',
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
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={values.password}
                    onChange={(value) => setValue('password', value)}
                    onBlur={() => blurField('password')}
                    error={errors.password}
                    disabled={formDisabled}
                />
                <ValidatedField
                    id="confirm"
                    label="Confirm password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat your password"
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
                    {busy ? 'Creating account…' : 'Create account'}
                </Button>

                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                    By continuing, you agree to our marketplace terms and
                    privacy policy.
                </p>
            </form>

            {socialAvailable ? (
                <>
                    <AuthDivider label="or" />
                    <SocialAuthButtons
                        variant="icons"
                        disabled={formDisabled}
                        onError={setError}
                    />
                </>
            ) : null}
        </AuthPanel>
    );
}
