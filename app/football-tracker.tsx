import { useState, useEffect } from "react";
import { PlayType, Result, Play } from "../app/types";

export default function FootballTracker() {
  const [plays, setPlays] = useState<Play[]>([]);
  const [fieldPos, setFieldPos] = useState<number>(20);
  const [previousDrive, setPreviousDrive] = useState<Play[]>([]);
  const [currentOffense, setCurrentOffense] = useState<boolean>(true);
  const [playQueue, setPlayQueue] = useState<Play[]>([]);
  const [playIndex, setPlayIndex] = useState<number>(0);

  // Load plays from backend API route
  useEffect(() => {
    async function fetchPlays() {
      try {
        const res = await fetch("/api/get-plays");
        const data: Play[] = await res.json();
        console.log("Loaded plays from API:", data);
        setPlayQueue(data);
      } catch (err) {
        console.error("Failed to fetch play queue", err);
      }
    }
    fetchPlays();
  }, []);

  function addPlay(play: Play) {
    const newPos = play.fieldPos + play.gain;
    setFieldPos(newPos);

    if (
      play.playType === PlayType.RUN ||
      play.playType === PlayType.PASS ||
      play.playType === PlayType.PENALTY
    ) {
      setPlays((prev) => [...prev, play]);
      console.log("Added play to current drive:", play);
    }

    // Check if drive should end
    if (
      play.result === Result.TURNOVER ||
      play.playType === PlayType.PUNT ||
      play.playType === PlayType.KICK ||
      play.result === Result.TOUCHDOWN ||
      play.result === Result.EXTRAPOINT
    ) {
      // Save current drive as the previous drive (LIFO - only keep the most recent)
      const completeDrive = [...plays, play]; // Include the final play
      setPreviousDrive(completeDrive); // Replace previous drive with this one
      setPlays([]); // Clear current plays - only show one drive at a time
      setCurrentOffense((prev) => !prev);
      setFieldPos(20);
      console.log("Drive ended, saved as previous drive and cleared display");
    }
  }

  function handleNextPlay() {
    console.log(`Play index: ${playIndex}, Queue length: ${playQueue.length}`);
    if (playIndex < playQueue.length) {
      const nextPlay = playQueue[playIndex];
      console.log("Processing next play:", nextPlay);
      addPlay(nextPlay);
      setPlayIndex((prev) => prev + 1);
    } else {
      console.log("No more plays in queue");
    }
  }

  async function handleLoadPreviousDrive() {
    // Save current drive if it has plays
    if (plays.length > 0) {
      try {
        await fetch("/api/save-drive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(plays)
        });
        console.log("Current drive saved to JSON successfully");
      } catch (err) {
        console.error("Failed to save current drive", err);
      }
    }
    
    // Load the most recent completed drive (simple LIFO)
    if (previousDrive.length > 0) {
      setPlays(previousDrive);
      console.log("Previous drive loaded:", previousDrive);
    } else {
      // If no previous drive in memory, try loading from JSON file
      try {
        const res = await fetch("/api/save-drive");
        const savedDriveData = await res.json();
        setPlays(savedDriveData);
        console.log("Drive loaded from JSON file:", savedDriveData);
      } catch (err) {
        console.error("No previous drive available", err);
      }
    }
  }

  return (
    <div className="absolute inset-0 flex flex-col z-10">
      {/* Top Control Panel */}
      <div className="flex justify-center items-center gap-4 mt-12 mb-4 px-4">
        {/* Debug Info */}
        <div className="px-3 py-1 bg-black bg-opacity-50 text-white text-xs rounded">
          <span>Plays: {plays.length} | </span>
          <span>Previous: {previousDrive.length > 0 ? 'Available' : 'None'} | </span>
          <span>Queue: {playIndex}/{playQueue.length}</span>
        </div>

        {/* Buttons */}
        <button
          onClick={handleLoadPreviousDrive}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
          disabled={previousDrive.length === 0 && plays.length === 0}
        >
          Load Previous Drive
        </button>

        <button
          onClick={handleNextPlay}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
          disabled={playIndex >= playQueue.length}
        >
          Next Play
        </button>
      </div>

      {/* Current Drive Display - Centered Vertically */}
      <div className="flex-1 flex flex-col justify-center items-center px-4">
        {plays.length > 0 && (
          <div className="relative w-full max-w-4xl">
            {/* Drive Header */}
            <div className="text-center text-white text-sm mb-2">
              Current Drive: {plays.length} play{plays.length !== 1 ? 's' : ''}
            </div>
            
            {/* Plays Display - Each play on its own row */}
            <div className="space-y-2">
              {plays.map((play, i) => {
                const isTouchdown = play.fieldPos + play.gain >= 100;
                const color = play.isHomeTeam ? "bg-blue-600" : "bg-red-600";
                const width = Math.abs(play.gain) * 8; // Increased width for better visibility
                const startPos = play.fieldPos * 6; // Starting position
                const endPos = (play.fieldPos + play.gain) * 6; // Ending position
                const isLastPlay = i === plays.length - 1;
                const showResult = isLastPlay && play.result !== Result.NEXTPLAY;

                return (
                  <div key={play.id + i} className="relative h-8 w-full">
                    {/* Play Number */}
                    <div className="absolute -left-8 top-1 text-white text-xs">
                      {i + 1}
                    </div>
                    
                    {/* Play Rectangle */}
                    <div
                      className={`absolute top-1 h-6 ${color} text-white text-xs flex items-center justify-center rounded shadow-lg`}
                      style={{ 
                        width: `${width}px`, 
                        left: `${Math.min(startPos, endPos)}px` 
                      }}
                    >
                      <span className="font-medium">
                        {play.playType.toLowerCase()} - {play.player} ({play.gain > 0 ? '+' : ''}{play.gain})
                        {showResult && ` | ${play.result}`}
                        {isTouchdown && " 🏈"}
                      </span>
                    </div>
                    
                    {/* Gain/Loss Arrow */}
                    <div 
                      className="absolute top-7 text-xs text-gray-300"
                      style={{ left: `${startPos}px` }}
                    >
                      {play.gain > 0 ? '→' : '←'} {Math.abs(play.gain)} yards
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        
        {/* No plays message */}
        {plays.length === 0 && (
          <div className="text-white text-center">
            <div className="text-lg mb-2">No current drive</div>
            <div className="text-sm text-gray-300">
              Click "Next Play" to start a new drive or "Load Previous Drive" to view the last completed drive
            </div>
          </div>
        )}
      </div>
    </div>
  );
}