import { Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  hasSave: boolean;
  onChange: (next: GameSettings) => void;
  onClearSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  hasSave,
  onChange,
  onClearSave,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-lg rounded-2xl bg-[#0e141f] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-white">CONFIGURAÇÕES</h2>
            <p className="text-xs text-slate-400">Vídeo, controles, áudio e salvamento local</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Fechar configurações"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto industrial-scroll">
          {/* Graphics Quality */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Qualidade Gráfica 3D</p>
              <p className="text-xs text-slate-400">Resolução e densidade de renderização</p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
              {(['medium', 'high'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChange({ ...settings, graphicsQuality: q })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    settings.graphicsQuality === q
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {q === 'high' ? 'Alta' : 'Média'}
                </button>
              ))}
            </div>
          </div>

          {/* Mouse Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-medium text-white">Sensibilidade da Câmera</span>
              <span className="font-mono-num text-xs text-emerald-400">
                {settings.mouseSensitivity.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.2}
              step={0.05}
              value={settings.mouseSensitivity}
              onChange={(e) =>
                onChange({ ...settings, mouseSensitivity: Number(e.target.value) })
              }
              className="w-full accent-emerald-400"
            />
          </div>

          {/* Camera Distance */}
          <div>
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="font-medium text-white">Distância da Câmera</span>
              <span className="font-mono-num text-xs text-emerald-400">
                {settings.cameraDistance.toFixed(1)}m
              </span>
            </div>
            <input
              type="range"
              min={3.5}
              max={8.0}
              step={0.2}
              value={settings.cameraDistance}
              onChange={(e) =>
                onChange({ ...settings, cameraDistance: Number(e.target.value) })
              }
              className="w-full accent-emerald-400"
            />
          </div>

          {/* Sound Enable + Volume */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
                <span className="text-sm font-medium text-white">Efeitos Sonoros</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  settings.soundEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {settings.soundEnabled ? 'Ativado' : 'Mudo'}
              </button>
            </div>

            {settings.soundEnabled && (
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Volume</span>
                  <span className="font-mono-num">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) =>
                    onChange({ ...settings, soundVolume: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>
            )}
          </div>

          {/* Mobile Controls Toggle */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-800">
            <div>
              <p className="text-sm font-medium text-white">Controles Virtuais na Tela</p>
              <p className="text-xs text-slate-400">Exibir joystick e botões táteis sempre</p>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({ ...settings, forceTouchControls: !settings.forceTouchControls })
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                settings.forceTouchControls
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.forceTouchControls ? 'Visível' : 'Automático'}
            </button>
          </div>

          {/* Clear Local Save */}
          {hasSave && (
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">Progresso salvo no navegador</span>
              <button
                type="button"
                onClick={onClearSave}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Apagar Save Local
              </button>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-950/60 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
