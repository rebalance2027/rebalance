"use client";

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from '@/components/ui/dialog';
import { BookingFlowSkeleton } from '@/components/loading/skeletons';

const BookingFlow = dynamic(() => import('./BookingFlow'), {
    loading: () => <BookingFlowSkeleton />,
});

interface BookingModalProps {
    therapistId: string;
    therapistName: string;
    specialty: string;
    price: number;
    sessionTypes: string[];
    availability: { day: string; slots: string[] }[];
    weeklyAvailability?: { dayOfWeek: number; slots: string[] }[];
    trigger?: React.ReactNode;
}

export default function BookingModal({
    therapistId,
    therapistName,
    specialty,
    price,
    sessionTypes,
    availability,
    weeklyAvailability,
    trigger
}: BookingModalProps) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || <Button>Book Session</Button>}
            </DialogTrigger>
            <DialogContent
                hideClose
                data-lenis-prevent
                className="inset-0 left-0 top-0 translate-x-0 translate-y-0 flex flex-col h-[100dvh] max-h-[100dvh] w-full max-w-none p-0 m-0 overflow-hidden overscroll-contain !rounded-none !border-none bg-background/95 backdrop-blur-3xl shadow-2xl md:inset-auto md:left-[50%] md:top-[50%] md:translate-x-[-50%] md:translate-y-[-50%] md:h-[min(90dvh,760px)] md:max-h-[92dvh] md:w-[95vw] md:max-w-[1200px] md:!rounded-[2.5rem] md:border md:border-primary/20"
            >
                <DialogTitle className="sr-only">Book a session with {therapistName}</DialogTitle>
                <div className="relative flex-1 flex flex-col overflow-hidden w-full min-h-0">
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Close modal"
                        className="absolute right-3 top-3 z-[100] flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 bg-background text-primary shadow-sm transition-all hover:scale-110 hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary/30 md:right-6 md:top-6 md:h-11 md:w-11"
                    >
                        <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <BookingFlow
                        therapistId={therapistId}
                        therapistName={therapistName}
                        specialty={specialty}
                        price={price}
                        sessionTypes={sessionTypes}
                        availability={availability}
                        weeklyAvailability={weeklyAvailability}
                        onComplete={() => setOpen(false)}
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
}
