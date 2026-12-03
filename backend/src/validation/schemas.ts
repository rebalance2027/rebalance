import { z } from 'zod';

const email = z.string().trim().email('Enter a valid email address.').transform((value) => value.toLowerCase());
const optionalEmailOrEmpty = z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    email.optional()
);
const optionalUrlOrEmpty = z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().url('Enter a valid URL (including https://).').optional()
);
const password = z.string().min(8, 'Password must be at least 8 characters long.');
const objectId = z.string().trim().min(1, 'Value is required.');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.');
const timeLike = z.string().trim().min(1, 'Time is required.');
const weeklyEntry = z.object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    slots: z.array(z.string().trim().min(1)).default([]),
});
const faqEntry = z.object({
    question: z.string().trim().min(1, 'FAQ question is required.'),
    answer: z.string().trim().min(1, 'FAQ answer is required.'),
});
const availabilitySlotValue = z.union([
    z.string().trim().min(1),
    z.object({
        time: z.string().trim().min(1),
        isBooked: z.boolean().optional(),
        reservedUntil: z.string().optional(),
    }),
]);
const therapistAvailabilitySlotValue = z.union([
    z.string().trim().min(1),
    z.object({
        time: z.string().trim().min(1),
    }),
]);

export const authSchemas = {
    register: z.object({
        name: z.string().trim().min(2, 'Full name must be at least 2 characters long.'),
        email,
        password,
    }),
    verifyOtp: z.object({
        email,
        otp: z.string().trim().length(6, 'OTP must be 6 digits.'),
    }),
    resendOtp: z.object({
        email,
    }),
    login: z.object({
        email,
        password: z.string().min(1, 'Password is required.'),
    }),
    forgotPassword: z.object({
        email,
    }),
    resetPassword: z.object({
        token: z.string().trim().min(1, 'Reset token is required.'),
        password,
    }),
    updateProfile: z.object({
        name: z.string().trim().min(2, 'Full name must be at least 2 characters long.').optional(),
        email: email.optional(),
    }).refine((value) => value.name !== undefined || value.email !== undefined, {
        message: 'Provide at least one field to update.',
        path: ['name'],
    }),
    updatePassword: z.object({
        currentPassword: z.string().min(1, 'Current password is required.'),
        newPassword: password,
    }),
};

export const therapistAuthSchemas = {
    login: authSchemas.login,
    forgotPassword: authSchemas.forgotPassword,
    resetPassword: authSchemas.resetPassword,
    updatePassword: z.object({
        currentPassword: z.string().min(1, 'Current password is required.'),
        newPassword: password,
    }),
};

export const bookingSchemas = {
    create: z.object({
        therapistId: objectId,
        date: isoDate,
        time: timeLike,
        sessionType: z.preprocess((val) => typeof val === 'string' ? val.toLowerCase() : val, z.enum(['video', 'phone', 'chat', 'audio'])),
        name: z.string().trim().min(2, 'Full name must be at least 2 characters long.').optional(),
        email: email.optional(),
        couponCode: z.string().trim().max(64).optional(),
        bookingReason: z.string().trim().max(1000, 'Reason must be 1000 characters or fewer.').optional(),
        notes: z.string().trim().max(1000, 'Notes must be 1000 characters or fewer.').optional(),
    }),
    verifyPayment: z.object({
        razorpay_order_id: z.string().trim().min(1, 'razorpay_order_id is required'),
        razorpay_payment_id: z.string().trim().min(1, 'razorpay_payment_id is required'),
        razorpay_signature: z.string().trim().min(1, 'razorpay_signature is required'),
        bookingId: objectId,
    }),
    applyCoupon: z.object({
        code: z.string().trim().min(1, 'Coupon code is required'),
    }),
    lockSlot: z.object({
        date: isoDate,
        time: timeLike,
    }),
    setAvailability: z.object({
        therapistId: objectId,
        date: isoDate,
        slots: z.array(availabilitySlotValue).default([]),
    }),
};

export const therapistPortalSchemas = {
    putAvailabilityForDate: z.object({
        slots: z.array(therapistAvailabilitySlotValue).default([]),
    }),
    putWeeklySchedule: z.object({
        weeklyAvailability: z.array(weeklyEntry),
    }),
};

export const adminSchemas = {
    createUser: z.object({
        name: z.string().trim().min(2, 'Full name must be at least 2 characters long.'),
        email,
        password,
        role: z.enum(['user', 'admin']).optional(),
    }),
    updateUser: z.object({
        name: z.string().trim().min(2, 'Full name must be at least 2 characters long.').optional(),
        email: email.optional(),
        role: z.enum(['user', 'admin']).optional(),
    }),
    createTherapist: z.object({
        name: z.string().trim().min(2, 'Therapist name must be at least 2 characters long.'),
        email: optionalEmailOrEmpty,
        credentials: z.string().trim().min(2, 'Credentials are required.'),
        about: z.string().trim().optional(),
        bio: z.string().trim().optional(),
        price: z.coerce.number().positive('Price must be greater than 0.'),
        experienceYears: z.coerce.number().min(0, 'Experience years cannot be negative.').max(80, 'Experience years looks too high.'),
        totalSessions: z.coerce.number().int().min(0, 'Total sessions cannot be negative.').optional(),
        responseRate: z.coerce.number().min(0, 'Response rate must be between 0 and 100.').max(100, 'Response rate must be between 0 and 100.').optional(),
        specialties: z.array(z.string().trim().min(1)).min(1, 'At least one specialty is required.'),
        languages: z.array(z.string().trim().min(1)).min(1, 'At least one language is required.'),
        sessionTypes: z.array(z.string().trim().min(1)).min(1, 'At least one session type is required.'),
        quote: z.string().trim().max(500).optional(),
        gender: z.string().trim().max(50).optional(),
        profileImage: optionalUrlOrEmpty,
        faq: z.array(faqEntry).optional(),
        weeklyAvailability: z.array(weeklyEntry).optional(),
        availability: z.array(z.object({ day: z.string().trim().min(1), slots: z.array(z.string().trim().min(1)).default([]) })).optional(),
        portalAccess: z.object({
            create: z.boolean().optional(),
        }).optional(),
    }).refine((v) => Boolean(v.bio?.trim() || v.about?.trim()), {
        message: 'Bio / About is required.',
        path: ['about'],
    }).refine((v) => !v.portalAccess?.create || Boolean(v.email), {
        message: 'Email is required when creating portal access.',
        path: ['email'],
    }),
    updateTherapist: z.object({
        name: z.string().trim().min(2, 'Therapist name must be at least 2 characters long.').optional(),
        email: optionalEmailOrEmpty,
        credentials: z.string().trim().min(2, 'Credentials are required.').optional(),
        about: z.string().trim().min(1, 'Bio / About cannot be empty.').optional(),
        bio: z.string().trim().min(1, 'Bio / About cannot be empty.').optional(),
        price: z.coerce.number().positive('Price must be greater than 0.').optional(),
        experienceYears: z.coerce.number().min(0).max(80).optional(),
        totalSessions: z.coerce.number().int().min(0).optional(),
        responseRate: z.coerce.number().min(0).max(100).optional(),
        specialties: z.array(z.string().trim().min(1)).min(1, 'At least one specialty is required.').optional(),
        languages: z.array(z.string().trim().min(1)).min(1, 'At least one language is required.').optional(),
        sessionTypes: z.array(z.string().trim().min(1)).min(1, 'At least one session type is required.').optional(),
        quote: z.string().trim().max(500).optional(),
        gender: z.string().trim().max(50).optional(),
        profileImage: optionalUrlOrEmpty,
        faq: z.array(faqEntry).optional(),
        weeklyAvailability: z.array(weeklyEntry).optional(),
        availability: z.array(z.object({ day: z.string().trim().min(1), slots: z.array(z.string().trim().min(1)).default([]) })).optional(),
    }),
    createReview: z.object({
        rating: z.coerce.number().min(1, 'Rating must be between 1 and 5.').max(5, 'Rating must be between 1 and 5.'),
        comment: z.string().trim().min(2, 'Review comment is required.').max(2000),
        reviewerName: z.string().trim().max(100).optional(),
        status: z.string().trim().max(100).optional(),
        userId: objectId.optional(),
    }),
    setTherapistAvailabilityForDate: z.object({
        slots: z.array(availabilitySlotValue).default([]),
    }),
    generateAvailability: z.object({
        from: isoDate.optional(),
        to: isoDate.optional(),
        overwrite: z.boolean().optional(),
    }),
    createBooking: z.object({
        userId: objectId.optional(),
        therapistId: objectId,
        date: isoDate,
        time: timeLike,
        sessionType: z.preprocess((val) => typeof val === 'string' ? val.toLowerCase() : val, z.enum(['video', 'phone', 'chat', 'audio'])),
        status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
        meetingLink: optionalUrlOrEmpty,
        bookingReason: z.string().trim().max(1000).optional(),
        notes: z.string().trim().max(1000).optional(),
    }),
    updateBooking: z.object({
        status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
        meetingLink: optionalUrlOrEmpty,
        reschedule: z.object({
            date: isoDate,
            time: timeLike,
        }).partial().optional(),
    }),
    createTherapistAccount: z.object({
        therapistId: objectId,
        email,
        password: z.string().min(8).optional(),
        status: z.enum(['active', 'suspended']).optional(),
    }),
    updateTherapistAccount: z.object({
        email: email.optional(),
        password: z.string().min(8).optional(),
        status: z.enum(['active', 'suspended']).optional(),
    }),
    bannerCreate: z.object({
        title: z.string().trim().min(2, 'Banner title is required.'),
        isActive: z.union([z.boolean(), z.string()]).optional(),
        imageUrl: z.string().trim().optional(),
    }),
    bannerUpdate: z.object({
        title: z.string().trim().min(2, 'Banner title is required.').optional(),
        isActive: z.union([z.boolean(), z.string()]).optional(),
        imageUrl: z.string().trim().optional(),
    }),
    offerBannerCreate: z.object({
        type: z.enum(['text', 'image']).default('text'),
        text: z.string().trim().optional(),
        code: z.string().trim().optional(),
        link: z.string().trim().optional(),
        mobileImageUrl: z.string().trim().optional(),
        desktopImageUrl: z.string().trim().optional(),
        isActive: z.union([z.boolean(), z.string()]).optional(),
    }),
    offerBannerUpdate: z.object({
        type: z.enum(['text', 'image']).optional(),
        text: z.string().trim().optional(),
        code: z.string().trim().optional(),
        link: z.string().trim().optional(),
        mobileImageUrl: z.string().trim().optional(),
        desktopImageUrl: z.string().trim().optional(),
        isActive: z.union([z.boolean(), z.string()]).optional(),
    }),
    rangeQuery: z.object({
        from: isoDate.optional(),
        to: isoDate.optional(),
        status: z.string().trim().optional(),
    }),
    couponCreate: z.object({
        code: z.string().trim().min(2, 'Coupon code must be at least 2 characters.').max(32, 'Coupon code is too long.').toUpperCase(),
        discountPercentage: z.coerce.number().min(1, 'Discount must be at least 1%.').max(100, 'Discount cannot exceed 100%.'),
        isActive: z.union([z.boolean(), z.string()]).optional(),
        expiresAt: z.string().trim().optional(),
        maxUsage: z.coerce.number().int('Max usage must be a whole number.').min(1, 'Max usage must be at least 1.').optional(),
    }),
    couponUpdate: z.object({
        code: z.string().trim().min(2, 'Coupon code must be at least 2 characters.').max(32, 'Coupon code is too long.').toUpperCase().optional(),
        discountPercentage: z.coerce.number().min(1, 'Discount must be at least 1%.').max(100, 'Discount cannot exceed 100%.').optional(),
        isActive: z.union([z.boolean(), z.string()]).optional(),
        expiresAt: z.string().trim().optional(),
        maxUsage: z.coerce.number().int('Max usage must be a whole number.').min(1, 'Max usage must be at least 1.').optional(),
    }),
};

export const contactSchemas = {
    submit: z.object({
        name: z.string().trim().min(2, 'Full name must be at least 2 characters long.').max(100),
        email,
        message: z.string().trim().min(10, 'Message must be at least 10 characters long.').max(3000),
    }),
};

