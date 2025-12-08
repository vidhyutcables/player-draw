import { PlayerCard, AppStage } from '../types';

export interface GameState {
  pool: PlayerCard[];
  queue: PlayerCard[];
  history: PlayerCard[];
  currentCard: PlayerCard | null;
  stage: AppStage;
  timestamp: number;
}

// Helper: Convert Blob URL to Base64 string for saving
const blobUrlToBase64 = async (url: string): Promise<string> => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.error("Error converting blob to base64", e);
    return "";
  }
};

// Helper: Convert Base64 string back to Blob URL for loading
const base64ToBlobUrl = async (base64: string): Promise<string> => {
  try {
    const res = await fetch(base64);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch (e) {
    console.error("Error converting base64 to blob", e);
    return "";
  }
};

export const saveGame = async (
  pool: PlayerCard[],
  queue: PlayerCard[],
  history: PlayerCard[],
  currentCard: PlayerCard | null,
  stage: AppStage
) => {
  // 1. Convert all Blob URLs in the state to Base64 strings
  const processCards = async (cards: PlayerCard[]) => {
    return Promise.all(cards.map(async (c) => ({
      ...c,
      url: await blobUrlToBase64(c.url)
    })));
  };

  const state: GameState = {
    pool: await processCards(pool),
    queue: await processCards(queue),
    history: await processCards(history),
    currentCard: currentCard ? (await processCards([currentCard]))[0] : null,
    stage,
    timestamp: Date.now()
  };

  // 2. Create a downloadable JSON file
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `acl5-auction-backup-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const loadGame = async (file: File): Promise<Omit<GameState, 'timestamp'>> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target?.result as string) as GameState;
        
        // 1. Convert Base64 strings back to Blob URLs
        const restoreCards = async (cards: PlayerCard[]) => {
          return Promise.all(cards.map(async (c) => ({
            ...c,
            url: await base64ToBlobUrl(c.url)
          })));
        };

        const restoredState = {
          pool: await restoreCards(json.pool),
          queue: await restoreCards(json.queue),
          history: await restoreCards(json.history),
          currentCard: json.currentCard ? (await restoreCards([json.currentCard]))[0] : null,
          stage: json.stage
        };

        resolve(restoredState);
      } catch (err) {
        reject(new Error("Failed to parse backup file"));
      }
    };
    reader.readAsText(file);
  });
};