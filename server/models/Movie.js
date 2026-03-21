import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
    {
        _id: {type: String, required: true},
        title: {type: String, required: true},
        overview: {type: String, required: true},
        poster_path: {type: String, required: true},
        backdrop_path: {type: String, required: true},
        release_date: {type: String, required: true},
        original_language: {type: String},
        tagline: {type: String},
        trailerUrl: { type: String, default: "" },
        genres: {type: Array, required: true},
        casts: {type: Array, required: true},
        vote_average: {type: Number, required: true},
        runtime: {type: Number, required:true},
        likesCount: { type: Number, default: 0 },
        availableLanguages: { type: [String], default: [] },
        ageRating: { type: String, default: "U/A 13+" },
        reviewSummary: {
            avgRating: { type: Number, default: 0 },
            totalReviews: { type: Number, default: 0 },
        },
        reviews: {
            type: [
                {
                    userId: { type: String, required: true },
                    userName: { type: String, required: true },
                    rating: { type: Number, required: true, min: 1, max: 5 },
                    comment: { type: String, default: "" },
                    createdAt: { type: Date, default: Date.now },
                    updatedAt: { type: Date, default: Date.now },
                },
            ],
            default: [],
        },
    }, {timestamps: true}
);

const Movie = mongoose.model('Movie', movieSchema);
export default Movie; 