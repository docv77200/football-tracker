import { useState, useEffect } from "react";
import { Play } from "../types/espn";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider
} from "@/components/ui/tooltip";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";



export default function FootballTracker() {
  
  const [currentDrive, setCurrentDrive] = useState<Play[]>([]);
  const [previousDrive, setPreviousDrive] = useState<Play[]>([]);
  const [previousDriveDisplay, setPreviousDriveDisplay] = useState<Play[]>([]);
  const [playQueue, setPlayQueue] = useState<Play[]>([]);
  const [playIndex, setPlayIndex] = useState<number>(0);
  const [shouldFlipDirection, setShouldFlipDirection] = useState<boolean>(false);
  
  // Loading and error states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load plays with comprehensive error handling
  useEffect(() => {
    async function fetchPlays() {
      try {
        setIsLoading(true);
        setError(null);
        
        const response = await fetch("/api/get-plays");
        
        if (!response.ok) {
          throw new Error(`Failed to load plays: ${response.status} ${response.statusText}`);
        }
        
        const data: Play[] = await response.json();
        
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("No valid play data received from API");
        }
        
        setPlayQueue(data);
        console.log(`Successfully loaded ${data.length} plays from ESPN`);
        
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        setError(errorMessage);
        console.error("Failed to fetch play queue:", errorMessage);
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchPlays();
  }, []);

  function addPlay(play: Play) {
    try {
      // Add play to current drive first
      if (play.playType === 'RUN' || play.playType === 'PASS' || play.playType === 'PENALTY') {
        setCurrentDrive(prev => [...prev, play]);
        console.log("Added play to current drive:", play);
      }
      
      // Check for possession change on the FIRST play of a new drive
      if (currentDrive.length === 0 && previousDrive.length > 0) {
        const lastTeam = previousDrive[previousDrive.length - 1].team;
        const currentTeam = play.team;
        
        if (lastTeam !== currentTeam) {
          console.log(`Possession changed from ${lastTeam} to ${currentTeam} - flipping direction`);
          setShouldFlipDirection(prev => !prev);
        }
      }
      
      // Check if drive ends due to game rules
      if (
        play.result === 'TURNOVER' ||
        play.result === 'PUNT' ||
        play.result === 'TOUCHDOWN' ||
        play.result === 'EXTRAPOINT' ||
        play.result === 'END_OF_HALF' ||
        play.result === 'DOWNS' ||
        play.result === 'MISSED_FG'
      ) {
        const completedDrive = [...currentDrive, play];
        setPreviousDrive(completedDrive);
        setCurrentDrive([]);
        console.log(`Drive ended with result: ${play.result}`);
      }
      
    } catch (err) {
      console.error("Error processing play:", err);
      setError("Failed to process play data");
    }
  }
  function handleNextPlay() {
    try {
      // Clear any previous drive display when progressing forward
      if (previousDriveDisplay.length > 0) {
        setPreviousDriveDisplay([]);
        console.log("Cleared previous drive display");
      }
      
      if (playIndex >= playQueue.length) {
        console.log("No more plays in queue");
        return;
      }
      
      const nextPlay = playQueue[playIndex];
      console.log("Processing next play:", nextPlay);
      
      addPlay(nextPlay);
      setPlayIndex(prev => prev + 1);
      
    } catch (err) {
      console.error("Error in handleNextPlay:", err);
      setError("Failed to process next play");
    }
  }

  async function handleLoadPreviousDrive() {
    try {
      // Save current drive if it exists
      if (currentDrive.length > 0) {
        await fetch("/api/save-drive", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentDrive)
        });
        console.log("Current drive saved successfully");
      }
      
      // Load previous drive
      if (previousDrive.length > 0) {
        setPreviousDriveDisplay([...previousDrive]);
        console.log("Previous drive loaded from memory:", previousDrive);
      } else {
        // Fallback to saved file
        try {
          const response = await fetch("/api/save-drive");
          if (response.ok) {
            const savedData = await response.json();
            setPreviousDriveDisplay(savedData);
            console.log("Previous drive loaded from file:", savedData);
          } else {
            throw new Error("No saved drive data available");
          }
        } catch (fileErr) {
          console.warn("No previous drive available:", fileErr);
          setError("No previous drive data found");
        }
      }
      
    } catch (err) {
      console.error("Error loading previous drive:", err);
      setError("Failed to load previous drive");
    }
  }

  
  // Helper function to calculate display positions with direction flipping
function getDisplayPosition(play: Play) {
  return {
    fieldPos: shouldFlipDirection ? 100 - play.fieldPos : play.fieldPos,
    gain: shouldFlipDirection ? -play.gain : play.gain
  };
}

  // Loading state
  if (isLoading) {
    return (
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div className="text-white text-lg animate-pulse">Loading ESPN data...</div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div className="text-red-400 text-center">
          <div className="text-lg mb-2">Error</div>
          <div className="text-sm mb-4">{error}</div>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Combine drives for display using conditional logic instead of boolean state
  const allDisplayPlays = [
    ...previousDriveDisplay.map((play, i) => ({
      ...play,
      ...getDisplayPosition(play), // Uses current direction state
      isPrevious: true,
      displayIndex: i
    })),
    ...currentDrive.map((play, i) => ({
      ...play,
      ...getDisplayPosition(play), // Uses current direction state
      isPrevious: false,
      displayIndex: i
    }))
  ];

  return (
    <div className="absolute inset-0 flex flex-col z-10">
      {/* Control Panel */}
      <div className="flex justify-center items-center gap-4 mt-12 mb-4 px-4">
        
        <div className="px-3 py-1 bg-black bg-opacity-50 text-white text-xs rounded">
          <span>Current: {currentDrive.length} | </span>
          <span>Previous: {previousDrive.length > 0 ? 'Available' : 'None'} | </span>
          <span>Queue: {playIndex}/{playQueue.length} | </span>
          <span>Display: {previousDriveDisplay.length > 0 ? 'Both' : 'Live'}</span>
        </div>

        <button
          onClick={handleLoadPreviousDrive}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm disabled:opacity-50"
          disabled={previousDrive.length === 0 && currentDrive.length === 0}
        >
          Load Previous Drive
        </button>

        <button
          onClick={handleNextPlay}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm disabled:opacity-50"
          disabled={playIndex >= playQueue.length}
        >
          Next Play ({playIndex + 1}/{playQueue.length})
        </button>
      </div>

      {/* Drive Display - Tailwind responsive container */}
      <div className="flex-1 flex flex-col justify-center items-center px-2 sm:px-4 lg:px-6">
        {allDisplayPlays.length > 0 ? (
          <div className="relative w-full max-w-4xl lg:max-w-6xl xl:max-w-7xl">
            
            {/* Drive Headers - Tailwind responsive text */}
            <div className="text-center text-white text-sm lg:text-base mb-4 space-y-1">
              {previousDriveDisplay.length > 0 && (
                <div className="text-gray-400">
                  Previous Drive: {previousDriveDisplay.length} plays
                </div>
              )}
              {currentDrive.length > 0 && (
                <div>
                  Current Drive: {currentDrive.length} plays
                </div>
              )}
            </div>
            
            {/* Play Visualization - Tailwind responsive spacing */}
            <div className="space-y-2 sm:space-y-3">
              {allDisplayPlays.map((play, i) => {
                const isTouchdown = play.fieldPos + play.gain >= 100;
                
                // Team-based coloring - you can customize these colors
                const getTeamColor = (team: string, isPrevious: boolean) => {
                  const baseColors: Record<string, string> = {
                    'Army': isPrevious ? 'bg-yellow-500 opacity-70' : 'bg-yellow-600',
                    'Navy': isPrevious ? 'bg-blue-500 opacity-70' : 'bg-blue-600',
                    'default': isPrevious ? 'bg-gray-500 opacity-70' : 'bg-gray-600'
                  };
                  return baseColors[team] || baseColors.default;
                };
                
                const color = getTeamColor(play.team, play.isPrevious);
                
                // Field positioning calculations - responsive using Tailwind breakpoints
                const getResponsiveWidth = (gain: number) => {
                  const absGain = Math.abs(gain);
                  // Use different scaling for different screen sizes
                  if (window.innerWidth >= 1024) { // lg breakpoint
                    return `${absGain * 0.8}vw`; // Larger screens
                  } else if (window.innerWidth >= 768) { // md breakpoint
                    return `${absGain * 0.9}vw`; // Medium screens
                  } else {
                    return `${absGain * 1.1}vw`; // Small screens
                  }
                };

                const getResponsiveStartPosition = (fieldPos: number) => {
                  const endzoneOffset = window.innerWidth >= 1024 ? 8 : window.innerWidth >= 768 ? 9 : 10;
                  return `${endzoneOffset + (fieldPos * (window.innerWidth >= 1024 ? 0.72 : window.innerWidth >= 768 ? 0.8 : 0.9))}vw`;
                };

                const playWidth = getResponsiveWidth(play.gain);
                const startPosition = getResponsiveStartPosition(play.fieldPos);
                const endPosition = getResponsiveStartPosition(play.fieldPos + play.gain);
                
                // Show result on last play of each drive
                const isLastPlay = play.isPrevious ? 
                  (play.displayIndex === previousDriveDisplay.length - 1) :
                  (play.displayIndex === currentDrive.length - 1);
                const showResult = isLastPlay && play.result !== 'NEXTPLAY';

                return (
                  <div key={`${play.isPrevious ? 'prev' : 'curr'}-${play.id}-${i}`} className="relative h-10 w-full">
                    
                    {/* Play Number - Tailwind responsive positioning */}
                    <div className="absolute -left-8 lg:-left-10 top-2 text-white text-xs sm:text-sm font-medium">
                      {play.isPrevious ? `P${play.displayIndex + 1}` : play.displayIndex + 1}
                    </div>
                    
                    <Tooltip>
  <TooltipTrigger asChild>
    <div
      className={`absolute top-1 h-6 sm:h-7 lg:h-8 ${color} text-white flex items-center justify-center rounded-lg shadow-lg cursor-pointer hover:opacity-90`}
      style={{ 
        width: playWidth, 
        left: play.gain >= 0 ? startPosition : endPosition
      }}
    >
      <span className="font-medium text-xs sm:text-sm px-1 sm:px-2 truncate">
        {play.playType.toLowerCase()}
      </span>
    </div>
  </TooltipTrigger>
  <TooltipContent className="bg-gray-800 text-white border-gray-700">
    <div className="space-y-2 text-xs">
      <p><strong>Player:</strong> {play.player}</p>
      <p><strong>Type:</strong> {play.playType}</p>
      <p><strong>Gain:</strong> {play.gain > 0 ? '+' : ''}{play.gain} yards</p>
      <p><strong>Team:</strong> {play.team}</p>
      {showResult && <p><strong>Result:</strong> {play.result}</p>}
      {isTouchdown && <p className="text-yellow-400">TOUCHDOWN!</p>}
      
      {/* Dialog Integration */}
      <Dialog>
        <DialogTrigger asChild>
          <button className="mt-2 w-full px-2 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-white text-xs font-medium transition-colors">
            View Play Breakdown →
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Play Analysis: {play.playType} by {play.player}
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              {play.team} • {play.gain > 0 ? '+' : ''}{play.gain} yards • Field Position: {play.fieldPos}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
            {/* Left side: Animation placeholder */}
            <div className="border-2 border-gray-300 rounded-lg p-6 bg-gray-50 flex items-center justify-center min-h-[400px]">
              <div className="text-center text-gray-500">
                <div className="text-6xl mb-4">🏈</div>
                <p className="text-lg font-semibold">Animation Component</p>
                <p className="text-sm mt-2">Will be integrated here</p>
                <div className="mt-4 text-xs bg-white p-3 rounded">
                  <p><strong>Play Type:</strong> {play.playType}</p>
                  <p><strong>Player:</strong> {play.player}</p>
                  <p><strong>Gain:</strong> {play.gain} yards</p>
                </div>
              </div>
            </div>
            
            {/* Right side: AI Description placeholder */}
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                  <span>📊</span> Play Breakdown
                </h3>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-gray-700 leading-relaxed">
                    <em>AI-generated analysis will appear here...</em>
                  </p>
                  <p className="text-xs text-gray-500 mt-3">
                    This section will be populated by your AI model API
                  </p>
                </div>
              </div>
              
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-sm mb-3">Play Details</h4>
                <div className="space-y-2 text-xs text-gray-600">
                  <div className="flex justify-between">
                    <span className="font-medium">Play Type:</span>
                    <span>{play.playType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Ball Carrier:</span>
                    <span>{play.player}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Yards Gained:</span>
                    <span className={play.gain > 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                      {play.gain > 0 ? '+' : ''}{play.gain}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Team:</span>
                    <span>{play.team}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Field Position:</span>
                    <span>{play.fieldPos} yard line</span>
                  </div>
                  {showResult && (
                    <div className="flex justify-between pt-2 border-t">
                      <span className="font-medium">Result:</span>
                      <span className="font-semibold text-blue-600">{play.result}</span>
                    </div>
                  )}
                  {isTouchdown && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-300 rounded text-center">
                      <span className="text-yellow-600 font-bold">🏈 TOUCHDOWN!</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  </TooltipContent>
</Tooltip>
                    
                    {/* Yard indicator - Tailwind responsive */}
                    <div 
                      className="absolute top-8 sm:top-9 text-xs text-gray-400"
                      style={{ left: startPosition }}
                    >
                      {play.gain > 0 ? '→' : '←'} {Math.abs(play.gain)} yds
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="text-white text-center">
            <div className="text-xl mb-4">No active drives</div>
            <div className="text-sm text-gray-300">
              Click "Next Play" to start with live ESPN data
            </div>
          </div>
        )}
      </div>
    </div>
  );
}