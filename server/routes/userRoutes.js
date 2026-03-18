import express from 'express'
import { addMovieReview, getFavorites, getMovieReviews, getUserBookings, updateFavorite } from '../controllers/userController.js';
import { protectUser } from '../middleware/auth.js';

const userRoute = express.Router();

userRoute.get('/bookings', protectUser, getUserBookings);
userRoute.post('/update-favorites', protectUser, updateFavorite);
userRoute.get('/favorites', protectUser, getFavorites);
userRoute.post('/movies/review', protectUser, addMovieReview);
userRoute.get('/movies/:movieId/reviews', getMovieReviews);

export default userRoute;