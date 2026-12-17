import { CharacterId, GameSettings, SaveGameData } from './types';

const STORAGE_KEY = 'nextech_bagunca_almoxarifado_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  mouseSensitivity: 1.0,
  soundEnabled: true,
  soundVolume: 0.55,
  forceTouchControls: false,
  cameraDistance: 5.2,
};

export function createDefaultSave(characterId: CharacterId = 'bruno'): SaveGameData {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    selectedCharacter: characterId,
    customPersonalities: {},
    playerPosition: [0, 0, 14],
    playerYaw: Math.PI,
    score: 0,
    unlockedBadges: [],
    completedMissionIds: [],
    activeMissionId: 'mission_1_torque',
    activeMissionStepIndex: 0,
    collectedItemIds: [],
    inventory: [],
    boxesDelivered: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveGame(): SaveGameData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveGameData;
    if (!parsed || typeof parsed !== 'object' || !parsed.selectedCharacter) return null;
    return {
      ...createDefaultSave(parsed.selectedCharacter),
      ...parsed,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return null;
  }
}

export function persistSaveGame(data: SaveGameData): void {
  try {
    const payload: SaveGameData = {
      ...data,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSaveGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
