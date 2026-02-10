import express from 'express'
import { getFavorites, getUserBookings, updateFavorite } from '../controllers/userController.js';

const userRoute = express.Router();

userRoute.get('/bookings', getUserBookings);
userRoute.post('/update-favorites', updateFavorite);
userRoute.get('/favorites', getFavorites);

export default userRoute;