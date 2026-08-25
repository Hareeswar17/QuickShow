import axios from "axios";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";

const FEATURED_MOVIE_REFRESH_INTERVAL_MS = 60 * 60 * 1000;
let featuredMovieCache = {
    movie: null,
    cachedAt: 0,
};

const createTmdbHeaders = () => ({
    Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
});

const isTransientNetworkError = (error) => {
    const transientCodes = ["ECONNRESET", "ECONNABORTED", "ETIMEDOUT", "EAI_AGAIN"];
    return transientCodes.includes(error?.code) || !error?.response;
};

const tmdbGetWithRetry = async (url, options = {}, retries = 2) => {
    let lastError;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
        try {
            return await axios.get(url, {
                timeout: 20000,
                ...options,
            });
        } catch (error) {
            lastError = error;
            if (!isTransientNetworkError(error) || attempt === retries) {
                throw error;
            }

            // Small backoff helps avoid immediate reconnect failures.
            const delayMs = 400 * (attempt + 1);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
    }

    throw lastError;
};

const isFeaturedMovieCacheValid = () => {
    if (!featuredMovieCache.movie || !featuredMovieCache.cachedAt) {
        return false;
    }
    return Date.now() - featuredMovieCache.cachedAt < FEATURED_MOVIE_REFRESH_INTERVAL_MS;
};

const pickTrailerUrl = (videos = []) => {
    if (!Array.isArray(videos) || videos.length === 0) {
        return "";
    }

    const youtubeVideos = videos.filter((video) => video?.site === "YouTube" && video?.key);
    if (!youtubeVideos.length) {
        return "";
    }

    const officialTrailer = youtubeVideos.find((video) => video.type === "Trailer" && video.official);
    const trailer = officialTrailer
        || youtubeVideos.find((video) => video.type === "Trailer")
        || youtubeVideos[0];

    return trailer?.key ? `https://www.youtube.com/watch?v=${trailer.key}` : "";
};

export const getNowPlayingMovies = async (req, res)=>{
    try {
        const { data } = await tmdbGetWithRetry('https://api.themoviedb.org/3/movie/now_playing', {
            headers: createTmdbHeaders(),
        });
        const movies = data.results;
        res.json({success: true, movies: movies})
    } catch (error) {
        console.error('TMDB now_playing failed', {
            message: error.message,
            code: error.code,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
        });
        res.json({success: false, message: error.message});
    }
}

export const addShow = async (req, res)=>{
    try {
        const {movieId, showsInput, showPrice} = req.body;
        if (!movieId || !showsInput || !showPrice) {
            return res.json({success: false, message: 'Missing required fields: movieId, showsInput, showPrice'});
        }
        if (!process.env.TMDB_API_KEY) {
            return res.json({ success: false, message: 'Missing TMDB API key' });
        }
        const tmdbId = String(movieId);
        if (!/^[0-9]+$/.test(tmdbId)) {
            return res.json({ success: false, message: 'Invalid TMDB movie id' });
        }
        let movie = await Movie.findById(movieId)
        if(!movie){
            console.log('Fetching TMDB movie details', { movieId: tmdbId });
            const [movieDetailsResponse, movieCreditResponse, movieVideosResponse] = await Promise.all([
                tmdbGetWithRetry(`https://api.themoviedb.org/3/movie/${tmdbId}`, {
                    headers: createTmdbHeaders(),
                }),
                tmdbGetWithRetry(`https://api.themoviedb.org/3/movie/${tmdbId}/credits`, {
                    headers: createTmdbHeaders(),
                }),
                tmdbGetWithRetry(`https://api.themoviedb.org/3/movie/${tmdbId}/videos`, {
                    headers: createTmdbHeaders(),
                }),
            ]);
            const movieApiData = movieDetailsResponse.data;
            const movieCreditsData = movieCreditResponse.data;
            const movieVideosData = movieVideosResponse.data;

            const movieDetails = {
                _id: movieId,
                title: movieApiData.title,
                overview: movieApiData.overview,
                poster_path: movieApiData.poster_path,
                backdrop_path: movieApiData.backdrop_path,
                trailerUrl: pickTrailerUrl(movieVideosData?.results),
                genres: movieApiData.genres,
                casts: movieCreditsData.cast,
                release_date: movieApiData.release_date,
                original_language: movieApiData.original_language,
                tagline: movieApiData.tagline,
                vote_average: movieApiData.vote_average,
                runtime: movieApiData.runtime,
                likesCount: 0,
                availableLanguages: Array.isArray(movieApiData.spoken_languages)
                    ? movieApiData.spoken_languages
                        .map((language) => language.english_name || language.name || language.iso_639_1)
                        .filter(Boolean)
                    : (movieApiData.original_language ? [movieApiData.original_language] : []),
                ageRating: "U/A 13+",
                reviewSummary: { avgRating: 0, totalReviews: 0 },
                reviews: [],
            }
            // add this to mongoDB
            movie = await Movie.create(movieDetails);
        }
        const showsToCreate = [];
        showsInput.forEach(show => {
            const showDate = show.date;
            show.time.forEach((time)=>{
                const dateTimeString = `${showDate}T${time}`;
                const showDateTime = new Date(dateTimeString);
                if (Number.isNaN(showDateTime.getTime()) || showDateTime <= new Date()) {
                    return;
                }
                showsToCreate.push({
                    movie: movieId,
                    showDateTime,
                    showPrice,
                    occupiedSeats: {}
                })
            })
        });
        if(showsToCreate.length > 0){
            // Add to database
            const inserted = await Show.insertMany(showsToCreate);
            console.log('Shows inserted', { count: inserted.length, movieId: tmdbId });
            return res.json({success: true, message: 'Show added successfully.', insertedCount: inserted.length});
        }
        return res.json({success: false, message: 'No valid future show times to add.'});
    } catch (error) {
        console.error('Add show failed', {
            message: error.message,
            code: error.code,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
        });
        res.json({success: false, message: error.message});
    }
}
// fetching shows that are available from that date onwards 
export const getShows = async (req,res) =>{
    try {
        const shows = await Show.find({showDateTime: {$gte: new Date()}})
            .populate('movie')
            .sort({ createdAt: -1, showDateTime: 1 });
        const uniqueMovies = new Map();
        // Group shows by movie to get unique movies with their show details
        shows.forEach(show => {
            const movieId = show.movie?._id?.toString();
            if (movieId && !uniqueMovies.has(movieId)) {
                uniqueMovies.set(movieId, {
                    ...show.movie.toObject(),
                    hasShows: true,
                    nextShow: show.showDateTime
                });
            }
        });
        
        res.json({success: true, shows: Array.from(uniqueMovies.values())})
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
}

export const getFeaturedMovie = async (req, res) => {
    try {
        if (isFeaturedMovieCacheValid()) {
            return res.json({
                success: true,
                movie: featuredMovieCache.movie,
                cache: {
                    refreshIntervalMs: FEATURED_MOVIE_REFRESH_INTERVAL_MS,
                    cachedAt: featuredMovieCache.cachedAt,
                    nextRefreshAt: featuredMovieCache.cachedAt + FEATURED_MOVIE_REFRESH_INTERVAL_MS,
                },
            });
        }

        const activeMovieIds = await Show.distinct("movie", { showDateTime: { $gte: new Date() } });
        if (!activeMovieIds.length) {
            featuredMovieCache = { movie: null, cachedAt: Date.now() };
            return res.json({
                success: true,
                movie: null,
                message: "No active shows available",
                cache: {
                    refreshIntervalMs: FEATURED_MOVIE_REFRESH_INTERVAL_MS,
                    cachedAt: featuredMovieCache.cachedAt,
                    nextRefreshAt: featuredMovieCache.cachedAt + FEATURED_MOVIE_REFRESH_INTERVAL_MS,
                },
            });
        }

        const [movie] = await Movie.find({ _id: { $in: activeMovieIds } })
            .sort({ likesCount: -1, updatedAt: -1 })
            .limit(1)
            .lean();

        featuredMovieCache = {
            movie: movie || null,
            cachedAt: Date.now(),
        };

        return res.json({
            success: true,
            movie: featuredMovieCache.movie,
            cache: {
                refreshIntervalMs: FEATURED_MOVIE_REFRESH_INTERVAL_MS,
                cachedAt: featuredMovieCache.cachedAt,
                nextRefreshAt: featuredMovieCache.cachedAt + FEATURED_MOVIE_REFRESH_INTERVAL_MS,
            },
        });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
}
// fetching a single show from database 
export const getShow = async (req, res) =>{
    try {
        const {movieId} = req.params;
        const shows = await Show.find({movie: movieId, showDateTime: { $gte: new Date() }})
        const movie = await Movie.findById(movieId);
        const dateTime = {};
        shows.forEach((show) => {
            const date = show.showDateTime.toISOString().split("T")[0];
            if(!dateTime[date]){
                dateTime[date] = []
            }
            dateTime[date].push({ time: show.showDateTime, showId: show._id })
        })
        res.json({success: true, movie, dateTime})
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
}