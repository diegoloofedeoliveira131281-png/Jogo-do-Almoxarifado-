import { ArrowLeft, Check, Sliders, Upload } from 'lucide-react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  animateCharacterRig,
  buildCharacterRig,
  CharacterRig,
  loadCustomCharacterGLB,
} from '../game/CharacterBuilder';
import { CHARACTERS, OFFICIAL_TEAM_PHOTO_URL } from '../game/characters';
import {
  afterDraw,
  applyRoomEnvironment,
  createStudioRenderer,
  detectSoftwareWebGL,
} from '../game/renderUtils';
import { AnimationPose, CharacterId, PersonalityTrait } from '../game/types';

interface CharacterSelectProps {
  initialCharacter: CharacterId;
  customPersonalities: Partial<Record<CharacterId, PersonalityTrait>>;
  customGlbMap: Partial<Record<CharacterId, string>>;
  onUploadGlb: (id: CharacterId, url: string) => void;
  onUpdatePersonality: (id: CharacterId, trait: PersonalityTrait) => void;
  onConfirmPlay: (id: CharacterId) => void;
  onBack: () => void;
}

const PREVIEW_POSES: Array<{ pose: AnimationPose; label: string }> = [
  { pose: 'present', label: 'Apresentação' },
  { pose: 'idle', label: 'Repouso' },
  { pose: 'walk', label: 'Caminhada' },
  { pose: 'run', label: 'Corrida' },
  { pose: 'wave', label: 'Saudação' },
];

export function CharacterSelect({
  initialCharacter,
  customPersonalities,
  customGlbMap,
  onUploadGlb,
  onUpdatePersonality,
  onConfirmPlay,
  onBack,
}: CharacterSelectProps) {
  const [selectedId, setSelectedId] = useState<CharacterId>(initialCharacter);
  const [previewPose, setPreviewPose] = useState<AnimationPose>('present');
  const [showConfig, setShowConfig] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const poseRef = useRef<AnimationPose>(previewPose);
  poseRef.current = previewPose;

  const activeChar = CHARACTERS.find((c) => c.id === selectedId) ?? CHARACTERS[0];
  const activeTrait: PersonalityTrait =
    customPersonalities[selectedId] ?? activeChar.defaultPersonality;

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl, 'high');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c121b);

    const camera = new THREE.PerspectiveCamera(
      38,
      (container.clientWidth || 640) / (container.clientHeight || 480),
      0.1,
      40,
    );
    camera.position.set(0, 1.45, 3.6);
    camera.lookAt(0, 1.0, 0);

    const envTex = applyRoomEnvironment(renderer, scene);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e0, 1.85);
    key.position.set(2.5, 4.5, 3.5);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x10b981, 1.1);
    rim.position.set(-3, 3, -3);
    scene.add(rim);

    // Industrial turntable pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }),
    );
    pedestal.position.y = -0.08;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.025, 8, 48),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.2,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);

    const rig: CharacterRig = buildCharacterRig(activeChar);
    scene.add(rig.root);

    const glbUrl = customGlbMap[activeChar.id];
    if (glbUrl) {
      loadCustomCharacterGLB(rig, glbUrl).catch(() => {});
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    const handleResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      rig.root.rotation.y = Math.sin(elapsed * 0.65) * 0.42;
      animateCharacterRig(
        rig,
        poseRef.current,
        poseRef.current === 'present' ? 'happy' : 'neutral',
        elapsed,
        dt,
        false,
      );

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = afterDraw(renderer, tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activeChar, customGlbMap]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUploadGlb(selectedId, url);
  };

  return (
    <div className="relative flex flex-col w-full h-full bg-[#090d14] text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800/80 bg-[#0c111a]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 hover:text-white rounded-lg bg-slate-800/80 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Menu
        </button>

        <div className="text-center">
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-white">
            SELEÇÃO DE COLABORADOR
          </h2>
          <p className="text-xs text-slate-400">
            Os 8 restantes atuarão como NPCs no almoxarifado
          </p>
        </div>

        <button
          type="button"
          onClick={() => onConfirmPlay(selectedId)}
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Check className="w-4 h-4" />
          Jogar com {activeChar.name}
        </button>
      </header>

      {/* Main Content Split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left: 3D Turntable Stage */}
        <div className="relative lg:col-span-7 min-h-[280px] lg:min-h-0">
          <div ref={stageRef} className="w-full h-full" />

          {/* Animation Pose Bar at Bottom Center */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 p-1.5 rounded-xl bg-slate-900/95 border border-slate-700/80 max-w-[94vw] overflow-x-auto">
            {PREVIEW_POSES.map((item) => (
              <button
                key={item.pose}
                type="button"
                onClick={() => setPreviewPose(item.pose)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  previewPose === item.pose
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Roster & Personality Panel */}
        <aside className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 bg-[#0d131d] border-t lg:border-t-0 lg:border-l border-slate-800 overflow-y-auto industrial-scroll">
          <div>
            {/* 9 Character Roster Grid */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              {CHARACTERS.map((char) => {
                const isSelected = char.id === selectedId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setSelectedId(char.id)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-lg shrink-0 bg-slate-800 border border-white/10"
                      style={{
                        backgroundImage: `url(${OFFICIAL_TEAM_PHOTO_URL})`,
                        backgroundSize: '900% auto',
                        backgroundPosition: `${char.portraitFocusX}% 12%`,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{char.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">#{char.index + 1}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Character Profile */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-emerald-400 font-medium">
                    {activeChar.role} · {activeChar.sector}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                    {activeChar.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowConfig((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  {showConfig ? 'Ver Perfil' : 'Configurar'}
                </button>
              </div>

              {!showConfig ? (
                <>
                  <p className="mt-3 text-sm text-slate-300 leading-relaxed">{activeChar.bio}</p>
                  <p className="mt-3 text-xs italic text-amber-300">
                    "{activeTrait.catchphrase}"
                  </p>

                  {/* Stat Bars */}
                  <div className="mt-4 space-y-2.5">
                    {[
                      { label: 'Humor', val: activeTrait.humor, color: 'bg-amber-400' },
                      { label: 'Agilidade', val: activeTrait.agility, color: 'bg-emerald-400' },
                      { label: 'Organização', val: activeTrait.organization, color: 'bg-sky-400' },
                    ].map((stat) => (
                      <div key={stat.label} className="flex items-center gap-3 text-xs">
                        <span className="w-24 text-slate-400">{stat.label}</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${stat.color} transition-all`}
                            style={{ width: `${stat.val * 10}%` }}
                          />
                        </div>
                        <span className="w-7 text-right font-mono-num text-slate-300">
                          {stat.val}/10
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Frase de Efeito do Personagem
                    </label>
                    <input
                      type="text"
                      value={activeTrait.catchphrase}
                      onChange={(e) =>
                        onUpdatePersonality(selectedId, {
                          ...activeTrait,
                          catchphrase: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  {(['humor', 'agility', 'organization'] as const).map((key) => (
                    <div key={key} className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-300 capitalize w-24">
                        {key === 'agility' ? 'Agilidade' : key === 'organization' ? 'Organização' : 'Humor'}
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={activeTrait[key]}
                        onChange={(e) =>
                          onUpdatePersonality(selectedId, {
                            ...activeTrait,
                            [key]: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-emerald-400"
                      />
                      <span className="text-xs font-mono-num w-6 text-right">
                        {activeTrait[key]}
                      </span>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-slate-800">
                    <label className="flex items-center justify-center gap-2 w-full px-3 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-emerald-400" />
                      Importar Modelo 3D (.GLB / .GLTF) para {activeChar.name}
                      <input
                        type="file"
                        accept=".glb,.gltf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onConfirmPlay(selectedId)}
            className="mt-4 w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold tracking-wide text-base transition-colors cursor-pointer"
          >
            ENTRAR NO ALMOXARIFADO COM {activeChar.name.toUpperCase()}
          </button>
        </aside>
      </div>
    </div>
  );
}
