"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { SettingsFormSkeleton } from '@/components/loading/skeletons';
import { User, Lock } from 'lucide-react';
import api from '@/lib/api';
import {
    getApiErrorMessage,
    validateEmailField,
    validateNameField,
    validatePasswordField,
} from '@/lib/form-validation';
import { cn } from '@/lib/utils';

export default function SettingsForm() {
    const router = useRouter();
    const [profileData, setProfileData] = useState({ name: '', email: '' });
    const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '' });
    const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({});
    const [passwordErrors, setPasswordErrors] = useState<{ currentPassword?: string; newPassword?: string }>({});
    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [message, setMessage] = useState('');
    const nameInputRef = useRef<HTMLInputElement>(null);
    const emailInputRef = useRef<HTMLInputElement>(null);
    const currentPwdRef = useRef<HTMLInputElement>(null);
    const newPwdRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const res = await api.get('/auth/me');
                setProfileData({ name: res.data.name || '', email: res.data.email || '' });
            } catch {
                router.push('/login');
                return;
            } finally {
                setLoading(false);
            }
        };
        loadProfile();
    }, [router]);

    const saveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        const nextErrors: { name?: string; email?: string } = {
            name: validateNameField(profileData.name),
            email: validateEmailField(profileData.email, 'Email address'),
        };
        if (nextErrors.name || nextErrors.email) {
            setProfileErrors(nextErrors);
            if (nextErrors.name) nameInputRef.current?.focus();
            else if (nextErrors.email) emailInputRef.current?.focus();
            return;
        }

        setProfileErrors({});
        setSavingProfile(true);
        setMessage('');
        try {
            const res = await api.put('/auth/me', {
                name: profileData.name.trim(),
                email: profileData.email.trim(),
            });
            setProfileData({ name: res.data.name, email: res.data.email });
            setMessage('Profile updated successfully.');
        } catch (err: unknown) {
            setMessage(getApiErrorMessage(err, 'Failed to update profile.'));
        } finally {
            setSavingProfile(false);
        }
    };

    const savePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        const nextErrors: { currentPassword?: string; newPassword?: string } = {};
        if (!passwordData.currentPassword) {
            nextErrors.currentPassword = 'Current password is required.';
        }
        nextErrors.newPassword = validatePasswordField(passwordData.newPassword, { label: 'New password' });
        if (!nextErrors.newPassword && passwordData.newPassword === passwordData.currentPassword) {
            nextErrors.newPassword = 'New password must be different from your current password.';
        }

        if (nextErrors.currentPassword || nextErrors.newPassword) {
            setPasswordErrors(nextErrors);
            if (nextErrors.currentPassword) currentPwdRef.current?.focus();
            else if (nextErrors.newPassword) newPwdRef.current?.focus();
            return;
        }

        setPasswordErrors({});
        setSavingPassword(true);
        setMessage('');
        try {
            await api.put('/auth/password', passwordData);
            setPasswordData({ currentPassword: '', newPassword: '' });
            setMessage('Password updated successfully.');
        } catch (err: unknown) {
            setMessage(getApiErrorMessage(err, 'Failed to update password.'));
        } finally {
            setSavingPassword(false);
        }
    };

    if (loading) {
        return <SettingsFormSkeleton />;
    }

    return (
        <div className="flex-1 w-full space-y-8">
            {message && (
                <div
                    role="status"
                    aria-live="polite"
                    className={`px-4 py-3 rounded-xl text-sm font-medium border ${
                        message.toLowerCase().includes('success') || message.toLowerCase().includes('updated')
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-destructive/5 border-destructive/20 text-destructive'
                    }`}
                >
                    {message}
                </div>
            )}

            <Card className="border-none shadow-sm rounded-2xl bg-background p-2">
                <div className="p-6 border-b border-border/50 mb-4">
                    <h2 id="profile-settings-heading" className="text-xl font-semibold flex items-center gap-2"><User className="w-5 h-5" /> Profile</h2>
                </div>
                <CardContent>
                    <form onSubmit={saveProfile} noValidate aria-labelledby="profile-settings-heading" className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="settings-name" className="text-sm font-medium">Full Name</label>
                            <Input
                                ref={nameInputRef}
                                id="settings-name"
                                name="name"
                                autoComplete="name"
                                required
                                value={profileData.name}
                                onChange={(e) => {
                                    setProfileData((prev) => ({ ...prev, name: e.target.value }));
                                    if (profileErrors.name) setProfileErrors((p) => ({ ...p, name: undefined }));
                                }}
                                aria-invalid={Boolean(profileErrors.name)}
                                className={cn('bg-accent/5', profileErrors.name && 'border-destructive focus-visible:ring-destructive/20')}
                            />
                            <FieldError message={profileErrors.name} />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="settings-email" className="text-sm font-medium">Email Address</label>
                            <Input
                                ref={emailInputRef}
                                id="settings-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={profileData.email}
                                onChange={(e) => {
                                    setProfileData((prev) => ({ ...prev, email: e.target.value }));
                                    if (profileErrors.email) setProfileErrors((p) => ({ ...p, email: undefined }));
                                }}
                                aria-invalid={Boolean(profileErrors.email)}
                                className={cn('bg-accent/5', profileErrors.email && 'border-destructive focus-visible:ring-destructive/20')}
                            />
                            <FieldError message={profileErrors.email} />
                        </div>
                        <div className="pt-4">
                            <Button type="submit" loading={savingProfile} loadingText="Saving changes..." disabled={savingProfile} className="bg-primary text-text-inverse hover:bg-primary/90 rounded-xl">
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card className="border-none shadow-sm rounded-2xl bg-background p-2">
                <div className="p-6 border-b border-border/50 mb-4">
                    <h2 id="password-settings-heading" className="text-xl font-semibold flex items-center gap-2"><Lock className="w-5 h-5" /> Change Password</h2>
                </div>
                <CardContent className="max-w-sm">
                    <form onSubmit={savePassword} noValidate aria-labelledby="password-settings-heading" className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="settings-current-password" className="text-sm font-medium">Current Password</label>
                            <Input
                                ref={currentPwdRef}
                                id="settings-current-password"
                                name="currentPassword"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={passwordData.currentPassword}
                                onChange={(e) => {
                                    setPasswordData((prev) => ({ ...prev, currentPassword: e.target.value }));
                                    if (passwordErrors.currentPassword) setPasswordErrors((p) => ({ ...p, currentPassword: undefined }));
                                }}
                                placeholder="••••••••"
                                aria-invalid={Boolean(passwordErrors.currentPassword)}
                                className={cn('bg-accent/5', passwordErrors.currentPassword && 'border-destructive focus-visible:ring-destructive/20')}
                            />
                            <FieldError message={passwordErrors.currentPassword} />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="settings-new-password" className="text-sm font-medium">New Password</label>
                            <Input
                                ref={newPwdRef}
                                id="settings-new-password"
                                name="newPassword"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                value={passwordData.newPassword}
                                onChange={(e) => {
                                    setPasswordData((prev) => ({ ...prev, newPassword: e.target.value }));
                                    if (passwordErrors.newPassword) setPasswordErrors((p) => ({ ...p, newPassword: undefined }));
                                }}
                                placeholder="At least 8 characters"
                                aria-invalid={Boolean(passwordErrors.newPassword)}
                                className={cn('bg-accent/5', passwordErrors.newPassword && 'border-destructive focus-visible:ring-destructive/20')}
                            />
                            <FieldError message={passwordErrors.newPassword} />
                        </div>
                        <div className="pt-4">
                            <Button type="submit" loading={savingPassword} loadingText="Updating password..." disabled={savingPassword} variant="outline" className="border-primary text-primary hover:bg-primary/10 rounded-xl">
                                Update Password
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
