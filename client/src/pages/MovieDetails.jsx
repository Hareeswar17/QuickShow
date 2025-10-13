import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { dummyDateTimeData, dummyShowsData } from '../assets/assets'
import { Heart, PlayCircle, Star } from 'lucide-react'
import DateSelect from '../components/DateSelect'
import Loading from '../components/loading'
import MovieCard from '../components/MovieCard'
const MovieDetails = () => {
  const navigate = useNavigate()
  const {id} = useParams()
  const [show, setShow] = useState(null)

  const getShow = async ()=>{
    console.log('Looking for movie with ID:', id)
    console.log('Available movies:', dummyShowsData.map(s => s._id))
    const foundShow = dummyShowsData.find(show => show._id === id)
    console.log('Found show:', foundShow)
    
    if (foundShow) {
      setShow({
        movie: foundShow,
        dateTime: dummyDateTimeData
      })
    } else {
      console.error('No movie found with ID:', id)
    }
  }
  
  useEffect(()=>{
    getShow()
  }, [id])

  return show ? (
    <div className='px-6 md:px-16 lg:px-40 pt-32 md:pt-24 pb-20' >
      <div className='flex flex-col md:flex-row gap-8 max-w-6xl mx-auto'>
        <img src={show.movie.poster_path} alt={show.movie.title} className='max-md:mx-auto rounded-xl h-96 w-64 object-cover'/>
        <div className='relative flex flex-col gap-3'>
          <p className='text-primary' >ENGLISH</p>
          <h1 className='text-4xl font-semibold max-w-96 text-balance'> {show.movie.title} </h1>
          <div className='flex items-center gap-2 text-gray-300' >
            <Star className='w-5 h-5 text-primary fill-primary' />{show.movie.vote_average.toFixed(1)} User Rating
          </div >
          <p className='text-gray-400 mt-2 text-sm leading-tight max-w-xl' >{show.movie.overview}</p>
          <p>
            {show.movie.runtime} min | {show.movie.genres.map(genre => genre.name).join(", ")} | {new Date(show.movie.release_date).getFullYear()}
          </p>
          <div className='flex items-center flex-wrap gap-4 mt-4' >
            <button className='flex items-center gap-2 px-7 py-3 text-sm bg-gray-800 hover:bg-gray-900 transition rounded-md font-medium cursor-pointer active:scale-95' >
              <PlayCircle className='w-5 h-5' />
              Watch Trailer
            </button>
            <a href="#dateSelect" className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-md font-medium cursor-pointer' >Buy Tickets</a>
            <button className='bg-gray-700 p-2.5 rounded-full transition cursor-pointer active:scale-95' >
              <Heart className={`w-5 h-5`} />
            </button>
          </div>
        </div>
      </div>
      <p className='text-lg font-medium mt-20' >Your Favorite cast</p>
      <div className='overflow-x-auto no-scrollbar mt-8 pb-4' >
        <div className='flex items-center gap-4 w-max px-4' >
          {show.movie.casts.slice(0,12).map((cast,index)=>(
            <div key={index} className='flex flex-col items-center text-center' >
              <img src={cast.profile_path} alt="" className='rounded-full h-20 md:h-20 aspect-square object-cover'/>
              <p className='font-medium text-xs mt-3' >{cast.name}</p>
            </div>
          ))}
        </div>
      </div>
      <DateSelect dateTime={show.dateTime} id={id} />
      <p className='text-lg font-medium mt-20 mb-8' >You May Also Like</p>
      <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6' >
        {dummyShowsData.slice(0,4).map((movie, index)=>(
          <MovieCard key={index} movie={movie} />
        ))}
      </div>
      <div className='flex justify-center mt-20' >
        <button onClick={()=> {navigate('/movies'); scrollTo(0,0)}} className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-md font-medium cursor-pointer'>Show More</button>
      </div>
    </div>
  ) : <Loading/>
}

export default MovieDetails
