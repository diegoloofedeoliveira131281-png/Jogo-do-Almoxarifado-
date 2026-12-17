import {
  Award,
  Backpack,
  CheckCircle2,
  MapPin,
  Monitor,
  Play,
  Save,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { getCharacterDef, OFFICIAL_TEAM_PHOTO_URL } from '../game/characters';
import { MISSIONS } from '../game/missions';
import { ActiveDialogue, HudSnapshot, InventoryItem, SaveGameData } from '../game/types';

/* ============================================================
 * 1. NPC DIALOGUE OVERLAY
 * ============================================================ */
export function DialogueModal({
  dialogue,
  onAdvance,
  onSelectChoice,
}: {
  dialogue: ActiveDialogue;
  onAdvance: () => void;
  onSelectChoice: (idx: number) => void;
}) {
  const speaker = getCharacterDef(dialogue.speakerId);
  const text = dialogue.lines[dialogue.currentLine] ?? '';
  const hasMoreLines = dialogue.currentLine + 1 < dialogue.lines.length;

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0d131d]/96 border border-emerald-500/40 p-5 shadow-2xl">
        <div className="flex items-start gap-4">
          <div
            className="w-16 h-16 rounded-xl shrink-0 border border-white/15 bg-slate-800"
            style={{
              backgroundImage: `url(${OFFICIAL_TEAM_PHOTO_URL})`,
              backgroundSize: '900% auto',
              backgroundPosition: `${speaker.portraitFocusX}% 12%`,
            }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  {dialogue.speakerName}
                </h3>
                <p className="text-xs text-emerald-400">{dialogue.speakerRole}</p>
              </div>
              <span className="font-mono-num text-xs text-slate-400">
                {dialogue.currentLine + 1}/{dialogue.lines.length}
              </span>
            </div>
            <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">{text}</p>
          </div>
        </div>

        {dialogue.choices && !hasMoreLines ? (
          <div className="mt-4 flex flex-col gap-2">
            {dialogue.choices.map((ch, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectChoice(idx)}
                className="w-full text-left px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-xs sm:text-sm font-medium text-slate-100 border border-slate-700 transition-colors cursor-pointer"
              >
                {ch.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onAdvance}
              className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              {hasMoreLines ? 'Próxima Fala' : 'Continuar'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
 * 2. PAUSE MENU
 * ============================================================ */
export function PauseModal({
  onResume,
  onSaveNow,
  onOpenMissions,
  onOpenInventory,
  onOpenSettings,
  onQuitToMenu,
}: {
  onResume: () => void;
  onSaveNow: () => void;
  onOpenMissions: () => void;
  onOpenInventory: () => void;
  onOpenSettings: () => void;
  onQuitToMenu: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-sm rounded-2xl bg-[#0e141f] border border-slate-700 p-6 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-white text-center">
          JOGO PAUSADO
        </h2>
        <p className="text-xs text-slate-400 text-center mt-1">
          BAGUNÇA DO ALMOXARIFADO WORD · BY NexTechnologic
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Continuar Jogando
          </button>
          <button
            type="button"
            onClick={onOpenMissions}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm cursor-pointer"
          >
            <Target className="w-4 h-4 text-amber-400" />
            Missões do Turno
          </button>
          <button
            type="button"
            onClick={onOpenInventory}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm cursor-pointer"
          >
            <Backpack className="w-4 h-4 text-emerald-400" />
            Inventário & Conquistas
          </button>
          <button
            type="button"
            onClick={onSaveNow}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm cursor-pointer"
          >
            <Save className="w-4 h-4 text-sky-400" />
            Salvar Progresso Localmente
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-300" />
            Configurações
          </button>
          <button
            type="button"
            onClick={onQuitToMenu}
            className="mt-2 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800/60 text-sm cursor-pointer"
          >
            Voltar ao Menu Principal
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * 3. MISSIONS MODAL (ALL 5 MISSIONS)
 * ============================================================ */
export function MissionsModal({
  save,
  onSelectMission,
  onClose,
}: {
  save: SaveGameData;
  onSelectMission: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0e141f] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-white">MISSÕES DO ALMOXARIFADO</h2>
            <p className="text-xs text-slate-400">
              {save.completedMissionIds.length} de {MISSIONS.length} concluídas ·{' '}
              <span className="font-mono-num text-amber-400">{save.score} pts</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto industrial-scroll">
          {MISSIONS.map((m) => {
            const completed = save.completedMissionIds.includes(m.id);
            const active = save.activeMissionId === m.id;
            const giver = getCharacterDef(m.giverId);

            return (
              <div
                key={m.id}
                className={`p-4 rounded-xl border ${
                  active
                    ? 'bg-emerald-500/10 border-emerald-500/60'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-400">
                      Missão {m.number} · {m.subtitle} · Solicitante: {giver.name}
                    </p>
                    <h3 className="font-display text-base font-bold text-white mt-0.5">
                      {m.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">{m.introDialogue}</p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-mono-num text-xs font-bold text-amber-400">
                      +{m.rewardPoints} pts
                    </p>
                    {completed ? (
                      <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Concluída
                      </span>
                    ) : active ? (
                      <span className="inline-block mt-2 text-xs font-semibold text-amber-300">
                        Em andamento
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectMission(m.id);
                          onClose();
                        }}
                        className="mt-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-xs font-semibold text-slate-200 cursor-pointer"
                      >
                        Ativar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * 4. INVENTORY & BADGES MODAL
 * ============================================================ */
export function InventoryModal({
  inventory,
  badges,
  score,
  onClose,
}: {
  inventory: InventoryItem[];
  badges: string[];
  score: number;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-lg rounded-2xl bg-[#0e141f] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-white">INVENTÁRIO & MEDALHAS</h2>
            <p className="text-xs text-slate-400">
              Pontuação total: <span className="font-mono-num text-amber-400">{score}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto industrial-scroll">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Itens Coletados / Transportados
            </h3>
            {inventory.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center rounded-xl bg-slate-900/70 border border-slate-800">
                Mochila vazia. Explore o almoxarifado e interaja com ferramentas e caixas!
              </p>
            ) : (
              <div className="space-y-2">
                {inventory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{item.name}</p>
                      <p className="text-xs text-slate-400">{item.description}</p>
                    </div>
                    <span className="text-xs font-medium text-emerald-400 shrink-0 ml-3">
                      {item.category}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Conquistas NexTechnologic
            </h3>
            {badges.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete missões para desbloquear medalhas do almoxarifado.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {badges.map((b) => (
                  <div
                    key={b}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300"
                  >
                    <Award className="w-4 h-4 shrink-0" />
                    <span className="truncate">{b}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * 5. FULL WAREHOUSE MAP MODAL
 * ============================================================ */
export function MapModal({ hud, onClose }: { hud: HudSnapshot; onClose: () => void }) {
  const zones = [
    { name: 'Ferramentas Manuais', x: '8%', y: '28%', color: 'text-red-300' },
    { name: 'Recebimento de Materiais', x: '10%', y: '47%', color: 'text-amber-300' },
    { name: 'Equipamentos & Bancadas', x: '38%', y: '8%', color: 'text-cyan-300' },
    { name: 'Armazenamento & Prateleiras', x: '36%', y: '34%', color: 'text-sky-300' },
    { name: 'Escritório ADM', x: '70%', y: '10%', color: 'text-purple-300' },
    { name: 'Ferramentas Elétricas', x: '72%', y: '28%', color: 'text-orange-300' },
    { name: 'EPIs & Uniformes', x: '72%', y: '47%', color: 'text-emerald-300' },
    { name: 'Área de Carga e Descarga', x: '36%', y: '66%', color: 'text-amber-200' },
    { name: 'Estacionamento', x: '40%', y: '85%', color: 'text-slate-300' },
  ];

  const toPct = (x: number, z: number) => ({
    left: `${Math.max(4, Math.min(96, ((x + 32) / 64) * 100))}%`,
    top: `${Math.max(4, Math.min(96, ((z + 20) / 66) * 100))}%`,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0e141f] border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-white">MAPA DO ALMOXARIFADO</h2>
            <p className="text-xs text-slate-400">Localização atual: {hud.currentZone}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="relative w-full aspect-[4/3] rounded-xl bg-[#0a0f17] border border-slate-700 overflow-hidden">
            {/* Interior Warehouse Floor */}
            <div
              className="absolute border-2 border-slate-500 bg-slate-800/40"
              style={{ left: '12.5%', top: '0%', width: '75%', height: '57.5%' }}
            />
            {/* Exterior Yard */}
            <div
              className="absolute border-t-2 border-amber-500/50 bg-slate-900/60"
              style={{ left: '0%', top: '57.5%', width: '100%', height: '42.5%' }}
            />

            {zones.map((z) => (
              <span
                key={z.name}
                className={`absolute text-[10px] sm:text-xs font-semibold ${z.color}`}
                style={{ left: z.x, top: z.y }}
              >
                {z.name}
              </span>
            ))}

            {/* NPCs */}
            {hud.npcsPos.map((npc) => {
              const pos = toPct(npc.x, npc.z);
              return (
                <div
                  key={npc.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                  style={pos}
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-sky-400 border border-slate-950" />
                  <span className="text-[9px] text-sky-200 font-medium whitespace-nowrap">
                    {npc.name}
                  </span>
                </div>
              );
            })}

            {/* Mission Target */}
            {hud.missionTargetPos && (
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 text-amber-400"
                style={toPct(hud.missionTargetPos.x, hud.missionTargetPos.z)}
              >
                <MapPin className="w-5 h-5 fill-amber-400/30" />
              </div>
            )}

            {/* Player */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              style={toPct(hud.playerPos.x, hud.playerPos.z)}
            >
              <div className="w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white shadow" />
              <span className="text-[10px] text-emerald-300 font-bold whitespace-nowrap">
                Você ({hud.characterName})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * 6. OFFICE COMPUTER TERMINAL MODAL
 * ============================================================ */
export function ComputerModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-xl rounded-2xl bg-[#091118] border border-emerald-500/50 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-emerald-950/50 border-b border-emerald-500/30">
          <div className="flex items-center gap-2.5 text-emerald-300">
            <Monitor className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold">
              TERMINAL NEXTECH · CONTROLE DE PÁTIO E DOCAS
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 font-mono-num text-xs space-y-3 text-slate-200">
          <p className="text-emerald-400 font-bold">
            RELATÓRIO DE CÂMERA E MOVIMENTAÇÃO — ÁREA EXTERNA
          </p>
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
            <p>[08:14] Empilhadeira #07 (Operador: Henrique) — Rota: Faixa Amarela Interna.</p>
            <p>[08:27] Carrinho Azul #03 (Setor: Sawio) — Estacionado na Doca Sul.</p>
            <p className="text-amber-300">
              [08:31] ALERTA DE SENSOR: Caixa de Papelão #14 escorregou do palete com rajada de vento e raspou no Carrinho Azul #03!
            </p>
            <p className="text-emerald-300">
              [CONCLUSÃO] Henrique não encostou a empilhadeira no carrinho do Sawio.
            </p>
          </div>
          <p className="text-slate-400">
            Dica: Volte até o Sawio no Estacionamento para encerrar o mal-entendido!
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Fechar Terminal
          </button>
        </div>
      </div>
    </div>
  );
}
