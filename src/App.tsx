import { useState } from 'react';
import { CharacterSelect } from './components/CharacterSelect';
import { GameView } from './components/GameView';
import { MainMenu } from './components/MainMenu';
import { SettingsModal } from './components/SettingsModal';
import { SplashIntro } from './components/SplashIntro';
import {
  clearSaveGame,
  createDefaultSave,
  DEFAULT_SETTINGS,
  loadSaveGame,
  persistSaveGame,
} from './game/SaveSystem';
import { soundEngine } from './game/SoundEngine';
import { CharacterId, GameSettings, PersonalityTrait, SaveGameData } from './game/types';

type ScreenState = 'splash' | 'menu' | 'character_select' | 'playing';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('splash');
  const [savedData, setSavedData] = useState<SaveGameData | null>(() => loadSaveGame());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>(
    savedData?.selectedCharacter ?? 'bruno',
  );
  const [customPersonalities, setCustomPersonalities] = useState<
    Partial<Record<CharacterId, PersonalityTrait>>
  >(savedData?.customPersonalities ?? {});
  const [customGlbMap, setCustomGlbMap] = useState<Partial<Record<CharacterId, string>>>({});
  const [menuSettings, setMenuSettings] = useState<GameSettings>(
    savedData?.settings ?? DEFAULT_SETTINGS,
  );
  const [activeSessionSave, setActiveSessionSave] = useState<SaveGameData | null>(null);

  const handleStartNewGameWithCharacter = (charId: CharacterId) => {
    const fresh = createDefaultSave(charId);
    fresh.customPersonalities = customPersonalities;
    fresh.settings = { ...menuSettings };
    persistSaveGame(fresh);
    setSavedData(fresh);
    setActiveSessionSave(fresh);
    setSelectedCharacter(charId);
    setScreen('playing');
  };

  const handleContinueGame = () => {
    if (!savedData) return;
    const loaded: SaveGameData = {
      ...savedData,
      settings: { ...menuSettings },
    };
    setActiveSessionSave(loaded);
    setScreen('playing');
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setMenuSettings(next);
    soundEngine.setSettings(next.soundEnabled, next.soundVolume);
    if (savedData) {
      const updated = { ...savedData, settings: next };
      persistSaveGame(updated);
      setSavedData(updated);
    }
  };

  const handleClearSave = () => {
    clearSaveGame();
    setSavedData(null);
    setSettingsOpen(false);
  };

  return (
    <div className="relative w-full h-full bg-[#0b0f14]">
      {screen === 'splash' && <SplashIntro onComplete={() => setScreen('menu')} />}

      {screen === 'menu' && (
        <MainMenu
          existingSave={savedData}
          onNewGame={() => setScreen('character_select')}
          onContinueGame={handleContinueGame}
          onOpenCharacterSelect={() => setScreen('character_select')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'character_select' && (
        <CharacterSelect
          initialCharacter={selectedCharacter}
          customPersonalities={customPersonalities}
          customGlbMap={customGlbMap}
          onUploadGlb={(id, url) =>
            setCustomGlbMap((prev) => ({ ...prev, [id]: url }))
          }
          onUpdatePersonality={(id, trait) =>
            setCustomPersonalities((prev) => ({ ...prev, [id]: trait }))
          }
          onConfirmPlay={handleStartNewGameWithCharacter}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'playing' && activeSessionSave && (
        <GameView
          initialSave={activeSessionSave}
          customGlbMap={customGlbMap}
          onSaveChange={(s) => {
            setSavedData(s);
            setMenuSettings(s.settings);
          }}
          onExitToMenu={() => setScreen('menu')}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={menuSettings}
          hasSave={!!savedData}
          onChange={handleUpdateSettings}
          onClearSave={handleClearSave}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
