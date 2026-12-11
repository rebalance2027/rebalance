import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'Privacy Policy | REBALANCETHERAPY LLP (Rebalance Therapy)',
    description: 'Privacy Policy for Rebalance Therapy, operated by REBALANCETHERAPY LLP.',
};

const LAST_UPDATED = 'December 8, 2026';

export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-accent/5 px-4 pb-16 pt-20 font-sans sm:px-6 sm:pt-28">
            <main className="container mx-auto max-w-4xl space-y-8 leading-relaxed text-muted-foreground">
                <div>
                    <h1 className="mb-2 text-3xl font-heading font-bold text-foreground sm:text-4xl">Privacy Policy</h1>
                    <p className="text-sm sm:text-base">Last updated: {LAST_UPDATED}</p>
                    <p className="mt-3 text-sm sm:text-base">
                        This Privacy Policy describes how <strong className="text-foreground">REBALANCETHERAPY LLP</strong> (&ldquo;Rebalance Therapy&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) collects, uses, and protects your personal information when you use our platform at{' '}
                        <span className="text-foreground font-medium">www.rebalancetherapy.co.in</span>.
                    </p>
                </div>

                <section className="space-y-4">
                    <h2 className="text-xl font-bold text-foreground sm:text-2xl">1. Data Collection</h2>
                    <p className="text-sm sm:text-base">REBALANCETHERAPY LLP collects information that you directly provide to us, including your name, email address, payment details, and voluntary health-related notes during booking. This is strictly confidential.</p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-bold text-foreground sm:text-2xl">2. How We Use Data</h2>
                    <p className="text-sm sm:text-base">Your data is exclusively used to facilitate online therapy sessions, process payments securely through authorized payment partners, send session notifications, and improve platform functionality. We do not sell your personal data to third parties.</p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-bold text-foreground sm:text-2xl">3. Security & Confidentiality</h2>
                    <p className="text-sm sm:text-base">We use industry-standard encryption to protect your data. All mental health notes are strictly accessible only by your selected therapist.</p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-bold text-foreground sm:text-2xl">4. Contact & Grievance Officer</h2>
                    <p className="text-sm sm:text-base">
                        If you have questions about this Privacy Policy or wish to exercise your data rights, contact <strong className="text-foreground">REBALANCETHERAPY LLP</strong> at{' '}
                        <a href="mailto:support@rebalancetherapy.co.in" className="text-primary font-semibold hover:underline">support@rebalancetherapy.co.in</a>{' '}
                        or <a href="tel:+919483900043" className="text-primary font-semibold hover:underline">+91 94839 00043</a>.
                    </p>
                </section>

                <div className="pt-8 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <Link href="/" className="text-primary font-semibold hover:underline">
                        ← Back to Home
                    </Link>
                    <span>© {new Date().getFullYear()} REBALANCETHERAPY LLP. All rights reserved.</span>
                </div>
            </main>
        </div>
    );
}
