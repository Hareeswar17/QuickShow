import express from 'express'
import { protectAdmin } from '../middleware/auth.js';
import { allBookings, allShows, archiveExpiredShows, getDashboardData, getExpiredShows, isAdmin, updateMovieMetadata } from '../controllers/adminController.js';

const adminRoute = express.Router();

adminRoute.get('/is-Admin', protectAdmin, isAdmin);
adminRoute.get('/is-admin', protectAdmin, isAdmin);
adminRoute.get('/dashBoard', protectAdmin, getDashboardData);
adminRoute.get('/dashboard', protectAdmin, getDashboardData);
adminRoute.get('/allShows', protectAdmin, allShows);
adminRoute.get('/all-shows', protectAdmin, allShows);
adminRoute.get('/allBookings', protectAdmin, allBookings);
adminRoute.get('/all-bookings', protectAdmin, allBookings);
adminRoute.post('/archive-expired-shows', protectAdmin, archiveExpiredShows);
adminRoute.get('/expired-shows', protectAdmin, getExpiredShows);
adminRoute.patch('/movie/:movieId/metadata', protectAdmin, updateMovieMetadata);

export default adminRoute;