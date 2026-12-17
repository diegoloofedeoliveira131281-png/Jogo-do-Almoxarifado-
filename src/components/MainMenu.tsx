import { Play, RotateCcw, Settings, Users } from 'lucide-react';
import { getCharacterDef, OFFICIAL_TEAM_PHOTO_URL } from '../game/characters';
import { SaveGameData } from '../game/types';
import { Menu3DBackdrop } from './Menu3DBackdrop';

interface MainMenuProps {
  existingSave: SaveGameData | null;
  onNewGame: () => void;
  onContinueGame: () => void;
  onOpenCharacterSelect: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  existingSave,
  onNewGame,
  onContinueGame,
  onOpenCharacterSelect,
  onOpenSettings,
}: MainMenuProps) {
  const savedChar = existingSave ? getCharacterDef(existingSave.selectedCharacter) : null;

  return (
    <div className="relative w-full h-full overflow-hidden">
      <Menu3DBackdrop />

      {/* Left-weighted contrast scrim so 3D characters remain clearly visible on the right */}
      <div
        className="fixed inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(8,12,18,0.94) 0%, rgba(8,12,18,0.82) 38%, rgba(8,12,18,0.28) 72%, rgba(8,12,18,0.5) 100%)',
        }}
      />

      <div className="relative z-20 flex flex-col justify-between w-full h-full p-6 sm:p-10 lg:p-14 max-w-6xl">
        {/* Top Brand Signature */}
        <header className="flex items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-display font-bold text-sm">
              NT
            </div>
            <span className="font-display text-sm font-semibold tracking-widest text-slate-300 whitespace-nowrap">
              BY NexTechnologic
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <span>Edição Almoxarifado 3D</span>
            <span aria-hidden="true">·</span>
            <span>9 Colaboradores Oficiais</span>
          </div>
        </header>

        {/* Main Hero & Menu Actions */}
        <main className="my-auto max-w-xl">
          <p className="text-xs font-semibold tracking-[0.26em] text-amber-400 uppercase mb-3">
            Mundo Aberto Industrial em Terceira Pessoa
          </p>

          {/* 3D Cinematic Typography Logo */}
          <h1
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.02] tracking-tight text-white uppercase"
            style={{
              textShadow: '0 4px 0 #064e3b, 0 12px 28px rgba(0,0,0,0.65)',
            }}
          >
            BAGUNÇA DO{' '}
            <span className="text-emerald-400">ALMOXARIFADO</span>{' '}
            <span className="text-amber-400">WORD</span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
            Explore docas, prateleiras gigantes, bancadas e o pátio externo com os nove
            colaboradores oficiais. Cumpra missões cheias de humor e mantenha a logística de pé.
          </p>

          {/* Primary Menu Buttons */}
          <div className="mt-8 flex flex-col gap-3 max-w-sm">
            {existingSave && savedChar && (
              <button
                type="button"
                onClick={onContinueGame}
                className="group flex items-center justify-between px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold transition-all shadow-lg cursor-pointer"
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Play className="w-5 h-5 fill-current" />
                  Continuar Jogo
                </span>
                <span className="text-xs font-medium text-slate-900/80 truncate max-w-[145px]">
                  {savedChar.name} · {existingSave.completedMissionIds.length}/5 missões
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onNewGame}
              className={`flex items-center justify-between px-5 py-3.5 rounded-xl font-semibold transition-all cursor-pointer ${
                existingSave
                  ? 'bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg'
              }`}
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <RotateCcw className="w-5 h-5" />
                Novo Jogo
              </span>
              <span className="text-xs opacity-75 whitespace-nowrap">Iniciar Turno</span>
            </button>

            <button
              type="button"
              onClick={onOpenCharacterSelect}
              className="flex items-center justify-between px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700/80 font-medium transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Users className="w-5 h-5 text-amber-400" />
                Seleção de Personagem
              </span>
              <span className="text-xs text-slate-400 whitespace-nowrap">9 Elenco</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center justify-between px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700/80 font-medium transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Settings className="w-5 h-5 text-slate-400" />
                Configurações
              </span>
              <span className="text-xs text-slate-400 whitespace-nowrap">Áudio · Vídeo · GLB</span>
            </button>
          </div>
        </main>

        {/* Bottom Reference Team Card & Controls Summary */}
        <footer className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_TEAM_PHOTO_URL}
              alt="Equipe oficial do Almoxarifado NexTechnologic"
              referrerPolicy="no-referrer"
              className="h-12 w-28 object-cover rounded-lg border border-white/15 bg-slate-900"
            />
            <div className="text-xs text-slate-400">
              <p className="font-semibold text-slate-200">Elenco Oficial NexTechnologic</p>
              <p>Bruno · Brito · Laís · Erenildo · Saulo · Fernandinho · Diego · Henrique · Sawio</p>
            </div>
          </div>

          <div className="text-xs text-slate-400 whitespace-nowrap">
            WASD Mover · Mouse Câmera · Shift Correr · E Interagir
          </div>
        </footer>
      </div>
    </div>
  );
}
