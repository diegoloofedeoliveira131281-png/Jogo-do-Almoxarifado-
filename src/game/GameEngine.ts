import * as THREE from 'three';
import { animateCharacterRig, buildCharacterRig, CharacterRig, loadCustomCharacterGLB } from './CharacterBuilder';
import { getCharacterDef } from './characters';
import { InputManager } from './InputManager';
import { getMissionById, MISSIONS } from './missions';
import { NpcAgent, NpcManager } from './NpcManager';
import { afterDraw, applyRoomEnvironment, createStudioRenderer, detectSoftwareWebGL } from './renderUtils';
import { persistSaveGame } from './SaveSystem';
import { soundEngine } from './SoundEngine';
import { ThirdPersonCamera } from './ThirdPersonCamera';
import {
  ActiveDialogue,
  AnimationPose,
  CharacterId,
  HudSnapshot,
  InteractiveObject,
  InventoryItem,
  SaveGameData,
} from './types';
import { buildWarehouseWorld, WorldBuildResult } from './WarehouseWorld';

const _moveVec = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onDialogueOpen: (dialogue: ActiveDialogue | null) => void;
  onComputerOpen: (open: boolean) => void;
  onToast: (message: string, variant?: 'info' | 'success' | 'warning') => void;
  onMissionComplete: (title: string, badge: string, points: number) => void;
  onPauseToggle: () => void;
  onMapToggle: () => void;
  onInventoryToggle: () => void;
  onSaveChanged: (save: SaveGameData) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private save: SaveGameData;
  private customGlbMap: Partial<Record<CharacterId, string>>;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTex: THREE.Texture;

  private world: WorldBuildResult;
  private playerRig: CharacterRig;
  private npcManager: NpcManager;
  private thirdPersonCam: ThirdPersonCamera;
  public input: InputManager;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private paused = false;
  private hudThrottle = 0;
  private autosaveTimer = 0;

  // Player physics state
  private playerPos = new THREE.Vector3(0, 0, 14);
  private playerVelY = 0;
  private playerYaw = Math.PI;
  private grounded = true;
  private carriedItem: InventoryItem | null = null;
  private carriedMesh: THREE.Object3D | null = null;
  private talkingNpcId: CharacterId | null = null;

  constructor(
    container: HTMLElement,
    initialSave: SaveGameData,
    callbacks: EngineCallbacks,
    customGlbMap: Partial<Record<CharacterId, string>> = {},
  ) {
    this.container = container;
    this.save = { ...initialSave };
    this.callbacks = callbacks;
    this.customGlbMap = customGlbMap;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = createStudioRenderer(container, this.isSoftwareGl, this.save.settings.graphicsQuality);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fb8cc);
    this.scene.fog = new THREE.FogExp2(0x9fb8cc, 0.0085);

    this.camera = new THREE.PerspectiveCamera(
      58,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      220,
    );

    this.envTex = applyRoomEnvironment(this.renderer, this.scene);
    this.setupLighting();

    // Build warehouse world
    this.world = buildWarehouseWorld(this.renderer);
    this.scene.add(this.world.group);

    // Sync collected items from save
    this.syncWorldWithSave();

    // Build player character
    const charDef = getCharacterDef(this.save.selectedCharacter);
    this.playerRig = buildCharacterRig(charDef);
    this.playerPos.set(...this.save.playerPosition);
    this.playerYaw = this.save.playerYaw;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    const customUrl = this.customGlbMap[charDef.id];
    if (customUrl) {
      loadCustomCharacterGLB(this.playerRig, customUrl).catch(() => {});
    }

    // Build 8 NPCs
    this.npcManager = new NpcManager();
    this.npcManager.mount(this.scene, charDef.id);

    // Restore carried item if player had one in hands
    const carried = this.save.inventory.find((i) => i.carriedInHands);
    if (carried) {
      this.attachCarriedItem(carried);
    }

    // Camera & Input
    this.thirdPersonCam = new ThirdPersonCamera();
    this.thirdPersonCam.setBaseDistance(this.save.settings.cameraDistance);
    this.thirdPersonCam.snapToTarget(this.playerPos, this.playerYaw);

    this.input = new InputManager({
      onPauseToggle: () => this.callbacks.onPauseToggle(),
      onMapToggle: () => this.callbacks.onMapToggle(),
      onInventoryToggle: () => this.callbacks.onInventoryToggle(),
    });
    this.input.setSensitivity(this.save.settings.mouseSensitivity);
    this.input.attach(this.renderer.domElement);

    soundEngine.setSettings(this.save.settings.soundEnabled, this.save.settings.soundVolume);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.updateMissionBeaconTarget();
    this.emitHudSnapshot(false, null);
    this.tick();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x3f3f46, 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    keyLight.position.set(22, 34, 24);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 95;
    const d = 34;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-24, 18, -22);
    this.scene.add(rimLight);

    // Warm interior high-bay accent point lights (no shadow casting to keep <= 3 shadow casters)
    const warehouseWarm = new THREE.PointLight(0xfff7ed, 1.8, 38, 1.2);
    warehouseWarm.position.set(0, 6.2, -2);
    this.scene.add(warehouseWarm);
  }

  private syncWorldWithSave() {
    for (const obj of this.world.interactives) {
      if (obj.itemId && this.save.collectedItemIds.includes(obj.id)) {
        obj.collected = true;
        const mesh = this.world.interactiveMeshes.get(obj.id);
        if (mesh) mesh.visible = false;
      }
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    this.input.setPaused(paused);
    if (!paused) {
      this.clock.getDelta();
    }
  }

  public applySettings(newSave: SaveGameData) {
    this.save = { ...this.save, settings: { ...newSave.settings } };
    this.input.setSensitivity(this.save.settings.mouseSensitivity);
    this.thirdPersonCam.setBaseDistance(this.save.settings.cameraDistance);
    soundEngine.setSettings(this.save.settings.soundEnabled, this.save.settings.soundVolume);
    const maxDpr = this.save.settings.graphicsQuality === 'high' ? 2 : 1.25;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  public selectMission(missionId: string) {
    this.save.activeMissionId = missionId;
    this.save.activeMissionStepIndex = 0;
    this.updateMissionBeaconTarget();
    this.saveProgress();
    const m = getMissionById(missionId);
    if (m) {
      this.callbacks.onToast(`Missão selecionada: ${m.title}`, 'info');
    }
  }

  public saveProgress(): SaveGameData {
    this.save.playerPosition = [
      Number(this.playerPos.x.toFixed(2)),
      Number(this.playerPos.y.toFixed(2)),
      Number(this.playerPos.z.toFixed(2)),
    ];
    this.save.playerYaw = Number(this.playerYaw.toFixed(3));
    persistSaveGame(this.save);
    this.callbacks.onSaveChanged({ ...this.save });
    return { ...this.save };
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private tick = () => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    if (!this.paused) {
      this.elapsed += dt;
      this.updateSimulation(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.frameId = afterDraw(this.renderer, this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateSimulation(dt: number) {
    const input = this.input.consumeState();

    // Camera relative ground directions
    _forward.set(Math.sin(this.thirdPersonCam.yaw), 0, Math.cos(this.thirdPersonCam.yaw));
    _right.set(-Math.cos(this.thirdPersonCam.yaw), 0, Math.sin(this.thirdPersonCam.yaw));

    _moveVec.set(0, 0, 0);
    _moveVec.addScaledVector(_forward, input.moveY);
    _moveVec.addScaledVector(_right, input.moveX);

    const hasMove = _moveVec.lengthSq() > 0.002;
    const speedMult = this.carriedItem ? 0.85 : 1.0;
    const isRunning = hasMove && input.sprint && !this.carriedItem;

    if (hasMove) {
      _moveVec.normalize();
      const baseSpeed = isRunning ? 8.2 : 4.6;
      const moveDist = baseSpeed * speedMult * dt;

      // Resolve X and Z independently for smooth AABB wall sliding
      this.tryMove(this.playerPos.x + _moveVec.x * moveDist, this.playerPos.z);
      this.tryMove(this.playerPos.x, this.playerPos.z + _moveVec.z * moveDist);

      const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
      let diff = ((targetYaw - this.playerYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);

      if (this.grounded) {
        soundEngine.playFootstep(isRunning);
      }
    }

    // Jump & Gravity
    if (input.jumpPressed && this.grounded) {
      this.playerVelY = 6.4;
      this.grounded = false;
      soundEngine.playJump();
    }
    this.playerVelY -= 18.5 * dt;
    this.playerPos.y += this.playerVelY * dt;
    if (this.playerPos.y <= 0) {
      this.playerPos.y = 0;
      this.playerVelY = 0;
      this.grounded = true;
    }

    // Update Player Rig Transform & Animation
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    let pose: AnimationPose = 'idle';
    if (!this.grounded) pose = 'jump';
    else if (this.carriedItem) pose = hasMove ? 'carry' : 'carry';
    else if (hasMove) pose = isRunning ? 'run' : 'walk';

    animateCharacterRig(this.playerRig, pose, 'neutral', this.elapsed, dt, false);

    // Update Camera
    this.thirdPersonCam.update(
      this.camera,
      this.playerPos,
      input.lookDeltaX,
      input.lookDeltaY,
      isRunning,
      dt,
    );

    // Update NPCs
    this.npcManager.update(this.playerPos, this.elapsed, dt);

    // Update Animated Props (Doors & Mission Beacon)
    for (const prop of this.world.animatedProps) {
      if (prop.type === 'door_hinge' && prop.targetAngle !== undefined && prop.currentAngle !== undefined) {
        prop.currentAngle = THREE.MathUtils.damp(prop.currentAngle, prop.targetAngle, 8, dt);
        prop.mesh.rotation.y = prop.currentAngle;
      } else if (prop.type === 'beacon') {
        prop.mesh.rotation.y += dt * 2.2;
        prop.mesh.position.y = 2.4 + Math.sin(this.elapsed * 3) * 0.22;
      }
    }

    // Nearby interaction detection
    const nearby = this.findNearestInteractive();
    if (input.interactPressed && nearby) {
      this.handleInteraction(nearby);
    }

    // Periodic autosave every 15s
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 15) {
      this.autosaveTimer = 0;
      this.saveProgress();
    }

    // Throttled HUD snapshot (~15 Hz)
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.065) {
      this.hudThrottle = 0;
      this.emitHudSnapshot(isRunning, nearby);
    }
  }

  private tryMove(nextX: number, nextZ: number) {
    const r = 0.42;
    const clampedX = THREE.MathUtils.clamp(nextX, -31.2, 31.2);
    const clampedZ = THREE.MathUtils.clamp(nextZ, -19.4, 45.2);

    for (const c of this.world.colliders) {
      if (this.playerPos.y >= c.maxY - 0.15) continue;
      if (
        clampedX + r > c.minX &&
        clampedX - r < c.maxX &&
        clampedZ + r > c.minZ &&
        clampedZ - r < c.maxZ
      ) {
        return;
      }
    }
    this.playerPos.x = clampedX;
    this.playerPos.z = clampedZ;
  }

  private findNearestInteractive():
    | { kind: 'npc'; agent: NpcAgent; label: string; actionText: string }
    | { kind: 'object'; obj: InteractiveObject; label: string; actionText: string }
    | null {
    // Prioritize mission-relevant objects or close pickups
    let bestObj: InteractiveObject | null = null;
    let bestObjDist = Infinity;

    for (const obj of this.world.interactives) {
      if (!obj.visible || obj.collected) continue;
      if (obj.type === 'zone_drop' && !this.carriedItem) continue;
      const d = Math.hypot(this.playerPos.x - obj.position[0], this.playerPos.z - obj.position[2]);
      if (d <= obj.radius && d < bestObjDist) {
        bestObjDist = d;
        bestObj = obj;
      }
    }

    const nearNpc = this.npcManager.getNearestNpc(this.playerPos, 2.9);
    if (nearNpc) {
      const npcDist = Math.hypot(
        this.playerPos.x - nearNpc.rig.root.position.x,
        this.playerPos.z - nearNpc.rig.root.position.z,
      );
      if (!bestObj || npcDist < bestObjDist) {
        return {
          kind: 'npc',
          agent: nearNpc,
          label: `${nearNpc.def.name} (${nearNpc.def.role})`,
          actionText: 'Conversar',
        };
      }
    }

    if (bestObj) {
      return {
        kind: 'object',
        obj: bestObj,
        label: bestObj.label,
        actionText: bestObj.hint,
      };
    }

    return null;
  }

  private handleInteraction(
    target:
      | { kind: 'npc'; agent: NpcAgent; label: string; actionText: string }
      | { kind: 'object'; obj: InteractiveObject; label: string; actionText: string },
  ) {
    if (target.kind === 'npc') {
      this.interactWithNpc(target.agent);
      return;
    }

    const obj = target.obj;
    if (obj.type === 'door' || obj.type === 'cabinet') {
      obj.isOpen = !obj.isOpen;
      soundEngine.playInteract();
      const prop = this.world.animatedProps.find((p) => p.id === obj.id);
      if (prop) {
        prop.targetAngle = obj.isOpen ? -Math.PI * 0.58 : 0;
      }

      // Mission 2 EPI Cabinet grants Kit EPI on open
      if (obj.id === 'cabinet_epi' && obj.isOpen && !this.hasItem('item_epi_kit')) {
        this.giveInventoryItem({
          id: 'item_epi_kit',
          name: 'Kit EPI (Capacete + Óculos)',
          category: 'EPI',
          description: 'Capacete amarelo classe A e óculos de proteção anti-risco.',
        });
        soundEngine.playPickup();
        this.callbacks.onToast('Você pegou o Kit EPI no armário!', 'success');
        this.checkMissionStepAdvance('object', 'cabinet_epi');
      }
      return;
    }

    if (obj.type === 'pickup' && obj.itemId && obj.itemName) {
      if (obj.missionTag === 'mission_4_receiving' && this.carriedItem) {
        this.callbacks.onToast('Você já está carregando uma caixa! Leve até o Armazenamento.', 'warning');
        return;
      }

      obj.collected = true;
      this.save.collectedItemIds.push(obj.id);
      const mesh = this.world.interactiveMeshes.get(obj.id);
      if (mesh) mesh.visible = false;

      const isBox = obj.missionTag === 'mission_4_receiving';
      const item: InventoryItem = {
        id: obj.itemId,
        name: obj.itemName,
        category: isBox ? 'Material' : 'Ferramenta',
        description: isBox
          ? 'Caixa recém-chegada aguardando armazenamento.'
          : 'Ferramenta industrial NexTechnologic.',
        carriedInHands: isBox,
      };
      this.giveInventoryItem(item);
      if (isBox) {
        this.attachCarriedItem(item);
        this.callbacks.onToast('Caixa nos braços! Leve até o quadrado amarelo do Armazenamento.', 'info');
      } else {
        this.callbacks.onToast(`Item coletado: ${obj.itemName}`, 'success');
      }
      soundEngine.playPickup();
      this.checkMissionStepAdvance('item', obj.id);
      this.updateMissionBeaconTarget();
      this.saveProgress();
      return;
    }

    if (obj.type === 'zone_drop' && this.carriedItem) {
      const boxName = this.carriedItem.name;
      this.detachCarriedItem();
      this.save.inventory = this.save.inventory.filter((i) => i.id !== boxName && !i.carriedInHands);
      this.save.boxesDelivered += 1;
      soundEngine.playPickup();
      this.callbacks.onToast(`Material organizado no Armazenamento! (${this.save.boxesDelivered}/3)`, 'success');
      this.checkMissionStepAdvance('zone', 'zone_storage_drop');
      this.saveProgress();
      return;
    }

    if (obj.type === 'computer') {
      soundEngine.playInteract();
      this.setPaused(true);
      this.callbacks.onComputerOpen(true);
      this.checkMissionStepAdvance('object', 'computer_office');
      return;
    }

    if (obj.type === 'workbench') {
      soundEngine.playInteract();
      this.callbacks.onToast('Bancada calibrada: 20V carregando em perfeito estado.', 'info');
      return;
    }

    if (obj.type === 'forklift') {
      soundEngine.playHorn();
      this.callbacks.onToast('Empilhadeira #07: "BEEP BEEP! Cheque os espelhos antes de manobrar!"', 'info');
      return;
    }
  }

  private interactWithNpc(agent: NpcAgent) {
    const activeMission = getMissionById(this.save.activeMissionId);
    const currentStep = activeMission?.steps[this.save.activeMissionStepIndex];
    const npcId = agent.def.id;

    soundEngine.playDialogueBlip(agent.def.gender === 'female' ? 1.35 : 0.95);
    this.talkingNpcId = npcId;
    this.npcManager.setNpcTalking(npcId, true, 'happy');
    this.setPaused(true);

    // Check if this NPC is the current mission target
    if (activeMission && currentStep && currentStep.targetType === 'npc' && currentStep.targetId === npcId) {
      // Mission 1: Deliver torque wrench to Erenildo
      if (activeMission.id === 'mission_1_torque' && npcId === 'erenildo') {
        if (this.hasItem('item_torque_wrench')) {
          this.removeItem('item_torque_wrench');
          this.openDialogue(agent, [activeMission.completionDialogue], 'happy', () => {
            this.completeActiveMission();
          });
          return;
        }
      }

      // Mission 2: Deliver EPI to Fernandinho
      if (activeMission.id === 'mission_2_epi' && npcId === 'fernandinho') {
        if (this.hasItem('item_epi_kit')) {
          this.removeItem('item_epi_kit');
          this.openDialogue(agent, [activeMission.completionDialogue], 'happy', () => {
            this.completeActiveMission();
          });
          return;
        }
      }

      // Mission 3: Talk to Saulo -> Clue; Return to Brito with drill
      if (activeMission.id === 'mission_3_drill') {
        if (npcId === 'saulo' && currentStep.id === 'm3_talk_saulo') {
          this.openDialogue(
            agent,
            [
              'Parafusadeira 20V? Vi o pessoal levando lá pra fora perto do caminhão baú pra apertar um palete!',
              'Dá uma espiada atrás das caixas na Área de Carga e Descarga que ela tá lá dando sopa.',
            ],
            'neutral',
            () => {
              this.advanceActiveMissionStep();
            },
          );
          return;
        }
        if (npcId === 'brito' && currentStep.id === 'm3_return_brito' && this.hasItem('item_drill_20v')) {
          this.removeItem('item_drill_20v');
          this.openDialogue(agent, [activeMission.completionDialogue], 'happy', () => {
            this.completeActiveMission();
          });
          return;
        }
      }

      // Mission 5: Conflict mediation
      if (activeMission.id === 'mission_5_conflict') {
        if (npcId === 'henrique' && currentStep.id === 'm5_talk_henrique') {
          this.openDialogue(
            agent,
            [
              'Eu juro pelo meu boné! Passei longe do carrinho azul do Sawio! A empilhadeira nem saiu da faixa amarela!',
              'Se não acredita, olha lá no Computador do Escritório Administrativo quem pegou o carrinho por último.',
            ],
            'annoyed',
            () => {
              this.advanceActiveMissionStep();
            },
          );
          return;
        }
        if (npcId === 'sawio' && currentStep.id === 'm5_mediate_sawio') {
          this.callbacks.onDialogueOpen({
            speakerId: agent.def.id,
            speakerName: agent.def.name,
            speakerRole: agent.def.role,
            expression: 'surprised',
            lines: [
              'E aí, conferiu o sistema no escritório? Foi o Henrique ou não foi?!',
            ],
            currentLine: 0,
            choices: [
              {
                label: 'O log provou: foi uma caixa caindo do palete, o Henrique é inocente!',
                response:
                  'Sério?! Poxa, vou lá pedir desculpa pro homem e pagar um café! Valeu pela mediação!',
                effect: 'complete_step',
              },
              {
                label: 'Fala sério, foi o vento forte da doca... mas o Henrique te deve um cafezinho!',
                response:
                  'Hahaha! Justo demais! Café pago já resolve qualquer arranhão no patrimônio!',
                effect: 'complete_step',
              },
            ],
            onFinish: () => {
              this.closeDialogue();
              this.completeActiveMission();
            },
          });
          return;
        }
      }
    }

    // Check if NPC is the giver of the active mission (intro reminder) or general humorous lines
    const lines =
      activeMission && activeMission.giverId === npcId && this.save.activeMissionStepIndex === 0
        ? [activeMission.introDialogue, ...agent.def.idleLines.slice(0, 1)]
        : [agent.def.defaultPersonality.catchphrase, ...agent.def.idleLines];

    this.openDialogue(agent, lines, 'happy');
  }

  private openDialogue(
    agent: NpcAgent,
    lines: string[],
    expression: 'neutral' | 'happy' | 'surprised' | 'annoyed',
    onFinish?: () => void,
  ) {
    this.callbacks.onDialogueOpen({
      speakerId: agent.def.id,
      speakerName: agent.def.name,
      speakerRole: agent.def.role,
      lines,
      currentLine: 0,
      expression,
      onFinish: () => {
        this.closeDialogue();
        onFinish?.();
      },
    });
  }

  public closeDialogue() {
    if (this.talkingNpcId) {
      this.npcManager.setNpcTalking(this.talkingNpcId, false, 'neutral');
      this.talkingNpcId = null;
    }
    this.callbacks.onDialogueOpen(null);
    this.setPaused(false);
  }

  private giveInventoryItem(item: InventoryItem) {
    if (!this.hasItem(item.id)) {
      this.save.inventory.push(item);
    }
  }

  private hasItem(id: string): boolean {
    return this.save.inventory.some((i) => i.id === id);
  }

  private removeItem(id: string) {
    this.save.inventory = this.save.inventory.filter((i) => i.id !== id);
    if (this.carriedItem?.id === id) {
      this.detachCarriedItem();
    }
  }

  private attachCarriedItem(item: InventoryItem) {
    this.detachCarriedItem();
    this.carriedItem = item;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xb4834e, roughness: 0.85 }),
    );
    this.playerRig.carrySocket.add(mesh);
    this.carriedMesh = mesh;
  }

  private detachCarriedItem() {
    if (this.carriedMesh && this.carriedMesh.parent) {
      this.carriedMesh.parent.remove(this.carriedMesh);
    }
    this.carriedMesh = null;
    this.carriedItem = null;
  }

  private checkMissionStepAdvance(targetType: string, targetId: string) {
    const m = getMissionById(this.save.activeMissionId);
    if (!m) return;
    const step = m.steps[this.save.activeMissionStepIndex];
    if (!step) return;
    if (step.targetType === targetType && step.targetId === targetId) {
      this.advanceActiveMissionStep();
    }
  }

  private advanceActiveMissionStep() {
    const m = getMissionById(this.save.activeMissionId);
    if (!m) return;
    if (this.save.activeMissionStepIndex + 1 < m.steps.length) {
      this.save.activeMissionStepIndex += 1;
      const nextStep = m.steps[this.save.activeMissionStepIndex];
      this.callbacks.onToast(`Novo objetivo: ${nextStep.targetLabel}`, 'info');
      this.updateMissionBeaconTarget();
      this.saveProgress();
    } else {
      this.completeActiveMission();
    }
  }

  private completeActiveMission() {
    const m = getMissionById(this.save.activeMissionId);
    if (!m) return;
    if (!this.save.completedMissionIds.includes(m.id)) {
      this.save.completedMissionIds.push(m.id);
      this.save.score += m.rewardPoints;
      if (!this.save.unlockedBadges.includes(m.rewardBadge)) {
        this.save.unlockedBadges.push(m.rewardBadge);
      }
    }
    soundEngine.playMissionComplete();
    this.callbacks.onMissionComplete(m.title, m.rewardBadge, m.rewardPoints);

    // Automatically queue next uncompleted mission
    const nextMission = MISSIONS.find((cand) => !this.save.completedMissionIds.includes(cand.id));
    this.save.activeMissionId = nextMission ? nextMission.id : null;
    this.save.activeMissionStepIndex = 0;
    this.updateMissionBeaconTarget();
    this.saveProgress();
  }

  private updateMissionBeaconTarget() {
    const m = getMissionById(this.save.activeMissionId);
    const step = m?.steps[this.save.activeMissionStepIndex];
    if (!step) {
      this.world.missionBeacon.visible = false;
      return;
    }

    // For Mission 4, point to box until carried, then point to drop zone!
    if (m?.id === 'mission_4_receiving') {
      if (this.carriedItem) {
        this.world.missionBeacon.position.set(-0.5, 0.05, 2.5);
        this.world.missionBeacon.visible = true;
        return;
      }
    }

    this.world.missionBeacon.position.set(
      step.targetPosition[0],
      0.05,
      step.targetPosition[2],
    );
    this.world.missionBeacon.visible = true;
  }

  private emitHudSnapshot(
    isRunning: boolean,
    nearby: ReturnType<GameEngine['findNearestInteractive']>,
  ) {
    const m = getMissionById(this.save.activeMissionId);
    const step = m?.steps[this.save.activeMissionStepIndex];
    const targetPos = this.world.missionBeacon.visible
      ? ([this.world.missionBeacon.position.x, 0, this.world.missionBeacon.position.z] as [number, number, number])
      : null;

    this.callbacks.onHudUpdate({
      characterName: this.playerRig.def.name,
      characterRole: this.playerRig.def.role,
      currentZone: this.world.getZoneAt(this.playerPos.x, this.playerPos.z),
      score: this.save.score,
      isRunning,
      carriedItem: this.carriedItem,
      nearbyPrompt: nearby
        ? { id: nearby.kind === 'npc' ? nearby.agent.def.id : nearby.obj.id, label: nearby.label, actionText: nearby.actionText }
        : null,
      activeMission: m && step
        ? {
            id: m.id,
            number: m.number,
            title: m.title,
            stepDescription:
              m.id === 'mission_4_receiving' && this.carriedItem
                ? 'Leve a caixa até o quadrado amarelo do Armazenamento e aperte E!'
                : step.description,
            stepIndex: this.save.activeMissionStepIndex,
            totalSteps: m.steps.length,
            targetPosition: targetPos,
          }
        : null,
      completedMissionsCount: this.save.completedMissionIds.length,
      totalMissionsCount: MISSIONS.length,
      playerPos: { x: this.playerPos.x, z: this.playerPos.z, yaw: this.playerYaw },
      npcsPos: this.npcManager.agents.map((a) => ({
        id: a.def.id,
        name: a.def.name,
        x: a.rig.root.position.x,
        z: a.rig.root.position.z,
      })),
      missionTargetPos: targetPos ? { x: targetPos[0], z: targetPos[2] } : null,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.input.detach();
    this.npcManager.dispose(this.scene);
    this.world.dispose();
    this.envTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
