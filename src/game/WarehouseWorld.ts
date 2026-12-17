import * as THREE from 'three';
import {
  createAsphaltTexture,
  createCardboardTexture,
  createConcreteFloorTexture,
  createHazardStripeTexture,
  createSignTexture,
} from './renderUtils';
import { AABBCollider, InteractiveObject } from './types';

export interface AnimatedProp {
  id: string;
  mesh: THREE.Object3D;
  type: 'door_hinge' | 'beacon' | 'fan';
  targetAngle?: number;
  currentAngle?: number;
}

export interface WorldBuildResult {
  group: THREE.Group;
  colliders: AABBCollider[];
  interactives: InteractiveObject[];
  interactiveMeshes: Map<string, THREE.Object3D>;
  animatedProps: AnimatedProp[];
  missionBeacon: THREE.Group;
  getZoneAt: (x: number, z: number) => string;
  dispose: () => void;
}

export function buildWarehouseWorld(renderer: THREE.WebGLRenderer): WorldBuildResult {
  const group = new THREE.Group();
  const colliders: AABBCollider[] = [];
  const interactives: InteractiveObject[] = [];
  const interactiveMeshes = new Map<string, THREE.Object3D>();
  const animatedProps: AnimatedProp[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() ?? 4;

  // Textures
  const concreteTex = track(createConcreteFloorTexture(maxAniso));
  const asphaltTex = track(createAsphaltTexture(maxAniso));
  const hazardTex = track(createHazardStripeTexture());
  const cardboardTex = track(createCardboardTexture());

  // Materials
  const concreteMat = track(
    new THREE.MeshStandardMaterial({
      map: concreteTex,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );
  const asphaltMat = track(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const grassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b5c3a,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const wallOuterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.78,
      metalness: 0.2,
    }),
  );
  const wallInnerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );
  const steelBeamMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.72,
    }),
  );
  const rackOrangeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.45,
      metalness: 0.35,
    }),
  );
  const rackBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.45,
      metalness: 0.35,
    }),
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa17445,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const cardboardMat = track(
    new THREE.MeshStandardMaterial({
      map: cardboardTex,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const hazardMat = track(
    new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.65,
      metalness: 0.1,
    }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.36,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
    }),
  );
  const greenBrandMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0d8e5f,
      roughness: 0.45,
      metalness: 0.25,
    }),
  );

  const addCollider = (
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    h = 3,
    minY = 0,
    tag?: string,
  ) => {
    colliders.push({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY,
      maxY: minY + h,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      tag,
    });
  };

  // =========================================================
  // 1. FLOORS, EXTERIOR GROUNDS & NATURAL HORIZON PERIMETER
  // =========================================================
  // Vast surrounding terrain (prevents floating box void)
  const outerGround = new THREE.Mesh(track(new THREE.PlaneGeometry(240, 240)), grassMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -0.04, 10);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Warehouse interior concrete floor: 48 x 38 (X: -24..24, Z: -20..18)
  const interiorFloor = new THREE.Mesh(track(new THREE.BoxGeometry(48, 0.1, 38)), concreteMat);
  interiorFloor.position.set(0, -0.05, -1);
  interiorFloor.receiveShadow = true;
  group.add(interiorFloor);

  // Loading Dock Concrete Apron: Z 18..26
  const dockApron = new THREE.Mesh(track(new THREE.BoxGeometry(48, 0.08, 8)), concreteMat);
  dockApron.position.set(0, -0.04, 22);
  dockApron.receiveShadow = true;
  group.add(dockApron);

  // Exterior Asphalt Parking Lot: Z 26..46
  const parkingFloor = new THREE.Mesh(track(new THREE.BoxGeometry(64, 0.06, 22)), asphaltMat);
  parkingFloor.position.set(0, -0.03, 37);
  parkingFloor.receiveShadow = true;
  group.add(parkingFloor);

  // Parking lot white stall lines
  const lineMat = track(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  for (let i = -2; i <= 4; i++) {
    const stripe = new THREE.Mesh(track(new THREE.PlaneGeometry(0.18, 5.2)), lineMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(i * 4.2, 0.015, 36.5);
    group.add(stripe);
  }

  // Painted floor walkway safety lines inside warehouse
  const yellowLineMat = track(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  const addFloorLine = (x: number, z: number, w: number, d: number) => {
    const line = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), yellowLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.012, z);
    group.add(line);
  };
  addFloorLine(-9.5, -1, 0.16, 30);
  addFloorLine(9.5, -1, 0.16, 30);
  addFloorLine(0, 6.2, 19, 0.16);
  addFloorLine(0, -10.5, 19, 0.16);

  // =========================================================
  // 2. WAREHOUSE SHELL WALLS, ROOF TRUSSES & OVERHEAD LIGHTS
  // =========================================================
  const wallHeight = 7.5;
  const makeWall = (id: string, x: number, z: number, w: number, d: number, h = wallHeight) => {
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), [
      wallOuterMat,
      wallOuterMat,
      steelBeamMat,
      steelBeamMat,
      wallInnerMat,
      wallInnerMat,
    ]);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    addCollider(id, x, z, w, d, h);
  };

  // North, West, East walls
  makeWall('wall_north', 0, -20, 48.6, 0.6);
  makeWall('wall_west', -24, -1, 0.6, 38.6);
  makeWall('wall_east', 24, -1, 0.6, 38.6);

  // South wall split around main Loading Dock Gate (X: -7..7 open!) and pedestrian door (X: 11..13 open!)
  makeWall('wall_south_left', -15.5, 18, 17, 0.6);
  makeWall('wall_south_mid', 9, 18, 4, 0.6);
  makeWall('wall_south_right', 18.5, 18, 11, 0.6);

  // Rolled-up shutter header over loading gate
  const gateHeader = new THREE.Mesh(track(new THREE.BoxGeometry(14.4, 2.5, 0.7)), steelBeamMat);
  gateHeader.position.set(0, 6.25, 18);
  group.add(gateHeader);
  const shutterRoll = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.45, 0.45, 14, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 })),
  );
  shutterRoll.rotation.z = Math.PI / 2;
  shutterRoll.position.set(0, 5.1, 18);
  group.add(shutterRoll);

  // Exterior warehouse sign above loading gate
  const mainSignTex = track(
    createSignTexture('BAGUNÇA DO ALMOXARIFADO', 'CENTRAL LOGÍSTICA · BY NexTechnologic', '#10b981', '#0b111a'),
  );
  const mainSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(12, 2.4, 0.2)),
    track(new THREE.MeshStandardMaterial({ map: mainSignTex, roughness: 0.35 })),
  );
  mainSign.position.set(0, 6.6, 18.45);
  group.add(mainSign);

  // Interior Steel Columns & Roof Trusses + High-Bay LED Strips
  const ledMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  for (let z = -15; z <= 13; z += 9) {
    // Side columns
    [-23.3, 23.3].forEach((x) => {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, wallHeight, 0.45)), steelBeamMat);
      col.position.set(x, wallHeight / 2, z);
      group.add(col);
    });
    // Overhead truss beam
    const truss = new THREE.Mesh(track(new THREE.BoxGeometry(47.4, 0.35, 0.35)), steelBeamMat);
    truss.position.set(0, wallHeight - 0.2, z);
    group.add(truss);

    // High-bay LED fixtures
    [-14, 0, 14].forEach((lx) => {
      const fixture = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.14, 0.6)), ledMat);
      fixture.position.set(lx, wallHeight - 0.45, z);
      group.add(fixture);
    });
  }

  // Translucent skylights/roof girders (leave open slightly high so camera stays comfortable)
  const roofFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(48.6, 0.25, 38.6)),
    track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, side: THREE.DoubleSide })),
  );
  roofFrame.position.set(0, wallHeight + 0.15, -1);
  group.add(roofFrame);

  // Helper to place overhead zone signs
  const addZoneSign = (x: number, y: number, z: number, rotY: number, title: string, sub: string, color: string) => {
    const tex = track(createSignTexture(title, sub, color));
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.8, 1.3, 0.12)),
      track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })),
    );
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    group.add(board);
  };

  addZoneSign(-15, 4.6, 17.6, Math.PI, 'RECEBIMENTO', 'DOCA DE MATERIAIS', '#f59e0b');
  addZoneSign(0, 4.8, -9.8, 0, 'ARMAZENAMENTO', 'PRATELEIRAS INDUSTRIAIS', '#38bdf8');
  addZoneSign(-23.5, 4.4, -4, Math.PI / 2, 'FERRAMENTAS MANUAIS', 'CHAVES · ALICATES · TORQUE', '#ef4444');
  addZoneSign(23.5, 4.4, -4, -Math.PI / 2, 'FERRAMENTAS ELÉTRICAS', '20V · BANCADA TÉCNICA', '#f97316');
  addZoneSign(17, 4.4, 17.6, Math.PI, 'EPIS & UNIFORMES', 'SEGURANÇA DO TRABALHO', '#10b981');
  addZoneSign(15.5, 4.2, -10.2, 0, 'ESCRITÓRIO ADM', 'CONTROLE & SISTEMA', '#a855f7');
  addZoneSign(-1, 4.2, -19.5, 0, 'EQUIPAMENTOS', 'BANCADAS DE TESTE', '#06b6d4');

  // =========================================================
  // 3. INDUSTRIAL PALLET RACKING (ARMAZENAMENTO)
  // =========================================================
  const buildPalletRack = (idPrefix: string, cx: number, cz: number, rotY = 0) => {
    const rack = new THREE.Group();
    rack.position.set(cx, 0, cz);
    rack.rotation.y = rotY;

    const width = 5.4;
    const depth = 1.4;
    const height = 4.2;

    // 4 upright blue posts
    [-width / 2 + 0.1, width / 2 - 0.1].forEach((px) => {
      [-depth / 2 + 0.1, depth / 2 - 0.1].forEach((pz) => {
        const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, height, 0.14)), rackBlueMat);
        post.position.set(px, height / 2, pz);
        post.castShadow = true;
        rack.add(post);
      });
    });

    // 3 shelf levels (orange beams + wood deck + cargo boxes/totes)
    [0.25, 1.65, 3.05].forEach((sy, levelIdx) => {
      [-depth / 2 + 0.08, depth / 2 - 0.08].forEach((bz) => {
        const beam = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.14, 0.08)), rackOrangeMat);
        beam.position.set(0, sy, bz);
        rack.add(beam);
      });
      const deck = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.2, 0.06, depth - 0.12)), woodMat);
      deck.position.set(0, sy + 0.06, 0);
      deck.receiveShadow = true;
      rack.add(deck);

      // Boxes on shelves
      [-1.7, 0, 1.7].forEach((bx, bIdx) => {
        if ((levelIdx + bIdx) % 4 === 3) return; // leave occasional gap for realism
        const bw = 0.95 + ((bIdx + levelIdx) % 2) * 0.25;
        const bh = 0.72 + (bIdx % 2) * 0.18;
        const boxMat =
          (levelIdx + bIdx) % 3 === 0
            ? cardboardMat
            : (levelIdx + bIdx) % 3 === 1
              ? greenBrandMat
              : rackBlueMat;
        const cargo = new THREE.Mesh(track(new THREE.BoxGeometry(bw, bh, 0.95)), boxMat);
        cargo.position.set(bx, sy + 0.09 + bh / 2, 0);
        cargo.castShadow = true;
        cargo.receiveShadow = true;
        rack.add(cargo);
      });
    });

    group.add(rack);
    if (Math.abs(Math.sin(rotY)) > 0.5) {
      addCollider(idPrefix, cx, cz, depth + 0.2, width + 0.2, height);
    } else {
      addCollider(idPrefix, cx, cz, width + 0.2, depth + 0.2, height);
    }
  };

  buildPalletRack('rack_a1', -5.2, -5.5, 0);
  buildPalletRack('rack_a2', -5.2, -1.2, 0);
  buildPalletRack('rack_b1', 4.8, -5.5, 0);
  buildPalletRack('rack_b2', 4.8, 3.2, 0);
  buildPalletRack('rack_tools_1', -18.5, -7.5, Math.PI / 2);
  buildPalletRack('rack_tools_2', -18.5, -1.0, Math.PI / 2);

  // Storage Drop Zone Pad (for Mission 4)
  const dropPadGroup = new THREE.Group();
  dropPadGroup.position.set(-0.5, 0.02, 2.5);
  const dropPad = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.04, 3.4)), hazardMat);
  dropPadGroup.add(dropPad);
  const dropInner = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.8, 2.8)),
    track(new THREE.MeshBasicMaterial({ color: 0x064e3b })),
  );
  dropInner.rotation.x = -Math.PI / 2;
  dropInner.position.y = 0.025;
  dropPadGroup.add(dropInner);
  group.add(dropPadGroup);

  interactives.push({
    id: 'zone_storage_drop',
    type: 'zone_drop',
    label: 'Zona de Armazenamento',
    hint: 'Pressione E para depositar a caixa aqui',
    position: [-0.5, 0, 2.5],
    radius: 2.5,
    visible: true,
    missionTag: 'mission_4_receiving',
  });

  // =========================================================
  // 4. RECEBIMENTO, BANCADAS, FERRAMENTAS & EPIS
  // =========================================================
  const buildWorkbench = (id: string, x: number, z: number, rotY: number, topColor = 0x334155) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;

    const top = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 0.12, 1.1)),
      track(new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.4, metalness: 0.5 })),
    );
    top.position.y = 0.96;
    top.castShadow = true;
    top.receiveShadow = true;
    bench.add(top);

    [-1.4, 1.4].forEach((lx) => {
      [-0.45, 0.45].forEach((lz) => {
        const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.95, 0.1)), steelBeamMat);
        leg.position.set(lx, 0.475, lz);
        leg.castShadow = true;
        bench.add(leg);
      });
    });

    // Lower shelf
    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 0.06, 0.95)), steelBeamMat);
    shelf.position.y = 0.25;
    bench.add(shelf);

    group.add(bench);
    if (Math.abs(Math.sin(rotY)) > 0.5) {
      addCollider(id, x, z, 1.2, 3.3, 1.2);
    } else {
      addCollider(id, x, z, 3.3, 1.2, 1.2);
    }
    return bench;
  };

  // Receiving Scale & Desk
  buildWorkbench('bench_receiving', -15.5, 11.5, 0, 0x475569);
  const scaleBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.8, 0.14, 1.8)),
    track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 })),
  );
  scaleBase.position.set(-12.2, 0.07, 13.5);
  group.add(scaleBase);

  // Manual Tools Pegboard & Bench (West)
  const pegboard = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.15, 2.2, 4.4)),
    track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 })),
  );
  pegboard.position.set(-23.5, 1.9, -4.5);
  group.add(pegboard);
  buildWorkbench('bench_manual_tools', -22.2, -4.5, Math.PI / 2, 0x991b1b);

  // Electric Tools Bench (East)
  const electricBench = buildWorkbench('bench_electric_tools', 18.5, -4, Math.PI / 2, 0x0f172a);
  // Add grinder & charger prop on top
  const grinder = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.45, 0.28, 0.35)),
    track(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.4 })),
  );
  grinder.position.set(-0.6, 1.15, 0);
  electricBench.add(grinder);

  interactives.push({
    id: 'workbench_electric',
    type: 'workbench',
    label: 'Bancada de Ferramentas Elétricas',
    hint: 'Pressione E para examinar equipamentos de 20V',
    position: [18.5, 0, -4],
    radius: 2.6,
    visible: true,
  });

  // Heavy Equipment Testing Benches (North)
  buildWorkbench('bench_equip_1', -3, -16.5, 0, 0x0e7490);
  buildWorkbench('bench_equip_2', 3, -16.5, 0, 0x0e7490);
  // Air compressor cylinder
  const compressor = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.42, 0.42, 1.4, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.6 })),
  );
  compressor.rotation.z = Math.PI / 2;
  compressor.position.set(-8.5, 0.65, -17.5);
  compressor.castShadow = true;
  group.add(compressor);
  addCollider('compressor', -8.5, -17.5, 1.6, 1.0, 1.3);

  // EPIs & Uniforms Section (South-East)
  // Uniform Clothing Rack with green/grey shirts
  const rackPole = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.08, 0.08)), steelBeamMat);
  rackPole.position.set(17.5, 1.85, 14.5);
  group.add(rackPole);
  [-1.5, 1.5].forEach((ox) => {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.85, 0.6)), steelBeamMat);
    leg.position.set(17.5 + ox, 0.925, 14.5);
    group.add(leg);
  });
  for (let i = -2; i <= 2; i++) {
    const shirtTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.45, 0.14)), greenBrandMat);
    shirtTop.position.set(17.5 + i * 0.52, 1.48, 14.5);
    const shirtBot = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.32, 0.14)),
      track(new THREE.MeshStandardMaterial({ color: 0x73777c, roughness: 0.85 })),
    );
    shirtBot.position.set(17.5 + i * 0.52, 1.12, 14.5);
    group.add(shirtTop, shirtBot);
  }
  addCollider('uniform_rack', 17.5, 14.5, 3.3, 0.8, 1.9);

  // Interactive EPI Locker Cabinet (Swinging Door!)
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(20.5, 0, 9.5);
  const cabBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.4, 2.2, 0.8)),
    track(new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.45, metalness: 0.4 })),
  );
  cabBody.position.y = 1.1;
  cabBody.castShadow = true;
  cabinetGroup.add(cabBody);

  // Hinge door on front (-Z side facing player in EPI area)
  const cabDoorPivot = new THREE.Group();
  cabDoorPivot.position.set(-0.68, 1.1, -0.41);
  const cabDoor = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.36, 2.05, 0.06)),
    track(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.38, metalness: 0.45 })),
  );
  cabDoor.position.set(0.68, 0, 0);
  cabDoorPivot.add(cabDoor);
  cabinetGroup.add(cabDoorPivot);

  // Yellow Hard Hat visible inside/on cabinet
  const helmet = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.1 })),
  );
  helmet.position.set(0, 1.45, -0.45);
  cabinetGroup.add(helmet);

  group.add(cabinetGroup);
  addCollider('cabinet_epi', 20.5, 9.5, 1.6, 1.0, 2.2);
  animatedProps.push({
    id: 'cabinet_epi',
    mesh: cabDoorPivot,
    type: 'door_hinge',
    currentAngle: 0,
    targetAngle: 0,
  });
  interactives.push({
    id: 'cabinet_epi',
    type: 'cabinet',
    label: 'Armário de EPIs',
    hint: 'Pressione E para abrir armário e pegar Kit EPI',
    position: [20.5, 0, 8.2],
    radius: 2.4,
    isOpen: false,
    visible: true,
    itemId: 'item_epi_kit',
    itemName: 'Kit EPI (Capacete + Óculos)',
    missionTag: 'mission_2_epi',
  });

  // =========================================================
  // 5. ESCRITÓRIO ADMINISTRATIVO (NORTH-EAST CORNER)
  // =========================================================
  // Glass partition walls
  const officeGlassWest = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 3.4, 9.5)), glassMat);
  officeGlassWest.position.set(9.2, 1.7, -15.2);
  group.add(officeGlassWest);
  addCollider('office_wall_w', 9.2, -15.2, 0.3, 9.5, 3.4);

  // South glass wall with doorway gap at X: 11.5..13.7
  const officeGlassSouthL = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 3.4, 0.14)), glassMat);
  officeGlassSouthL.position.set(10.3, 1.7, -10.5);
  group.add(officeGlassSouthL);
  addCollider('office_wall_sl', 10.3, -10.5, 2.2, 0.3, 3.4);

  const officeGlassSouthR = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 3.4, 0.14)), glassMat);
  officeGlassSouthR.position.set(18.8, 1.7, -10.5);
  group.add(officeGlassSouthR);
  addCollider('office_wall_sr', 18.8, -10.5, 9.8, 0.3, 3.4);

  // Interactive Swinging Office Door
  const officeDoorPivot = new THREE.Group();
  officeDoorPivot.position.set(11.4, 0, -10.5);
  const officeDoorPanel = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 2.6, 0.1)), glassMat);
  officeDoorPanel.position.set(1.05, 1.3, 0);
  const doorHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.4, 0.18)), steelBeamMat);
  doorHandle.position.set(1.85, 1.15, 0);
  officeDoorPivot.add(officeDoorPanel, doorHandle);
  group.add(officeDoorPivot);

  animatedProps.push({
    id: 'door_office',
    mesh: officeDoorPivot,
    type: 'door_hinge',
    currentAngle: 0,
    targetAngle: 0,
  });
  interactives.push({
    id: 'door_office',
    type: 'door',
    label: 'Porta do Escritório',
    hint: 'Pressione E para abrir/fechar a porta',
    position: [12.5, 0, -10.5],
    radius: 2.4,
    isOpen: false,
    visible: true,
  });

  // Office Desk & Interactive PC Terminal
  const officeDesk = buildWorkbench('office_desk', 18.2, -16.5, 0, 0x1e293b);
  const screenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    }),
  );
  const monitor = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.62, 0.06)), screenMat);
  monitor.position.set(0, 1.42, -0.2);
  const stand = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.25, 0.12)), steelBeamMat);
  stand.position.set(0, 1.12, -0.2);
  officeDesk.add(monitor, stand);

  interactives.push({
    id: 'computer_office',
    type: 'computer',
    label: 'Computador do Sistema NexTech',
    hint: 'Pressione E para acessar registro do almoxarifado',
    position: [18.2, 0, -15.4],
    radius: 2.5,
    visible: true,
    missionTag: 'mission_5_conflict',
  });

  // =========================================================
  // 6. FORKLIFT, CARTS, TRUCK & EXTERIOR YARD PROPS
  // =========================================================
  // Industrial Yellow Forklift (Empilhadeira)
  const forklift = new THREE.Group();
  forklift.position.set(-2.5, 0, 13.5);
  forklift.rotation.y = 0.45;
  const fkYellow = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 }));
  const fkBlack = track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65, metalness: 0.2 }));

  const fkBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.95, 2.3)), fkYellow);
  fkBody.position.set(0, 0.72, 0);
  fkBody.castShadow = true;
  forklift.add(fkBody);

  const fkCage = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 1.2, 1.35)), fkBlack);
  fkCage.material = track(new THREE.MeshStandardMaterial({ color: 0x18181b, wireframe: true }));
  fkCage.position.set(0, 1.78, -0.1);
  forklift.add(fkCage);

  const fkRoof = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.08, 1.4)), fkBlack);
  fkRoof.position.set(0, 2.38, -0.1);
  forklift.add(fkRoof);

  // Mast & Forks
  [-0.38, 0.38].forEach((mx) => {
    const mast = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.6, 0.14)), fkBlack);
    mast.position.set(mx, 1.4, 1.25);
    const prong = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.06, 1.35)), fkBlack);
    prong.position.set(mx, 0.22, 1.9);
    forklift.add(mast, prong);
  });

  // Wheels
  [-0.75, 0.75].forEach((wx) => {
    [-0.78, 0.75].forEach((wz) => {
      const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14)), fkBlack);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz);
      forklift.add(wheel);
    });
  });

  group.add(forklift);
  addCollider('forklift_1', -2.5, 13.5, 2.2, 3.6, 2.4);
  interactives.push({
    id: 'forklift_1',
    type: 'forklift',
    label: 'Empilhadeira #07',
    hint: 'Pressione E para inspecionar e buzinar',
    position: [-2.5, 0, 13.5],
    radius: 3.1,
    visible: true,
  });

  // Delivery Box Truck (Caminhão Baú NexTechnologic) at Loading Dock
  const truck = new THREE.Group();
  truck.position.set(-14, 0, 25);
  truck.rotation.y = Math.PI / 2;

  const truckBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.6, 2.8, 6.2)),
    track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.15 })),
  );
  truckBox.position.set(0, 2.0, -0.8);
  truckBox.castShadow = true;
  truck.add(truckBox);

  // Green stripe on truck
  const truckStripe = new THREE.Mesh(track(new THREE.BoxGeometry(2.64, 0.55, 6.22)), greenBrandMat);
  truckStripe.position.set(0, 1.95, -0.8);
  truck.add(truckStripe);

  const truckCab = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.4, 2.1, 2.2)),
    track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.2 })),
  );
  truckCab.position.set(0, 1.55, 3.5);
  truckCab.castShadow = true;
  truck.add(truckCab);

  const windshield = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.15, 0.85, 0.1)),
    track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 })),
  );
  windshield.position.set(0, 1.95, 4.58);
  truck.add(windshield);

  [-1.25, 1.25].forEach((wx) => {
    [-2.8, -0.2, 3.4].forEach((wz) => {
      const tw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.48, 0.32, 14)), fkBlack);
      tw.rotation.z = Math.PI / 2;
      tw.position.set(wx, 0.48, wz);
      truck.add(tw);
    });
  });

  group.add(truck);
  addCollider('delivery_truck', -14, 25, 9.6, 3.0, 3.4);

  // Parked Cars in Estacionamento
  const buildParkedCar = (id: string, x: number, z: number, colorHex: number) => {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    const bodyMat = track(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.55 }));
    const chassis = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.72, 4.2)), bodyMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.62, 2.2)), bodyMat);
    cabin.position.set(0, 1.25, -0.15);
    cabin.castShadow = true;
    car.add(chassis, cabin);
    [-0.98, 0.98].forEach((wx) => {
      [-1.3, 1.3].forEach((wz) => {
        const w = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12)), fkBlack);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.32, wz);
        car.add(w);
      });
    });
    group.add(car);
    addCollider(id, x, z, 2.2, 4.4, 1.8);
  };
  buildParkedCar('parked_car_1', 12.6, 36.5, 0x2563eb);
  buildParkedCar('parked_car_2', 4.2, 36.5, 0xdc2626);

  // Exterior Utility Cart (The scratched cart from Mission 5!)
  const cartGroup = new THREE.Group();
  cartGroup.position.set(2.2, 0, 24.5);
  const cartDeck = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.1, 1.8)), rackBlueMat);
  cartDeck.position.y = 0.25;
  const cartHandle = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.95, 0.08)), steelBeamMat);
  cartHandle.position.set(0, 0.72, -0.85);
  cartGroup.add(cartDeck, cartHandle);
  group.add(cartGroup);
  addCollider('utility_cart', 2.2, 24.5, 1.3, 1.9, 1.2);

  // Perimeter Outdoor Industrial Fence & Trees (no empty void)
  const fenceMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.4 }));
  const makePerimeterWall = (id: string, x: number, z: number, w: number, d: number) => {
    const f = new THREE.Mesh(track(new THREE.BoxGeometry(w, 2.2, d)), fenceMat);
    f.position.set(x, 1.1, z);
    f.castShadow = true;
    group.add(f);
    addCollider(id, x, z, w, d, 2.4);
  };
  makePerimeterWall('yard_south', 0, 46, 66, 0.5);
  makePerimeterWall('yard_west', -32, 32, 0.5, 28);
  makePerimeterWall('yard_east', 32, 32, 0.5, 28);

  // Trees around the exterior perimeter
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 }));
  const foliageMat = track(new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.85 }));
  const treeCoords: [number, number][] = [
    [-30, 22], [-30, 34], [-28, 44], [29, 24], [30, 38], [24, 45], [-12, 45], [10, 45],
  ];
  treeCoords.forEach(([tx, tz]) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.38, 2.4, 8)), trunkMat);
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    const crown1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.6, 1)), foliageMat);
    crown1.position.y = 3.2;
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.2, 1)), foliageMat);
    crown2.position.set(0.6, 4.1, 0.4);
    tree.add(trunk, crown1, crown2);
    group.add(tree);
  });

  // =========================================================
  // 7. MISSION PICKUP ITEMS (PHYSICAL 3D PROPS)
  // =========================================================
  const addPickupProp = (
    id: string,
    label: string,
    hint: string,
    itemId: string,
    itemName: string,
    pos: [number, number, number],
    mesh: THREE.Object3D,
    missionTag: string,
  ) => {
    mesh.position.set(pos[0], pos[1], pos[2]);
    group.add(mesh);
    interactiveMeshes.set(id, mesh);
    interactives.push({
      id,
      type: 'pickup',
      label,
      hint,
      position: pos,
      radius: 2.2,
      itemId,
      itemName,
      collected: false,
      visible: true,
      missionTag,
    });
  };

  // Mission 1: Chave Torquímetro Digital on Manual Tools Shelf
  const torqueWrench = new THREE.Group();
  const handle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 })),
  );
  handle.rotation.z = Math.PI / 2;
  const headWrench = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.5 })),
  );
  headWrench.position.set(0.32, 0, 0);
  torqueWrench.add(handle, headWrench);
  addPickupProp(
    'pickup_torque_wrench',
    'Chave Torquímetro Digital',
    'Pressione E para pegar a Chave Torquímetro',
    'item_torque_wrench',
    'Chave Torquímetro Digital',
    [-18.5, 1.82, -6.5],
    torqueWrench,
    'mission_1_torque',
  );

  // Mission 3: Parafusadeira 20V hidden behind crates near truck in Carga e Descarga
  const crateCover1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.1, 1.1)), cardboardMat);
  crateCover1.position.set(-19.5, 0.55, 21.5);
  crateCover1.castShadow = true;
  group.add(crateCover1);
  addCollider('crate_cover_1', -19.5, 21.5, 1.15, 1.15, 1.2);

  const drillGroup = new THREE.Group();
  const drillBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.34, 0.18, 0.12)),
    track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.2 })),
  );
  const drillGrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.22, 0.1)), fkBlack);
  drillGrip.position.set(-0.06, -0.15, 0);
  drillGroup.add(drillBody, drillGrip);
  addPickupProp(
    'pickup_drill_20v',
    'Parafusadeira Industrial 20V',
    'Pressione E para recuperar a Parafusadeira',
    'item_drill_20v',
    'Parafusadeira Industrial 20V',
    [-18.2, 0.35, 20.6],
    drillGroup,
    'mission_3_drill',
  );

  // Mission 4: 3 Incoming Cardboard Boxes in Recebimento de Materiais
  const boxSpots: [string, [number, number, number]][] = [
    ['pickup_box_1', [-13.5, 0.4, 10.5]],
    ['pickup_box_2', [-15.2, 0.4, 14.5]],
    ['pickup_box_3', [-11.4, 0.4, 15.2]],
  ];
  boxSpots.forEach(([id, pos], idx) => {
    const boxMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.75, 0.75)), cardboardMat);
    boxMesh.castShadow = true;
    addPickupProp(
      id,
      `Caixa Recebida #${idx + 1}`,
      'Pressione E para carregar até o Armazenamento',
      id,
      `Caixa Recebida #${idx + 1}`,
      pos,
      boxMesh,
      'mission_4_receiving',
    );
  });

  // =========================================================
  // 8. FLOATING MISSION BEACON RING
  // =========================================================
  const missionBeacon = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.85, 0.06, 10, 28)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.5,
      }),
    ),
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.08;

  const beaconDiamond = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.28, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.2,
      }),
    ),
  );
  beaconDiamond.position.y = 2.6;
  missionBeacon.add(beaconRing, beaconDiamond);
  group.add(missionBeacon);
  animatedProps.push({ id: 'mission_beacon', mesh: beaconDiamond, type: 'beacon' });

  // Zone lookup helper
  const getZoneAt = (x: number, z: number): string => {
    if (z > 27) return 'Estacionamento';
    if (z > 18) return 'Área de Carga e Descarga';
    if (x > 9 && z < -10.5) return 'Escritório Administrativo';
    if (x < -9.5 && z > 5) return 'Recebimento de Materiais';
    if (x < -9.5 && z <= 5) return 'Ferramentas Manuais';
    if (x > 9.5 && z <= 5) return 'Ferramentas Elétricas';
    if (x > 9.5 && z > 5) return 'EPIs & Uniformes';
    if (z < -10.5) return 'Equipamentos & Bancadas';
    return 'Armazenamento & Prateleiras';
  };

  return {
    group,
    colliders,
    interactives,
    interactiveMeshes,
    animatedProps,
    missionBeacon,
    getZoneAt,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
