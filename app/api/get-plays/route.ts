// app/api/get-plays/route.ts
import { NextResponse } from 'next/server';
import { Play, Drive } from '../../../types/espn';

export async function GET() {
  try {
    const apiUrl = process.env.ESPN_API_URL || 
      'http://site.api.espn.com/apis/site/v2/sports/football/college-football/summary?event=400934572';
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`ESPN API failed: ${response.status}`);
    }

    const data = await response.json();
    
    // Debug: Let's also grab team info from boxscore for reference
    const teams = data.boxscore?.teams || [];
    console.log('Available teams:', teams.map((t: any) => ({
      id: t.team?.id,
      location: t.team?.location,
      name: t.team?.name,
      abbreviation: t.team?.abbreviation
    })));
    
    console.log('Drives structure:', data.drives);
    console.log('First drive:', data.drives?.previous?.[0]);
    console.log('First drive plays:', data.drives?.previous?.[0]?.plays);
    
    if (!data.drives?.previous) {
      throw new Error('No drives data found in ESPN response');
    }
    
    const allDrives = data.drives.previous;

    // Type cast as Drive[]
    const drives: Drive[] = allDrives.map((drive: any, driveIndex: number): Drive => {
      if (!drive.plays || !Array.isArray(drive.plays)) {
        return [];
      }
      
      console.log(`Drive ${driveIndex + 1}: ${drive.plays.length} plays`);
      
      return drive.plays.map((play: any, playIndex: number) => 
        transformESPNPlay(play, playIndex, drive, driveIndex, teams)
      );
    });
    
    // Flatten for your component (same output as before)
    const allPlays: Play[] = drives.flat();
    
    console.log(`Total drives: ${drives.length}`);
    console.log(`Total plays extracted: ${allPlays.length}`);
    console.log('Sample plays:', allPlays.slice(0, 3));
    
    return NextResponse.json(allPlays);

  } catch (error) {
    console.error('Error fetching ESPN data:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch ESPN data', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

function transformESPNPlay(espnPlay: any, playIndex: number, drive: any, driveIndex: number, teams: any[]): Play {
  // Debug the structure of a single play AND the drive
  console.log(`Play structure for drive ${driveIndex}, play ${playIndex}:`, {
    playId: espnPlay.id,
    text: espnPlay.text,
    playTeam: espnPlay.team,
    driveTeam: drive.team, // Check if team info is in the drive instead
    statYardage: espnPlay.statYardage
  });

  // Try to get team name from multiple sources
  let teamName = 'Unknown';
  
  // Option 1: From the play itself
  if (espnPlay.team?.location) {
    teamName = espnPlay.team.location;
  }
  // Option 2: From the drive
  else if (drive.team?.location) {
    teamName = drive.team.location;
  }
  // Option 3: From the play team abbreviation
  else if (espnPlay.team?.abbreviation) {
    teamName = espnPlay.team.abbreviation;
  }
  // Option 4: From the drive team abbreviation
  else if (drive.team?.abbreviation) {
    teamName = drive.team.abbreviation;
  }
  
  console.log(`Resolved team name: ${teamName}`);

  return {
    id: `drive-${driveIndex}-play-${playIndex}`,
    player: extractPlayerName(espnPlay.text || 'Unknown play'),
    gain: espnPlay.statYardage || 0,
    playType: determinePlayType(espnPlay.type?.text || espnPlay.type || ''),
    team: teamName,
    fieldPos: calculateFieldPosition(espnPlay.start),
    result: determineResult(espnPlay, drive, playIndex)
  };
}

function calculateFieldPosition(startData: any): number {
  if (startData?.yardsToEndzone) {
    return 100 - startData.yardsToEndzone;
  }
  return 20;
}

function extractPlayerName(playText: string): string {
  const words = playText.split(' ');
  if (words.length >= 2) {
    return `${words[0]} ${words[1]}`;
  }
  return words[0] || 'Unknown';
}

function determinePlayType(espnTypeText: string): Play['playType'] {
  const typeText = espnTypeText.toLowerCase();
  
  if (typeText.includes('rush') || typeText.includes('run')) return 'RUN';
  if (typeText.includes('pass') || typeText.includes('completion') || typeText.includes('incomplete')) return 'PASS';
  if (typeText.includes('punt')) return 'PUNT';
  if (typeText.includes('field goal') || typeText.includes('extra point')) return 'KICK';
  if (typeText.includes('penalty')) return 'PENALTY';
  
  return 'RUN';
}

function determineResult(espnPlay: any, drive: any, playIndex: number): Play['result'] {
  if (playIndex === drive.plays.length - 1) {
    const driveResult = drive.result.toUpperCase();
    
    switch (driveResult) {
      case 'TD': return 'TOUCHDOWN';
      case 'FG': return 'EXTRAPOINT';
      case 'PUNT': return 'PUNT';
      case 'TURNOVER': return 'TURNOVER';
      case 'END OF HALF': return 'END_OF_HALF';
      case 'DOWNS': return 'DOWNS';
      case 'MISSED FG': return 'MISSED_FG';
      default: return 'NEXTPLAY';
    }
  }
  
  if (espnPlay.scoringPlay) {
    return 'TOUCHDOWN';
  }
  
  return 'NEXTPLAY';
}