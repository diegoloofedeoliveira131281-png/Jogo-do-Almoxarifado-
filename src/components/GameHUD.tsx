import { Backpack, Map as MapIcon, Pause, Target } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  onOpenPause: () => void;
  onOpenMap: () => void;
  onOpenInventory: () => void;
  onOpenMissions: () => void;
}

export function GameHUD({
  hud,
  onOpenPause,
  onOpenMap,
  onOpenInventory,
  onOpenMissions,
}: GameHUDProps) {
  // Map world bounds X[-32..32], Z[-20..46] into 112x112 radar
  const toRadar = (x: number, z: number) => {
    const px = ((x + 32) / 64) * 100;
    const py = ((z + 20) / 66) * 100;
    return {
      left: `${Math.max(4, Math.min(96, px))}%`,
      top: `${Math.max(4, Math.min(96, py))}%`,
    };
  };

  const playerRadar = toRadar(hud.playerPos.x, hud.playerPos.z);
  const targetRadar = hud.missionTargetPos
    ? toRadar(hud.missionTargetPos.x, hud.missionTargetPos.z)
    : null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none p-4 sm:p-5 flex flex-col justify-between">
      {/* Top Row: Character Info (Left) & Mini-map + Toolbar (Right) */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Player Badge & Current Warehouse Zone */}
        <div className="pointer-events-auto rounded-xl bg-[#0c121b]/90 border border-slate-700/80 px-4 py-2.5 max-w-xs">
          <div className="flex items-center gap-3">
            <div>
              <p className="font-display text-base font-bold text-white leading-tight">
                {hud.characterName}
              </p>
              <p className="text-xs text-emerald-400">{hud.currentZone}</p>
            </div>
            <div className="pl-3 border-l border-slate-700 text-right">
              <p className="text-[11px] text-slate-400">Pontos</p>
              <p className="font-mono-num text-sm font-bold text-amber-400">{hud.score}</p>
            </div>
          </div>

          {hud.carriedItem && (
            <div className="mt-2 pt-2 border-t border-slate-800 text-xs text-amber-300 font-medium">
              Carregando: {hud.carriedItem.name}
            </div>
          )}
        </div>

        {/* Top-Right: Simple Radar Mini-Map + Action Buttons */}
        <div className="pointer-events-auto flex items-start gap-2.5">
          {/* Quick Buttons */}
          <div className="flex flex-col sm:flex-row gap-1.5">
            <button
              type="button"
              onClick={onOpenMissions}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c121b]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer"
              title="Missões"
            >
              <Target className="w-4 h-4 text-amber-400" />
              <span className="hidden md:inline font-mono-num">
                {hud.completedMissionsCount}/{hud.totalMissionsCount}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenInventory}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c121b]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer"
              title="Inventário (I)"
            >
              <Backpack className="w-4 h-4 text-emerald-400" />
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c121b]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer"
              title="Mapa (M)"
            >
              <MapIcon className="w-4 h-4 text-sky-400" />
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c121b]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer"
              title="Pausar (ESC)"
            >
              <Pause className="w-4 h-4 text-slate-200" />
            </button>
          </div>

          {/* Radar Mini-Map */}
          <button
            type="button"
            onClick={onOpenMap}
            title="Abrir Mapa Completo (M)"
            className="hidden sm:block relative w-28 h-28 rounded-xl bg-[#0b1018]/92 border border-slate-700/90 overflow-hidden cursor-pointer shrink-0"
          >
            {/* Warehouse footprint outline */}
            <div
              className="absolute border border-slate-600/80 bg-slate-800/35"
              style={{ left: '12.5%', top: '0%', width: '75%', height: '57.5%' }}
            />
            {/* Exterior yard */}
            <div
              className="absolute border-t border-amber-500/40 bg-slate-900/50"
              style={{ left: '0%', top: '57.5%', width: '100%', height: '42.5%' }}
            />
            {/* NPC Dots */}
            {hud.npcsPos.map((npc) => {
              const p = toRadar(npc.x, npc.z);
              return (
                <div
                  key={npc.id}
                  className="absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400"
                  style={p}
                />
              );
            })}
            {/* Mission Target */}
            {targetRadar && (
              <div
                className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-amber-400 border border-slate-950 rotate-45"
                style={targetRadar}
              />
            )}
            {/* Player Marker */}
            <div
              className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 border border-white"
              style={playerRadar}
            />
          </button>
        </div>
      </div>

      {/* Bottom Center: Nearby Prompt + Active Mission Indicator */}
      <div className="flex flex-col items-center gap-2.5 mb-1">
        {hud.nearbyPrompt && (
          <div className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs sm:text-sm shadow-lg">
            [E] {hud.nearbyPrompt.label} — {hud.nearbyPrompt.actionText}
          </div>
        )}

        {hud.activeMission ? (
          <button
            type="button"
            onClick={onOpenMissions}
            className="pointer-events-auto max-w-md w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#0c121b]/92 border border-slate-700/80 text-left hover:border-emerald-500/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                Missão {hud.activeMission.number} · {hud.activeMission.title}
              </span>
              <span className="font-mono-num text-[11px] text-slate-400">
                Etapa {hud.activeMission.stepIndex + 1}/{hud.activeMission.totalSteps}
              </span>
            </div>
            <p className="text-xs text-slate-200 mt-0.5 line-clamp-2">
              {hud.activeMission.stepDescription}
            </p>
          </button>
        ) : (
          <div className="px-4 py-2 rounded-xl bg-[#0c121b]/90 border border-emerald-500/40 text-xs text-emerald-300">
            Todas as 5 missões concluídas! Modo exploração livre ativo.
          </div>
        )}
      </div>
    </div>
  );
}
