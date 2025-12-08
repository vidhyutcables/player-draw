export interface PlayerCard {
  id: string;
  url: string;
  name: string; // Derived from filename
}

export enum AppStage {
  SETUP = 'SETUP',
  SHUFFLING = 'SHUFFLING',
  REVEALING = 'REVEALING',
  COMPLETED = 'COMPLETED'
}

export interface DrawSettings {
  count: number;
  allowDuplicates: boolean;
}