import { ArrowUp, Hand, Zap } from 'lucide-react';
import { TouchEvent, useRef, useState } from 'react';
import { InputManager } from '../game/InputManager';

interface TouchControlsProps {
  input: InputManager | null;
  hasNearbyPrompt: boolean;
}

export function TouchControls({ input, hasNearbyPrompt }: TouchControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);
  const joyOrigin = useRef<{ x: number; y: number; id: number } | null>(null);
  const lookLast = useRef<{ x: number; y: number; id: number } | null>(null);

  const maxRadius = 42;

  const handleJoyStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      id: t.identifier,
    };
  };

  const handleJoyMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!joyOrigin.current || !input) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyOrigin.current.id) {
        const dx = t.clientX - joyOrigin.current.x;
        const dy = t.clientY - joyOrigin.current.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxRadius);
        const angle = Math.atan2(dy, dx);
        const nx = Math.cos(angle) * clamped;
        const ny = Math.sin(angle) * clamped;
        setKnob({ x: nx, y: ny });
        input.setTouchJoystick(nx / maxRadius, -ny / maxRadius);
      }
    }
  };

  const handleJoyEnd = () => {
    joyOrigin.current = null;
    setKnob({ x: 0, y: 0 });
    input?.setTouchJoystick(0, 0);
  };

  const handleLookStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.changedTouches[0];
    if (!t) return;
    lookLast.current = { x: t.clientX, y: t.clientY, id: t.identifier };
  };

  const handleLookMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!lookLast.current || !input) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookLast.current.id) {
        const dx = t.clientX - lookLast.current.x;
        const dy = t.clientY - lookLast.current.y;
        lookLast.current.x = t.clientX;
        lookLast.current.y = t.clientY;
        input.addTouchLookDelta(dx, dy);
      }
    }
  };

  const handleLookEnd = () => {
    lookLast.current = null;
  };

  return (
    <>
      {/* Right-half touch camera drag surface */}
      <div
        className="fixed top-20 right-0 bottom-36 left-1/2 z-20 touch-none"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Virtual Analog Joystick (Bottom Left) */}
      <div
        className="fixed bottom-6 left-6 z-30 flex items-center justify-center w-28 h-28 rounded-full bg-slate-900/75 border-2 border-slate-500/50 touch-none"
        onTouchStart={handleJoyStart}
        onTouchMove={handleJoyMove}
        onTouchEnd={handleJoyEnd}
        onTouchCancel={handleJoyEnd}
      >
        <div
          className="w-12 h-12 rounded-full bg-emerald-400/90 border-2 border-white shadow-lg pointer-events-none"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Action Buttons (Bottom Right) */}
      <div className="fixed bottom-6 right-6 z-30 flex items-end gap-3">
        <button
          type="button"
          onTouchStart={() => {
            setSprintActive(true);
            input?.setTouchSprint(true);
          }}
          onTouchEnd={() => {
            setSprintActive(false);
            input?.setTouchSprint(false);
          }}
          onClick={() => {
            const next = !sprintActive;
            setSprintActive(next);
            input?.setTouchSprint(next);
          }}
          className={`flex flex-col items-center justify-center w-14 h-14 rounded-full border-2 text-[11px] font-semibold ${
            sprintActive
              ? 'bg-amber-400 border-white text-slate-950'
              : 'bg-slate-900/85 border-slate-600 text-slate-200'
          }`}
        >
          <Zap className="w-5 h-5" />
          Correr
        </button>

        <button
          type="button"
          onTouchStart={() => input?.triggerTouchJump()}
          onClick={() => input?.triggerTouchJump()}
          className="flex flex-col items-center justify-center w-14 h-14 rounded-full bg-slate-900/85 border-2 border-slate-600 active:bg-slate-700 text-slate-100 text-[11px] font-semibold"
        >
          <ArrowUp className="w-5 h-5" />
          Pular
        </button>

        <button
          type="button"
          onTouchStart={() => input?.triggerTouchInteract()}
          onClick={() => input?.triggerTouchInteract()}
          className={`flex flex-col items-center justify-center w-16 h-16 rounded-full border-2 text-xs font-bold ${
            hasNearbyPrompt
              ? 'bg-emerald-500 border-white text-slate-950'
              : 'bg-slate-900/85 border-slate-600 text-slate-200'
          }`}
        >
          <Hand className="w-5 h-5" />
          Ação
        </button>
      </div>
    </>
  );
}
