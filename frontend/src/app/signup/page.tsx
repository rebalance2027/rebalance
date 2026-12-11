import SignupForm from './_components/SignupForm';
import { AuthPageShell } from '@/components/auth/AuthPageShell';

export const metadata = {
    title: 'Create Account | Rebalance',
    description: 'Start your journey to emotional wellbeing today.',
};

export default function SignupPage({
    searchParams,
}: {
    searchParams?: { email?: string | string[]; name?: string | string[] };
}) {
    const initialEmail = typeof searchParams?.email === 'string' ? searchParams.email : '';
    const initialName = typeof searchParams?.name === 'string' ? searchParams.name : '';

    return (
        <AuthPageShell mode="signup">
            <SignupForm initialEmail={initialEmail} initialName={initialName} />
        </AuthPageShell>
    );
}
