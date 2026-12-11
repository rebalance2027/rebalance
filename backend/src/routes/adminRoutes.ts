import express from 'express';
import { protect, adminOnly } from '../middlewares/authMiddleware';
import {
    getDashboardStats,
    getUsers,
    updateUser,
    deleteUser,
    createUser,
    getTherapists,
    getTherapistById,
    updateTherapist,
    deleteTherapist,
    createTherapist,
    getBookings,
    updateBookingStatus,
    createBooking,
    deleteBooking,
    updateAdminProfile,
    updateAdminPassword,
    getTherapistReviews,
    createTherapistReview,
    deleteTherapistReview,
    uploadTherapistImageAdmin
} from '../controllers/adminController';
import {
    listTherapistAccounts,
    createTherapistAccount,
    updateTherapistAccount,
    deleteTherapistAccount,
} from '../controllers/adminTherapistAccountController';
import {
    getAdminAvailabilityRange,
    putAdminAvailabilityForDate,
    generateAdminAvailabilityRange,
    adminReleaseHoldsNow,
} from '../controllers/adminAvailabilityController';
import { validate } from '../lib/http';
import { adminSchemas, authSchemas } from '../validation/schemas';
import { therapistImageUpload } from '../config/cloudinary';

const router = express.Router();

// All routes here are protected and require admin privileges
router.use(protect);
router.use(adminOnly);

router.get('/stats', getDashboardStats);

router.route('/users')
    .get(getUsers)
    .post(validate(adminSchemas.createUser), createUser);
router.route('/users/:id')
    .put(validate(adminSchemas.updateUser), updateUser)
    .delete(deleteUser);

router.route('/therapists')
    .get(getTherapists)
    .post(validate(adminSchemas.createTherapist), createTherapist);
router.route('/therapists/:id')
    .get(getTherapistById)
    .put(validate(adminSchemas.updateTherapist), updateTherapist)
    .delete(deleteTherapist);

router.post('/therapists/:id/image', therapistImageUpload.single('image'), uploadTherapistImageAdmin);

router.route('/therapists/:id/reviews')
    .get(getTherapistReviews)
    .post(validate(adminSchemas.createReview), createTherapistReview);
router.delete('/therapists/:id/reviews/:reviewId', deleteTherapistReview);

router.route('/bookings')
    .get(getBookings)
    .post(validate(adminSchemas.createBooking), createBooking);
router.route('/bookings/:id')
    .put(validate(adminSchemas.updateBooking), updateBookingStatus)
    .delete(deleteBooking);

router.put('/settings/profile', validate(authSchemas.updateProfile), updateAdminProfile);
router.put('/settings/password', validate(authSchemas.updatePassword), updateAdminPassword);

router.route('/therapist-accounts')
    .get(listTherapistAccounts)
    .post(validate(adminSchemas.createTherapistAccount), createTherapistAccount);
router.route('/therapist-accounts/:id')
    .put(validate(adminSchemas.updateTherapistAccount), updateTherapistAccount)
    .delete(deleteTherapistAccount);

router.post('/availability/release-holds', adminReleaseHoldsNow);
router.get('/availability/:therapistId', getAdminAvailabilityRange);
router.put('/availability/:therapistId/:date', validate(adminSchemas.setTherapistAvailabilityForDate), putAdminAvailabilityForDate);
router.post('/availability/:therapistId/generate', validate(adminSchemas.generateAvailability), generateAdminAvailabilityRange);

export default router;
