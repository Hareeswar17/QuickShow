import { ChevronLeftIcon, ChevronRight } from 'lucide-react'
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const DateSelect = ({dateTime, id}) => {
    const navigate = useNavigate();
    const [selected, setSelected] = useState(null)
    const onBookHandler = ()=>{
        if(!selected){
            return toast('Please select a date')
        }
        navigate(`/movies/${id}/${selected}`)
        scrollTo(0,0)
    }
  return (
    <div id='dateSelect' className='pt-32'>
      <div className='flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 p-6 md:p-8 bg-primary/10 border border-primary/20 rounded-lg' >
        <div className='flex-1'>
          <p className='text-lg font-semibold mb-6'>Choose Date</p>
          <div className='flex items-center gap-4 text-sm' >
            <ChevronLeftIcon width={28} className='cursor-pointer hover:text-primary transition-colors'/>
            <div className='grid grid-cols-3 sm:grid-cols-4 md:flex flex-wrap gap-3' >
              {Object.keys(dateTime).map((date)=>(
                <button onClick={()=> setSelected(date)}
                  key={date} 
                  className={`flex flex-col items-center justify-center h-14 w-14 aspect-square rounded cursor-pointer ${selected === date ? "bg-primary text-white" : "border border-primary/70" }`} 
                >
                  <span className='font-semibold'>{new Date(date).getDate()}</span>
                  <span className='text-gray-400'>{new Date(date).toLocaleDateString("en-US", {month: "short"})}</span>
                </button>
              ))}
            </div>
            <ChevronRight width={28} className='cursor-pointer hover:text-primary transition-colors'/>
          </div>
        </div>
        <div className='flex-shrink-0'>
          <button onClick={onBookHandler} className='bg-primary text-white px-8 py-3 rounded-lg hover:bg-primary/90 transition-all cursor-pointer font-medium whitespace-nowrap' >
            Book Now
          </button>
        </div>
      </div>
    </div>
  )
}

export default DateSelect
