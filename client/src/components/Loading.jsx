import React, { useEffect } from "react";
import { Film } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

const Loading = () => {
  const { nextUrl } = useParams()
  const navigate = useNavigate()

  useEffect(()=>{
    if(nextUrl){
      setTimeout(()=>{
        navigate('/' + nextUrl)
      },8000)
    }
  },[])
  return (
    <div className="flex flex-col items-center justify-center gap-4 h-[80vh]">
      <div className="relative">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-zinc-800 border-t-primary"></div>
        <Film className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-zinc-600" />
      </div>
      <p className="text-sm text-zinc-400 animate-pulse">Loading...</p>
    </div>
  );
};

export default Loading;
