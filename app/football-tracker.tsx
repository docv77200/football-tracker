import { useState, useEffect } from "react";
import { PlayType, Result, Play } from "../app/types";

export default function FootballTracker() {
  const [currentDrivePlays, setCurrentDrivePlays] = useState<Play[]>([]);
  const [previousDriveDisplay, setPreviousDriveDisplay] = useState<Play[]>([]);
  const [fieldPos, setFieldPos] = useState<number>(20);
  const [previousDrive, setPreviousDrive] = useState<Play[]>([]);
  const [currentOffense, setCurrentOffense] = useState<boolean>(true);
  const [playQueue, setPlayQueue] = useState<Play[]>([]);
  const [playIndex, setPlayIndex] = useState<number>(0);
  const [isShowingPreviousDrive, setIsShowingPreviousDrive] = useState<boolean>(false);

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
      setCurrentDrivePlays((prev) => [...prev, play]);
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
      const completeDrive = [...currentDrivePlays, play]; // Include the final play
      setPreviousDrive(completeDrive); // Replace previous drive with this one
      setCurrentDrivePlays([]); // Clear current drive plays
      setCurrentOffense((prev) => !prev);
      setFieldPos(20);
      setIsShowingPreviousDrive(false);
      setPreviousDriveDisplay([]);
      console.log("Drive ended, saved as previous drive and cleared display");
    }
  }

  function handleNextPlay() {
    console.log(`Play index: ${playIndex}, Queue length: ${playQueue.length}`);
    
    // If we're showing a previous drive, clear ONLY the previous drive display
    if (isShowingPreviousDrive) {
      setPreviousDriveDisplay([]);
      setIsShowingPreviousDrive(false);
      console.log("Cleared previous drive display, keeping current drive");
    }
    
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
    if (currentDrivePlays.length > 0) {
      try {
        await fetch("/api/save-drive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentDrivePlays)
        });
        console.log("Current drive saved to JSON successfully");
      } catch (err) {
        console.error("Failed to save current drive", err);
      }
    }
    
    // Load the most recent completed drive (simple LIFO)
    if (previousDrive.length > 0) {
      setPreviousDriveDisplay(previousDrive);
      setIsShowingPreviousDrive(true);
      console.log("Previous drive loaded:", previousDrive);
    } else {
      // If no previous drive in memory, try loading from JSON file
      try {
        const res = await fetch("/api/save-drive");
        const savedDriveData = await res.json();
        setPreviousDriveDisplay(savedDriveData);
        setIsShowingPreviousDrive(true);
        console.log("Drive loaded from JSON file:", savedDriveData);
      } catch (err) {
        console.error("No previous drive available", err);
      }
    }
  }

  // Helper function to calculate field position based on possession
  function getDisplayPosition(play: Play, driveOffense: boolean) {
    // Home team always goes left-to-right (0 to 100)
    // Away team always goes right-to-left (100 to 0)
    
    if (play.isHomeTeam) {
      // Home team play - always left to right
      return { fieldPos: play.fieldPos, gain: play.gain };
    } else {
      // Away team play - flip the field so they go right to left
      const flippedStartPos = 100 - play.fieldPos;
      const flippedGain = -play.gain; // Reverse gain direction
      return { fieldPos: flippedStartPos, gain: flippedGain };
    }
  }

  // Define type for display plays
  interface DisplayPlay extends Play {
    displayFieldPos: number;
    displayGain: number;
    isPrevious: boolean;
    displayIndex: number;
  }

  // Combine and sort all plays for display
  const allDisplayPlays: DisplayPlay[] = [];
  
  // Add previous drive plays if showing
  if (isShowingPreviousDrive && previousDriveDisplay.length > 0) {
    previousDriveDisplay.forEach((play, i) => {
      const displayPos = getDisplayPosition(play, play.isHomeTeam);
      allDisplayPlays.push({
        ...play,
        displayFieldPos: displayPos.fieldPos,
        displayGain: displayPos.gain,
        isPrevious: true,
        displayIndex: i
      });
    });
  }
  
  // Add current drive plays
  if (currentDrivePlays.length > 0) {
    currentDrivePlays.forEach((play, i) => {
      const displayPos = getDisplayPosition(play, play.isHomeTeam);
      allDisplayPlays.push({
        ...play,
        displayFieldPos: displayPos.fieldPos,
        displayGain: displayPos.gain,
        isPrevious: false,
        displayIndex: i
      });
    });
  }

  return (
    <div className="absolute inset-0 flex flex-col z-10">
      {/* Top Control Panel */}
      <div className="flex justify-center items-center gap-4 mt-12 mb-4 px-4">
        {/* Debug Info */}
        <div className="px-3 py-1 bg-black bg-opacity-50 text-white text-xs rounded">
          <span>Current: {currentDrivePlays.length} | </span>
          <span>Previous: {previousDrive.length > 0 ? 'Available' : 'None'} | </span>
          <span>Queue: {playIndex}/{playQueue.length} | </span>
          <span>Mode: {isShowingPreviousDrive ? 'Both' : 'Live'} | </span>
          <span>Offense: {currentOffense ? 'Home' : 'Away'}</span>
        </div>

        {/* Buttons */}
        <button
          onClick={handleLoadPreviousDrive}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
          disabled={previousDrive.length === 0 && currentDrivePlays.length === 0}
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
        {allDisplayPlays.length > 0 && (
          <div className="relative w-full max-w-4xl">
            {/* Drive Headers */}
            <div className="text-center text-white text-sm mb-2 space-y-1">
              {isShowingPreviousDrive && previousDriveDisplay.length > 0 && (
                <div className="text-gray-400">
                  Previous Drive: {previousDriveDisplay.length} play{previousDriveDisplay.length !== 1 ? 's' : ''}
                </div>
              )}
              {currentDrivePlays.length > 0 && (
                <div>
                  Current Drive: {currentDrivePlays.length} play{currentDrivePlays.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
            
            {/* Plays Display - Each play on its own row */}
            <div className="space-y-2">
              {allDisplayPlays.map((play, i) => {
                const isTouchdown = play.displayFieldPos + play.displayGain >= 100;
                const baseColor = play.isHomeTeam ? "bg-blue-600" : "bg-red-600";
                const color = play.isPrevious ? 
                  (play.isHomeTeam ? "bg-blue-400 opacity-70" : "bg-red-400 opacity-70") : 
                  baseColor;
                
                // Your field uses grid-cols-11: 90vw ÷ 11 columns = 8.18vw per column
                // Playing field = 9 middle columns = 9 × 8.18vw = 73.64vw for 100 yards
                // So each yard = 73.64vw ÷ 100 = 0.7364vw
                const vwPerYard = 0.7364; // viewport width per yard
                const endzoneWidth = 8.18; // 1 column width = 8.18vw
                
                const width = Math.abs(play.displayGain) * vwPerYard;
                const startPos = endzoneWidth + (play.displayFieldPos * vwPerYard);
                const endPos = endzoneWidth + ((play.displayFieldPos + play.displayGain) * vwPerYard);
                
                // Show result only on the last play of each drive
                const isLastPlayOfDrive = play.isPrevious ? 
                  (play.displayIndex === previousDriveDisplay.length - 1) :
                  (play.displayIndex === currentDrivePlays.length - 1);
                const showResult = isLastPlayOfDrive && play.result !== Result.NEXTPLAY;

                return (
                  <div key={`${play.isPrevious ? 'prev' : 'curr'}-${play.id}-${i}`} className="relative h-8 w-full">
                    {/* Play Number */}
                    <div className="absolute -left-8 top-1 text-white text-xs">
                      {play.isPrevious ? `P${play.displayIndex + 1}` : play.displayIndex + 1}
                    </div>
                    
                    {/* Play Rectangle */}
                    <div
                      className={`absolute top-1 h-6 ${color} text-white text-xs flex items-center justify-center rounded shadow-lg`}
                      style={{ 
                        width: `${width}vw`, 
                        left: `${Math.min(startPos, endPos)}vw` 
                      }}
                    >
                      <span className="font-medium">
                        {play.playType.toLowerCase()} - {play.player} ({play.displayGain > 0 ? '+' : ''}{play.displayGain})
                        {showResult && ` | ${play.result}`}
                        {isTouchdown && " 🏈"}
                      </span>
                    </div>
                    
                    {/* Gain/Loss Arrow */}
                    <div 
                      className="absolute top-7 text-xs text-gray-300"
                      style={{ left: `${startPos}vw` }}
                    >
                      {play.displayGain > 0 ? '→' : '←'} {Math.abs(play.displayGain)} yards
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        
        {/* No plays message */}
        {allDisplayPlays.length === 0 && (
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