import * as THREE from 'three';
import { animateCharacterRig, CharacterRig, buildCharacterRig } from './CharacterBuilder';
import { CHARACTERS } from './characters';
import { AnimationPose, CharacterDefinition, CharacterId, FacialExpression } from './types';

export interface NpcAgent {
  def: CharacterDefinition;
  rig: CharacterRig;
  waypoints: [number, number][];
  currentWaypoint: number;
  waitTimer: number;
  pose: AnimationPose;
  expression: FacialExpression;
  isTalking: boolean;
  talkTimer: number;
  homePos: THREE.Vector3;
}

export class NpcManager {
  public agents: NpcAgent[] = [];
  private group = new THREE.Group();

  public mount(scene: THREE.Scene, playerCharacterId: CharacterId) {
    this.dispose(scene);
    this.group = new THREE.Group();
    this.group.name = 'npc_group';

    const npcDefs = CHARACTERS.filter((c) => c.id !== playerCharacterId);

    for (const def of npcDefs) {
      const rig = buildCharacterRig(def);
      const [hx, hy, hz] = def.homePosition;
      rig.root.position.set(hx, hy, hz);
      rig.root.rotation.y = def.homeYaw;

      // Small patrol loop around their sector so the warehouse feels alive
      const waypoints: [number, number][] = [
        [hx, hz],
        [hx + (def.index % 2 === 0 ? 2.1 : -2.1), hz + 1.4],
        [hx + (def.index % 2 === 0 ? 0.6 : -0.6), hz - 1.8],
      ];

      this.group.add(rig.root);
      this.agents.push({
        def,
        rig,
        waypoints,
        currentWaypoint: 0,
        waitTimer: 1.5 + (def.index % 3) * 1.2,
        pose: 'idle',
        expression: 'neutral',
        isTalking: false,
        talkTimer: 0,
        homePos: new THREE.Vector3(hx, hy, hz),
      });
    }

    scene.add(this.group);
  }

  public setNpcTalking(id: CharacterId, talking: boolean, expression: FacialExpression = 'happy') {
    const agent = this.agents.find((a) => a.def.id === id);
    if (!agent) return;
    agent.isTalking = talking;
    agent.expression = expression;
    agent.talkTimer = talking ? 4 : 0;
  }

  public update(playerPos: THREE.Vector3, time: number, dt: number) {
    for (const agent of this.agents) {
      const pos = agent.rig.root.position;
      const distToPlayer = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);

      if (agent.isTalking) {
        agent.pose = 'talk';
        // Face player while talking
        const angle = Math.atan2(playerPos.x - pos.x, playerPos.z - pos.z);
        agent.rig.root.rotation.y = lerpAngle(agent.rig.root.rotation.y, angle, dt * 8);
      } else if (distToPlayer < 3.4) {
        // React when player walks up close!
        agent.pose = distToPlayer < 2.2 ? 'present' : 'wave';
        agent.expression = 'happy';
        const angle = Math.atan2(playerPos.x - pos.x, playerPos.z - pos.z);
        agent.rig.root.rotation.y = lerpAngle(agent.rig.root.rotation.y, angle, dt * 6);
      } else {
        agent.expression = 'neutral';
        if (agent.waitTimer > 0) {
          agent.waitTimer -= dt;
          agent.pose = agent.waitTimer > 2.0 ? 'present' : 'idle';
        } else {
          const [tx, tz] = agent.waypoints[agent.currentWaypoint];
          const dx = tx - pos.x;
          const dz = tz - pos.z;
          const dist = Math.hypot(dx, dz);

          if (dist < 0.25) {
            agent.currentWaypoint = (agent.currentWaypoint + 1) % agent.waypoints.length;
            agent.waitTimer = 2.2 + Math.random() * 2.8;
            agent.pose = 'idle';
          } else {
            const speed = 1.65;
            pos.x += (dx / dist) * speed * dt;
            pos.z += (dz / dist) * speed * dt;
            const walkAngle = Math.atan2(dx, dz);
            agent.rig.root.rotation.y = lerpAngle(agent.rig.root.rotation.y, walkAngle, dt * 8);
            agent.pose = 'walk';
          }
        }
      }

      animateCharacterRig(agent.rig, agent.pose, agent.expression, time + agent.def.index, dt, agent.isTalking);
    }
  }

  public getNearestNpc(playerPos: THREE.Vector3, maxRadius = 3.2): NpcAgent | null {
    let best: NpcAgent | null = null;
    let bestDist = maxRadius;
    for (const agent of this.agents) {
      const d = Math.hypot(
        playerPos.x - agent.rig.root.position.x,
        playerPos.z - agent.rig.root.position.z,
      );
      if (d < bestDist) {
        bestDist = d;
        best = agent;
      }
    }
    return best;
  }

  public dispose(scene: THREE.Scene) {
    if (this.group.parent === scene) {
      scene.remove(this.group);
    }
    this.agents = [];
  }
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, t);
}
