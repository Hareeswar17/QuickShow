import express from 'express'
import { protectAdmin } from '../middleware/auth.js';
import { allBookings, allShows, getDashboardData, isAdmin } from '../controllers/adminController.js';

const adminRoute = express.Router();

adminRoute.get('/is-Admin', protectAdmin, isAdmin);
adminRoute.get('/dashBoard', protectAdmin, getDashboardData);
adminRoute.get('/allShows', protectAdmin, allShows);
adminRoute.get('/allBookings', protectAdmin, allBookings);

export default adminRoute;