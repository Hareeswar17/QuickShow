import React, { useState } from 'react'
import { dummyTrailers } from '../assets/assets'
import { PlayCircle } from 'lucide-react'

const TrailersSection = () => {
    const [currentTrailer, setCurrentTrailer] = useState(dummyTrailers[0])
    
    // Convert YouTube URL to embeddable format
    const getEmbedUrl = (url) => {
      if (url.includes('youtube.com/watch?v=')) {
        const videoId = url.split('v=')[1].split('&')[0]
        return `https://www.youtube.com/embed/${videoId}`
      }
      return url
    }
    
  return (
    <div className='px-6 md:px-16 lg:px-24 xl:px-44 py-20 overflow-hidden' >
      <p className='text-gray-300 font-medium text-lg max-w-[960px] mx-auto' >Trailers</p>
      {/* Main Video Player */}
      <div className='relative mt-6 flex justify-center'>
        <div className='rounded-lg' style={{ width: '960px', height: '540px', maxWidth: '100%' }}>
          <iframe
            width="100%"
            height="100%"
            src={getEmbedUrl(currentTrailer?.videoUrl)}
            title="Movie Trailer"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className='rounded-lg'
          ></iframe>
        </div>
      </div>
      
      {/* Trailer Thumbnails */}
      <div className='mt-8 max-w-4xl mx-auto'>
        <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
          {dummyTrailers.map((trailer, index)=>(
            <div 
              key={trailer.image} 
              className={`relative hover:opacity-80 hover:-translate-y-1 duration-300 transition cursor-pointer ${
                currentTrailer === trailer ? 'ring-2 ring-primary' : ''
              }`} 
              onClick={()=>setCurrentTrailer(trailer)}
            >
              <div className='aspect-video relative overflow-hidden rounded-lg'>
                <img 
                  src={trailer.image} 
                  alt={`Trailer ${index + 1}`} 
                  className='w-full h-full object-cover brightness-75 hover:brightness-90 transition-all'
                />
                <PlayCircle 
                  strokeWidth={1.5} 
                  className='absolute top-1/2 left-1/2 w-8 h-8 md:w-10 md:h-10 text-white transform -translate-x-1/2 -translate-y-1/2'
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default TrailersSection
