"use client";
import FootballTracker from "./football-tracker";

export default function Background() {
  const yardMarkers = ["", "<10", "<20", "<30", "<40", "50", "40>", "30>", "20>", "10>"];

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <div className="relative w-[90vw] h-[650px] bg-green-700 grid grid-cols-11 border-y-4 border-white overflow-hidden">

        {/* Yard Lines */}
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="flex flex-col justify-between items-center py-10">
            <div className="w-1 h-full bg-white"></div>
          </div>
        ))}

        {/* Yard Numbers */}
        <div className="absolute top-2 left-0 w-full grid grid-cols-11 text-white text-s font-bold z-10">
          {yardMarkers.map((label, i) => (
            <div key={i} className="text-center">
              {label}
            </div>
          ))}
        </div>
        <div className="absolute bottom-2 left-0 w-full grid grid-cols-11 text-white text-s font-bold z-10">
          {yardMarkers.map((label, i) => (
            <div key={i} className="text-center">
              {label}
            </div>
          ))}
        </div>

        {/* Endzone Labels */}
        <div className="absolute left-0 top-0 h-full w-[5%] bg-blue-900 flex items-center justify-center z-10">
          <div className="text-white text-lg font-bold transform -rotate-90">SEATTLE</div>
        </div>
        <div className="absolute right-0 top-0 h-full w-[5%] bg-blue-900 flex items-center justify-center z-10">
          <div className="text-white text-lg font-bold transform rotate-90">NEW ENGLAND</div>
        </div>

        {/* 🏈 Football Tracker Layer */}
        <FootballTracker />
      </div>
    </div>
  );
}
