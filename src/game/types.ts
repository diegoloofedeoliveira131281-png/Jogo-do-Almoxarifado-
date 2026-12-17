export type CharacterId =
  | 'bruno'
  | 'brito'
  | 'lais'
  | 'erenildo'
  | 'saulo'
  | 'fernandinho'
  | 'diego'
  | 'henrique'
  | 'sawio';

export type AnimationPose =
  | 'present'
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'carry'
  | 'talk'
  | 'wave';

export type FacialExpression = 'neutral' | 'happy' | 'surprised' | 'annoyed';

export type PersonalityTrait = {
  humor: number; // 1-10
  agility: number; // 1-10
  organization: number; // 1-10
  catchphrase: string;
};

export interface CharacterDefinition {
  id: CharacterId;
  index: number; // 0..8 left-to-right in official photo
  name: string;
  role: string;
  sector: string;
  bio: string;
  portraitFocusX: number; // % X position in /assets/aistudio/image_ca9324b3.webp
  heightScale: number;
  widthScale: number;
  skinColor: string;
  hairColor: string;
  hairStyle:
    | 'fade'
    | 'wavy_side'
    | 'long_wavy'
    | 'curly_fringe'
    | 'short_curly_salt'
    | 'neat_side'
    | 'parted_slick'
    | 'cap'
    | 'bald';
  facialHair: 'full_beard' | 'goatee_salt' | 'none' | 'stubble' | 'mustache_tuft' | 'chin_beard';
  hasGlasses?: boolean;
  hasCap?: boolean;
  badgeStyle: 'blue_lanyard' | 'yellow_clip' | 'none' | 'yellow_sleeve' | 'dark_lanyard';
  signaturePose: 'shaka' | 'clasped' | 'crossed' | 'thumbs_up' | 'peace';
  gender: 'male' | 'female';
  defaultPersonality: PersonalityTrait;
  idleLines: string[];
  homeZone: string;
  homePosition: [number, number, number];
  homeYaw: number;
}

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface InteractiveObject {
  id: string;
  type: 'pickup' | 'cabinet' | 'door' | 'computer' | 'workbench' | 'forklift' | 'zone_drop';
  label: string;
  hint: string;
  position: [number, number, number];
  radius: number;
  itemId?: string;
  itemName?: string;
  isOpen?: boolean;
  collected?: boolean;
  visible?: boolean;
  missionTag?: string;
}

export interface MissionStep {
  id: string;
  description: string;
  targetType: 'item' | 'npc' | 'object' | 'zone';
  targetId: string;
  targetLabel: string;
  targetPosition: [number, number, number];
  completed: boolean;
}

export interface MissionDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  giverId: CharacterId;
  rewardPoints: number;
  rewardBadge: string;
  introDialogue: string;
  completionDialogue: string;
  steps: Omit<MissionStep, 'completed'>[];
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Ferramenta' | 'EPI' | 'Material' | 'Documento';
  description: string;
  carriedInHands?: boolean;
}

export interface DialogueChoice {
  label: string;
  response: string;
  effect?: 'complete_step' | 'next_step' | 'close';
}

export interface ActiveDialogue {
  speakerId: CharacterId;
  speakerName: string;
  speakerRole: string;
  lines: string[];
  currentLine: number;
  expression: FacialExpression;
  choices?: DialogueChoice[];
  onFinish?: () => void;
}

export interface GameSettings {
  graphicsQuality: 'high' | 'medium';
  mouseSensitivity: number;
  soundEnabled: boolean;
  soundVolume: number;
  forceTouchControls: boolean;
  cameraDistance: number;
}

export interface SaveGameData {
  version: number;
  savedAt: string;
  selectedCharacter: CharacterId;
  customPersonalities: Partial<Record<CharacterId, PersonalityTrait>>;
  playerPosition: [number, number, number];
  playerYaw: number;
  score: number;
  unlockedBadges: string[];
  completedMissionIds: string[];
  activeMissionId: string | null;
  activeMissionStepIndex: number;
  collectedItemIds: string[];
  inventory: InventoryItem[];
  boxesDelivered: number;
  settings: GameSettings;
}

export interface HudSnapshot {
  characterName: string;
  characterRole: string;
  currentZone: string;
  score: number;
  isRunning: boolean;
  carriedItem: InventoryItem | null;
  nearbyPrompt: {
    id: string;
    label: string;
    actionText: string;
  } | null;
  activeMission: {
    id: string;
    number: number;
    title: string;
    stepDescription: string;
    stepIndex: number;
    totalSteps: number;
    targetPosition: [number, number, number] | null;
  } | null;
  completedMissionsCount: number;
  totalMissionsCount: number;
  playerPos: { x: number; z: number; yaw: number };
  npcsPos: Array<{ id: CharacterId; name: string; x: number; z: number }>;
  missionTargetPos: { x: number; z: number } | null;
}
