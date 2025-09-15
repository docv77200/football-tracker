export enum PlayType {
    RUN = "RUN",
    PASS = "PASS",
    PUNT = "PUNT",
    KICK = "KICK",
    PENALTY = "PENALTY"
  }
  
  export enum Result {
    TOUCHDOWN = "TOUCHDOWN",
    EXTRAPOINT = "EXTRA POINT",
    TURNOVER = "TURNOVER",
    NEXTPLAY = "NEXTPLAY"
  }
  
  export type Play = {
    id: number;
    player: string;
    playType: PlayType;
    gain: number;
    fieldPos: number;
    isHomeTeam: boolean;
    result?: Result;
  };

  
  