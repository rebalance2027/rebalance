"use client";

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import api from '@/lib/api';
import { getApiErrorMessage } from '@/lib/form-validation';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toaster';

export default function ResetPasswordForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get('token');
    const { toast } = useToast();
    
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
    const [submitError, setSubmitError] = useState('');

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const nextErrors: { password?: string; confirmPassword?: string } = {};
        if (!password) {
            nextErrors.password = 'Password is required.';
        } else if (password.length < 8) {
            nextErrors.password = 'Password must be at least 8 characters.';
        }

        if (password !== confirmPassword) {
            nextErrors.confirmPassword = 'Passwords do not match.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        if (!token) {
            toast({
                variant: 'error',
                title: 'Invalid reset link',
                description: 'The reset link is missing its token. Please request a new one.',
            });
            return;
        }

        setSubmitting(true);
        setErrors({});
        setSubmitError('');
        try {
            await api.post('/auth/reset-password', { token, password });
            toast({
                variant: 'success',
                title: 'Password updated!',
                description: 'You can now log in with your new password.',
            });
            router.push('/login');
        } catch (err: unknown) {
            const message = getApiErrorMessage(err, 'Failed to reset password.');
            setSubmitError(message);
            toast({
                variant: 'error',
                title: 'Update failed',
                items: [message],
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleReset} noValidate className="space-y-6">
            {submitError && (
                <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
                    {submitError}
                </div>
            )}
            <div className="space-y-2">
                <label htmlFor="reset-password" className="text-sm font-medium text-foreground">New Password</label>
                <div className="relative">
                    <Input
                        id="reset-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className={cn(
                            'rounded-xl bg-accent/5 border-border focus-visible:ring-primary h-12 pr-10',
                            errors.password && 'border-destructive/30 focus-visible:ring-destructive/40'
                        )}
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value);
                            if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                        }}
                        aria-invalid={Boolean(errors.password)}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                </div>
                <FieldError message={errors.password} />
            </div>

            <div className="space-y-2">
                <label htmlFor="confirm-password" className="text-sm font-medium text-foreground">Confirm New Password</label>
                <Input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className={cn(
                        'rounded-xl bg-accent/5 border-border focus-visible:ring-primary h-12',
                        errors.confirmPassword && 'border-destructive/30 focus-visible:ring-destructive/40'
                    )}
                    value={confirmPassword}
                    onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }}
                    aria-invalid={Boolean(errors.confirmPassword)}
                />
                <FieldError message={errors.confirmPassword} />
            </div>

            <Button
                type="submit"
                disabled={submitting}
                loading={submitting}
                loadingText="Updating password..."
                className="w-full h-12 rounded-xl text-md font-medium bg-primary text-text-inverse hover:bg-primary/90 shadow-md"
            >
                Update Password
            </Button>
        </form>
    );
}
