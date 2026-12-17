import { Award } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/GameEngine';
import { MISSIONS } from '../game/missions';
import { persistSaveGame } from '../game/SaveSystem';
import { ActiveDialogue, CharacterId, GameSettings, HudSnapshot, SaveGameData } from '../game/types';
import { GameHUD } from './GameHUD';
import {
  ComputerModal,
  DialogueModal,
  InventoryModal,
  MapModal,
  MissionsModal,
  PauseModal,
} from './GameModals';
import { SettingsModal } from './SettingsModal';
import { TouchControls } from './TouchControls';

interface GameViewProps {
  initialSave: SaveGameData;
  customGlbMap: Partial<Record<CharacterId, string>>;
  onSaveChange: (save: SaveGameData) => void;
  onExitToMenu: () => void;
}

export function GameView({
  initialSave,
  customGlbMap,
  onSaveChange,
  onExitToMenu,
}: GameViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveGameData>(initialSave);
  const [hud, setHud] = useState<HudSnapshot>({
    characterName: '',
    characterRole: '',
    currentZone: 'Armazenamento',
    score: initialSave.score,
    isRunning: false,
    carriedItem: null,
    nearbyPrompt: null,
    activeMission: null,
    completedMissionsCount: initialSave.completedMissionIds.length,
    totalMissionsCount: MISSIONS.length,
    playerPos: { x: initialSave.playerPosition[0], z: initialSave.playerPosition[2], yaw: initialSave.playerYaw },
    npcsPos: [],
    missionTargetPos: null,
  });

  const [paused, setPaused] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showComputer, setShowComputer] = useState(false);
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);
  const [toast, setToast] = useState<{ msg: string; variant: 'info' | 'success' | 'warning' } | null>(null);
  const [missionBanner, setMissionBanner] = useState<{
    title: string;
    badge: string;
    points: number;
  } | null>(null);

  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(touch);
  }, []);

  const toastTimer = useRef<number>(0);
  const bannerTimer = useRef<number>(0);

  const showToast = (msg: string, variant: 'info' | 'success' | 'warning' = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, variant });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new GameEngine(
      container,
      initialSave,
      {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onDialogueOpen: (dlg) => setDialogue(dlg),
        onComputerOpen: (open) => setShowComputer(open),
        onToast: showToast,
        onMissionComplete: (title, badge, points) => {
          clearTimeout(bannerTimer.current);
          setMissionBanner({ title, badge, points });
          bannerTimer.current = window.setTimeout(() => setMissionBanner(null), 4600);
        },
        onPauseToggle: () => {
          setPaused((prev) => {
            const next = !prev;
            engineRef.current?.setPaused(next);
            return next;
          });
        },
        onMapToggle: () => {
          setShowMap((prev) => {
            const next = !prev;
            engineRef.current?.setPaused(next);
            return next;
          });
        },
        onInventoryToggle: () => {
          setShowInventory((prev) => {
            const next = !prev;
            engineRef.current?.setPaused(next);
            return next;
          });
        },
        onSaveChanged: (updated) => {
          setSave(updated);
          onSaveChange(updated);
        },
      },
      customGlbMap,
    );

    engineRef.current = engine;
    showToast('Turno iniciado! Use WASD + Mouse (ou joystick) e E para interagir.', 'info');

    return () => {
      clearTimeout(toastTimer.current);
      clearTimeout(bannerTimer.current);
      engine.saveProgress();
      engine.dispose();
      engineRef.current = null;
    };
    // Mount WebGL scene once per session launch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resumeGame = () => {
    setPaused(false);
    setShowMissions(false);
    setShowInventory(false);
    setShowMap(false);
    setShowSettings(false);
    setShowComputer(false);
    engineRef.current?.setPaused(false);
  };

  const handleSettingsChange = (nextSettings: GameSettings) => {
    const nextSave: SaveGameData = { ...save, settings: nextSettings };
    setSave(nextSave);
    persistSaveGame(nextSave);
    onSaveChange(nextSave);
    engineRef.current?.applySettings(nextSave);
  };

  const handleAdvanceDialogue = () => {
    if (!dialogue) return;
    if (dialogue.currentLine + 1 < dialogue.lines.length) {
      setDialogue({ ...dialogue, currentLine: dialogue.currentLine + 1 });
    } else if (dialogue.onFinish) {
      dialogue.onFinish();
    } else {
      engineRef.current?.closeDialogue();
    }
  };

  const handleDialogueChoice = (idx: number) => {
    if (!dialogue || !dialogue.choices) return;
    const choice = dialogue.choices[idx];
    setDialogue({
      ...dialogue,
      lines: [choice.response],
      currentLine: 0,
      choices: undefined,
    });
  };

  const anyModalOpen =
    paused || showMissions || showInventory || showMap || showSettings || showComputer || !!dialogue;
  const showTouch = (isTouchDevice || save.settings.forceTouchControls) && !anyModalOpen;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0f14]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Game HUD */}
      {!anyModalOpen && (
        <GameHUD
          hud={hud}
          onOpenPause={() => {
            setPaused(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenMap={() => {
            setShowMap(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenInventory={() => {
            setShowInventory(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenMissions={() => {
            setShowMissions(true);
            engineRef.current?.setPaused(true);
          }}
        />
      )}

      {/* Mobile Touch Controls */}
      {showTouch && (
        <TouchControls
          input={engineRef.current?.input ?? null}
          hasNearbyPrompt={!!hud.nearbyPrompt}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#0e141f] border border-emerald-500/40 text-xs sm:text-sm font-medium text-white shadow-xl">
          {toast.msg}
        </div>
      )}

      {/* Mission Complete Banner */}
      {missionBanner && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-emerald-500 text-slate-950 shadow-2xl">
          <Award className="w-6 h-6 shrink-0" />
          <div>
            <p className="font-display font-bold text-sm uppercase">
              Missão Concluída: {missionBanner.title}
            </p>
            <p className="text-xs font-semibold">
              +{missionBanner.points} pontos · Medalha: {missionBanner.badge}
            </p>
          </div>
        </div>
      )}

      {/* Dialogue Modal */}
      {dialogue && (
        <DialogueModal
          dialogue={dialogue}
          onAdvance={handleAdvanceDialogue}
          onSelectChoice={handleDialogueChoice}
        />
      )}

      {/* Pause Menu */}
      {paused && !showMissions && !showInventory && !showMap && !showSettings && (
        <PauseModal
          onResume={resumeGame}
          onSaveNow={() => {
            engineRef.current?.saveProgress();
            showToast('Progresso salvo localmente!', 'success');
          }}
          onOpenMissions={() => setShowMissions(true)}
          onOpenInventory={() => setShowInventory(true)}
          onOpenSettings={() => setShowSettings(true)}
          onQuitToMenu={() => {
            engineRef.current?.saveProgress();
            onExitToMenu();
          }}
        />
      )}

      {/* Missions Modal */}
      {showMissions && (
        <MissionsModal
          save={save}
          onSelectMission={(id) => engineRef.current?.selectMission(id)}
          onClose={() => {
            setShowMissions(false);
            if (!paused) engineRef.current?.setPaused(false);
          }}
        />
      )}

      {/* Inventory Modal */}
      {showInventory && (
        <InventoryModal
          inventory={save.inventory}
          badges={save.unlockedBadges}
          score={save.score}
          onClose={() => {
            setShowInventory(false);
            if (!paused) engineRef.current?.setPaused(false);
          }}
        />
      )}

      {/* Map Modal */}
      {showMap && (
        <MapModal
          hud={hud}
          onClose={() => {
            setShowMap(false);
            if (!paused) engineRef.current?.setPaused(false);
          }}
        />
      )}

      {/* Office Computer Terminal */}
      {showComputer && (
        <ComputerModal
          onClose={() => {
            setShowComputer(false);
            engineRef.current?.setPaused(false);
          }}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={save.settings}
          hasSave={false}
          onChange={handleSettingsChange}
          onClearSave={() => {}}
          onClose={() => {
            setShowSettings(false);
            if (!paused) engineRef.current?.setPaused(false);
          }}
        />
      )}
    </div>
  );
}
