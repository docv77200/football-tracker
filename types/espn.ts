// types/espn.ts

// Minimal ESPN interfaces - only what we actually need
export interface ESPNTeam {
  location: string; // "Army", "Navy", etc.
}

export interface ESPNPlay {
  id: string;
  type: {
    text: string;
  };
  text: string;
  team: ESPNTeam;
  start: {
    yardsToEndzone: number;
  };
  statYardage: number;
  scoringPlay: boolean;
}

export interface ESPNDrive {
  id: string;
  team: ESPNTeam;
  result: string;
  plays: ESPNPlay[];
}

// Our simplified internal types
export interface Play {
  id: string;
  player: string;
  gain: number;
  playType: 'RUN' | 'PASS' | 'PUNT' | 'KICK' | 'PENALTY';
  team: string; // Just "Army" or "Navy"
  fieldPos: number;
  result: 'NEXTPLAY' | 'TOUCHDOWN' | 'TURNOVER' | 'EXTRAPOINT' | 'PUNT' | 'END_OF_HALF' | 'DOWNS' | 'MISSED_FG';
}

export type Drive = Play[];