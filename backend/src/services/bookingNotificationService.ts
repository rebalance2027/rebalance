import { Booking, Therapist, TherapistAccount } from '../models';
import { queueEmail } from './emailOutboxService';
import { bookingConfirmedEmail } from '../emails/templates/bookingConfirmed';
import { meetingLinkAddedEmail } from '../emails/templates/meetingLinkAdded';
import { therapistBookingConfirmedEmail } from '../emails/templates/therapistBookingConfirmed';
import { therapistMeetingLinkAddedEmail } from '../emails/templates/therapistMeetingLinkAdded';
import { bookingRescheduledEmail } from '../emails/templates/bookingRescheduled';
import { therapistBookingRescheduledEmail } from '../emails/templates/therapistBookingRescheduled';
import { bookingCancelledEmail } from '../emails/templates/bookingCancelled';
import { therapistBookingCancelledEmail } from '../emails/templates/therapistBookingCancelled';
import { paymentFailedEmail } from '../emails/templates/paymentFailed';
import { emailLayout, esc } from '../emails/templates/layout';
import { formatSlotTime } from '../utils/schedule';
import { maskEmail } from '../utils/mask';
import config from '../config/env';

export const resolveTherapistInfo = async (therapistRef: any): Promise<{ name: string; email?: string; id?: string }> => {
    let name = therapistRef?.name;
    let email = therapistRef?.email;
    const id = String(therapistRef?._id || therapistRef || '');

    if ((!name || !email) && id) {
        try {
            const therapistDoc = await Therapist.findById(id).select('name email');
            if (therapistDoc) {
                if (!name && therapistDoc.name) name = therapistDoc.name;
                if (!email && therapistDoc.email) email = therapistDoc.email;
            }
            if (!email) {
                const account = await TherapistAccount.findOne({ therapistId: id });
                if (account?.email) email = account.email;
            }
        } catch (err) {
            console.error('[Notification] Error resolving therapist doc/account:', err);
        }
    }

    if (!email && config.adminEmail) {
        console.warn(`[Notification] Therapist "${name || id}" has no registered email; using fallback admin email (${config.adminEmail})`);
        email = config.adminEmail;
    }

    return {
        name: name || 'your therapist',
        email,
        id,
    };
};

export const resolveTherapistEmail = async (therapistRef: any): Promise<string | undefined> => {
    const info = await resolveTherapistInfo(therapistRef);
    return info.email;
};

const queueAdminBookingNotice = async (options: {
    therapistEmail?: string | undefined;
    clientEmail?: string | undefined;
    subject: string;
    title: string;
    heading: string;
    summary: string;
    details: Array<{ label: string; value?: string | undefined; strike?: boolean }>;
    actionUrl?: string | undefined;
    actionLabel?: string | undefined;
    bookingId: unknown;
}) => {
    const adminEmail = config.adminEmail?.trim();
    if (!adminEmail) return;

    // Avoid duplicate email if resolveTherapistInfo already fell back to adminEmail
    if (options.therapistEmail && options.therapistEmail.toLowerCase() === adminEmail.toLowerCase()) {
        return;
    }
    if (options.clientEmail && options.clientEmail.toLowerCase() === adminEmail.toLowerCase()) {
        return;
    }

    const detailRows = options.details
        .filter((item) => Boolean(item.value))
        .map((item) => {
            const safeVal = esc(String(item.value));
            const formatted = item.strike ? `<del>${safeVal}</del>` : safeVal;
            return `<p class="p" style="margin: 0 0 8px 0;"><strong>${esc(item.label)}:</strong> ${formatted}</p>`;
        })
        .join('');

    const actionBlock = options.actionUrl
        ? `<p class="p" style="margin-top: 20px;"><a class="btn" href="${esc(options.actionUrl)}" target="_blank" rel="noopener noreferrer">${esc(options.actionLabel || 'Open Meeting Link')}</a></p>`
        : '';

    const body = `
      <h1 class="h1">${esc(options.heading)}</h1>
      <p class="p">${esc(options.summary)}</p>
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
        ${detailRows}
      </div>
      ${actionBlock}
    `;

    const html = emailLayout({
        title: options.title,
        preheader: options.subject,
        body,
    });

    await queueEmail(adminEmail, options.subject, html);
    console.log(`[Notification] Admin email queued for ${adminEmail} (booking ${options.bookingId})`);
};

const ensureBookingWithRelations = async (bookingOrId: any) => {
    let booking = bookingOrId;
    if (typeof booking === 'string' || booking?._bsontype === 'ObjectID' || !booking?.date || !booking?._id) {
        booking = await Booking.findById(bookingOrId || booking)
            .populate('userId', 'name email')
            .populate('therapistId', 'name email');
    } else if (!booking.therapistId || typeof booking.therapistId !== 'object' || !('name' in booking.therapistId)) {
        booking = await Booking.findById(booking._id)
            .populate('userId', 'name email')
            .populate('therapistId', 'name email');
    }
    return booking;
};

export const sendBookingConfirmedNotification = async (bookingOrId: any): Promise<boolean> => {
    try {
        const booking = await ensureBookingWithRelations(bookingOrId);

        if (!booking) {
            console.warn('[Notification] Cannot send confirmation email: booking not found');
            return false;
        }

        // Atomic check & set to prevent duplicate confirmation emails between concurrent verify and webhook calls
        const lock = await Booking.updateOne(
            { _id: booking._id, confirmationEmailSent: { $ne: true } },
            { $set: { confirmationEmailSent: true } }
        );

        if (lock.modifiedCount === 0) {
            console.log(`[Notification] Confirmation email already sent for booking: ${booking._id}`);
            return true;
        }

        const userRef = booking.userId as any;
        const therapistRef = booking.therapistId as any;

        // Works for both registered user and guest user
        const clientEmail: string | undefined = userRef?.email || booking.guestContact?.email;
        const clientName: string = userRef?.name || booking.guestContact?.name || 'there';
        const therapistInfo = await resolveTherapistInfo(therapistRef);

        // 1. Send confirmation email to client
        if (clientEmail) {
            const clientTpl = bookingConfirmedEmail({
                recipientName: clientName,
                therapistName: therapistInfo.name,
                date: booking.date,
                time: formatSlotTime(booking.time),
                ...(booking.meetingLink ? { meetingLink: booking.meetingLink } : {}),
            });

            await queueEmail(clientEmail, clientTpl.subject, clientTpl.html);
            console.log(`[Notification] Client confirmation email queued for ${clientEmail} (booking ${booking._id})`);
        } else {
            console.warn(`[Notification] No client email found for booking: ${booking._id}`);
        }

        // 2. Send confirmation email to therapist
        if (therapistInfo.email) {
            const therapistTpl = therapistBookingConfirmedEmail({
                therapistName: therapistInfo.name,
                clientName,
                clientEmail: maskEmail(clientEmail),
                date: booking.date,
                time: formatSlotTime(booking.time),
                sessionType: booking.sessionType,
                bookingReason: booking.bookingReason,
                meetingLink: booking.meetingLink,
            });

            await queueEmail(therapistInfo.email, therapistTpl.subject, therapistTpl.html);
            console.log(`[Notification] Therapist confirmation email queued for ${therapistInfo.email} (booking ${booking._id})`);
        } else {
            console.log(`[Notification] No therapist email registered for therapist ${therapistInfo.name}`);
        }

        // 3. Notify admin email of confirmed booking
        await queueAdminBookingNotice({
            therapistEmail: therapistInfo.email,
            clientEmail,
            subject: `[Admin] New Booking Confirmed: ${clientName} with ${therapistInfo.name} (${booking.date} at ${formatSlotTime(booking.time)})`,
            title: 'Admin: New Session Booked',
            heading: 'New Session Booked',
            summary: `A session between ${clientName} and ${therapistInfo.name} has been confirmed.`,
            details: [
                { label: 'Therapist', value: therapistInfo.name },
                { label: 'Client', value: clientEmail ? `${clientName} (${clientEmail})` : clientName },
                { label: 'Date', value: booking.date },
                { label: 'Time', value: formatSlotTime(booking.time) },
                { label: 'Type', value: booking.sessionType },
                { label: 'Booking ID', value: String(booking._id) },
            ],
            ...(booking.meetingLink ? { actionUrl: booking.meetingLink, actionLabel: 'Join Session' } : {}),
            bookingId: booking._id,
        });

        return true;
    } catch (error) {
        console.error('[Notification] Error sending booking confirmed notification:', error);
        return false;
    }
};

export const sendMeetingLinkAddedNotification = async (bookingOrId: any): Promise<boolean> => {
    try {
        const booking = await ensureBookingWithRelations(bookingOrId);

        if (!booking || !booking.meetingLink) {
            console.warn('[Notification] Cannot send meeting link email: booking or meetingLink missing');
            return false;
        }

        const userRef = booking.userId as any;
        const therapistRef = booking.therapistId as any;

        // Works for both registered user and guest user
        const clientEmail: string | undefined = userRef?.email || booking.guestContact?.email;
        const clientName: string = userRef?.name || booking.guestContact?.name || 'there';
        const therapistInfo = await resolveTherapistInfo(therapistRef);

        // 1. Send meeting link email to client
        if (clientEmail) {
            const clientTpl = meetingLinkAddedEmail({
                recipientName: clientName,
                therapistName: therapistInfo.name,
                date: booking.date,
                time: formatSlotTime(booking.time),
                meetingLink: booking.meetingLink,
            });

            await queueEmail(clientEmail, clientTpl.subject, clientTpl.html);
            console.log(`[Notification] Client meeting link email queued for ${clientEmail} (booking ${booking._id})`);
        } else {
            console.warn(`[Notification] No client email found for booking: ${booking._id}`);
        }

        // 2. Send meeting link email to therapist
        if (therapistInfo.email) {
            const therapistTpl = therapistMeetingLinkAddedEmail({
                therapistName: therapistInfo.name,
                clientName,
                clientEmail: maskEmail(clientEmail),
                date: booking.date,
                time: formatSlotTime(booking.time),
                meetingLink: booking.meetingLink,
            });

            await queueEmail(therapistInfo.email, therapistTpl.subject, therapistTpl.html);
            console.log(`[Notification] Therapist meeting link email queued for ${therapistInfo.email} (booking ${booking._id})`);
        } else {
            console.log(`[Notification] No therapist email registered for therapist ${therapistInfo.name}`);
        }

        // 3. Notify admin email of meeting link update
        await queueAdminBookingNotice({
            therapistEmail: therapistInfo.email,
            clientEmail,
            subject: `[Admin] Meeting Link Updated: ${clientName} with ${therapistInfo.name} (${booking.date} at ${formatSlotTime(booking.time)})`,
            title: 'Admin: Meeting Link Updated',
            heading: 'Meeting Link Updated',
            summary: `The meeting link for ${clientName}'s session with ${therapistInfo.name} was updated.`,
            details: [
                { label: 'Therapist', value: therapistInfo.name },
                { label: 'Client', value: clientEmail ? `${clientName} (${clientEmail})` : clientName },
                { label: 'Date', value: booking.date },
                { label: 'Time', value: formatSlotTime(booking.time) },
                { label: 'Meeting Link', value: booking.meetingLink },
                { label: 'Booking ID', value: String(booking._id) },
            ],
            actionUrl: booking.meetingLink,
            actionLabel: 'Open Meeting Link',
            bookingId: booking._id,
        });

        return true;
    } catch (error) {
        console.error('[Notification] Error sending meeting link notification:', error);
        return false;
    }
};

export const sendPaymentFailedNotification = async (bookingOrId: any, reason?: string): Promise<boolean> => {
    try {
        const booking = await ensureBookingWithRelations(bookingOrId);

        if (!booking) {
            console.warn('[Notification] Cannot send payment failed email: booking not found');
            return false;
        }

        // Prevent duplicate failure emails
        const lock = await Booking.updateOne(
            { _id: booking._id, paymentFailedEmailSent: { $ne: true } },
            { $set: { paymentFailedEmailSent: true } }
        );

        if (lock.modifiedCount === 0) {
            console.log(`[Notification] Payment failed email already sent for booking: ${booking._id}`);
            return true;
        }

        const userRef = booking.userId as any;
        const therapistRef = booking.therapistId as any;

        const clientEmail: string | undefined = userRef?.email || booking.guestContact?.email;
        const clientName: string = userRef?.name || booking.guestContact?.name || 'there';
        const therapistInfo = await resolveTherapistInfo(therapistRef);

        if (!clientEmail) {
            console.warn(`[Notification] No client email found for payment failed booking: ${booking._id}`);
            return false;
        }

        const appUrl = process.env.APP_URL || config.frontendUrl;
        const retryUrl = therapistRef?._id ? `${appUrl}/therapists/${therapistRef._id}` : `${appUrl}/therapists`;

        const clientTpl = paymentFailedEmail({
            recipientName: clientName,
            therapistName: therapistInfo.name,
            date: booking.date,
            time: formatSlotTime(booking.time),
            retryUrl,
        });

        await queueEmail(clientEmail, clientTpl.subject, clientTpl.html);
        console.log(`[Notification] Payment failed email queued for ${clientEmail} (booking ${booking._id}, reason: ${reason || 'unspecified'})`);

        return true;
    } catch (error) {
        console.error('[Notification] Error sending payment failed notification:', error);
        return false;
    }
};

export const sendBookingRescheduledNotification = async (
    bookingOrId: any,
    previousDate: string,
    previousTime: string
): Promise<boolean> => {
    try {
        const booking = await ensureBookingWithRelations(bookingOrId);

        if (!booking) {
            console.warn('[Notification] Cannot send rescheduled email: booking not found');
            return false;
        }

        const userRef = booking.userId as any;
        const therapistRef = booking.therapistId as any;

        const clientEmail: string | undefined = userRef?.email || booking.guestContact?.email;
        const clientName: string = userRef?.name || booking.guestContact?.name || 'there';
        const therapistInfo = await resolveTherapistInfo(therapistRef);

        // 1. Send rescheduled email to client
        if (clientEmail) {
            const clientTpl = bookingRescheduledEmail({
                recipientName: clientName,
                therapistName: therapistInfo.name,
                previousDate,
                previousTime: formatSlotTime(previousTime),
                nextDate: booking.date,
                nextTime: formatSlotTime(booking.time),
                ...(booking.meetingLink ? { meetingLink: booking.meetingLink } : {}),
            });
            await queueEmail(clientEmail, clientTpl.subject, clientTpl.html);
            console.log(`[Notification] Client reschedule email queued for ${clientEmail} (booking ${booking._id})`);
        } else {
            console.warn(`[Notification] No client email found for booking: ${booking._id}`);
        }

        // 2. Send rescheduled email to therapist (or fallback clinic admin)
        if (therapistInfo.email) {
            const therapistTpl = therapistBookingRescheduledEmail({
                therapistName: therapistInfo.name,
                clientName,
                clientEmail: maskEmail(clientEmail),
                previousDate,
                previousTime: formatSlotTime(previousTime),
                nextDate: booking.date,
                nextTime: formatSlotTime(booking.time),
                sessionType: booking.sessionType,
                ...(booking.meetingLink ? { meetingLink: booking.meetingLink } : {}),
            });
            await queueEmail(therapistInfo.email, therapistTpl.subject, therapistTpl.html);
            console.log(`[Notification] Therapist reschedule email queued for ${therapistInfo.email} (booking ${booking._id})`);
        } else {
            console.warn(`[Notification] No recipient email found for therapist ${therapistInfo.name}`);
        }

        // 3. Notify admin email of rescheduled session
        await queueAdminBookingNotice({
            therapistEmail: therapistInfo.email,
            clientEmail,
            subject: `[Admin] Session Rescheduled: ${clientName} with ${therapistInfo.name} (${booking.date} at ${formatSlotTime(booking.time)})`,
            title: 'Admin: Session Rescheduled',
            heading: 'Session Rescheduled',
            summary: `A session between ${clientName} and ${therapistInfo.name} has been rescheduled.`,
            details: [
                { label: 'Therapist', value: therapistInfo.name },
                { label: 'Client', value: clientEmail ? `${clientName} (${clientEmail})` : clientName },
                { label: 'Previous Time', value: `${previousDate} at ${formatSlotTime(previousTime)}`, strike: true },
                { label: 'New Time', value: `${booking.date} at ${formatSlotTime(booking.time)}` },
                { label: 'Type', value: booking.sessionType },
                { label: 'Booking ID', value: String(booking._id) },
            ],
            ...(booking.meetingLink ? { actionUrl: booking.meetingLink, actionLabel: 'Join Session' } : {}),
            bookingId: booking._id,
        });

        return true;
    } catch (error) {
        console.error('[Notification] Error sending booking rescheduled notification:', error);
        return false;
    }
};

export const sendBookingCancelledNotification = async (bookingOrId: any): Promise<boolean> => {
    try {
        const booking = await ensureBookingWithRelations(bookingOrId);

        if (!booking) {
            console.warn('[Notification] Cannot send cancelled email: booking not found');
            return false;
        }

        const userRef = booking.userId as any;
        const therapistRef = booking.therapistId as any;

        const clientEmail: string | undefined = userRef?.email || booking.guestContact?.email;
        const clientName: string = userRef?.name || booking.guestContact?.name || 'there';
        const therapistInfo = await resolveTherapistInfo(therapistRef);

        // 1. Send cancelled email to client
        if (clientEmail) {
            const clientTpl = bookingCancelledEmail({
                recipientName: clientName,
                therapistName: therapistInfo.name,
                date: booking.date,
                time: formatSlotTime(booking.time),
            });
            await queueEmail(clientEmail, clientTpl.subject, clientTpl.html);
            console.log(`[Notification] Client cancellation email queued for ${clientEmail} (booking ${booking._id})`);
        } else {
            console.warn(`[Notification] No client email found for booking: ${booking._id}`);
        }

        // 2. Send cancelled email to therapist (or fallback clinic admin)
        if (therapistInfo.email) {
            const therapistTpl = therapistBookingCancelledEmail({
                therapistName: therapistInfo.name,
                clientName,
                clientEmail: maskEmail(clientEmail),
                date: booking.date,
                time: formatSlotTime(booking.time),
            });
            await queueEmail(therapistInfo.email, therapistTpl.subject, therapistTpl.html);
            console.log(`[Notification] Therapist cancellation email queued for ${therapistInfo.email} (booking ${booking._id})`);
        } else {
            console.warn(`[Notification] No recipient email found for therapist ${therapistInfo.name}`);
        }

        // 3. Notify admin email of cancelled session
        await queueAdminBookingNotice({
            therapistEmail: therapistInfo.email,
            clientEmail,
            subject: `[Admin] Session Cancelled: ${clientName} with ${therapistInfo.name} (${booking.date} at ${formatSlotTime(booking.time)})`,
            title: 'Admin: Session Cancelled',
            heading: 'Session Cancelled',
            summary: `A session between ${clientName} and ${therapistInfo.name} has been cancelled.`,
            details: [
                { label: 'Therapist', value: therapistInfo.name },
                { label: 'Client', value: clientEmail ? `${clientName} (${clientEmail})` : clientName },
                { label: 'Scheduled Date', value: booking.date },
                { label: 'Scheduled Time', value: formatSlotTime(booking.time) },
                { label: 'Booking ID', value: String(booking._id) },
            ],
            bookingId: booking._id,
        });

        return true;
    } catch (error) {
        console.error('[Notification] Error sending booking cancelled notification:', error);
        return false;
    }
};

