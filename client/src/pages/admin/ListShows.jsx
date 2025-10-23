import React, { useState } from 'react'
import { dummyShowsData } from '../../assets/assets'
const ListShows = () => {
  const currency = import.meta.env.VITE_CURRENCY
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  return (
    <div>
      
    </div>
  )
}

export default ListShows
