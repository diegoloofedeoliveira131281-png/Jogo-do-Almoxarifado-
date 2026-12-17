import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AnimationPose, CharacterDefinition, FacialExpression } from './types';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  mouthMesh: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  carrySocket: THREE.Group;
  customModelRoot?: THREE.Object3D;
  customMixer?: THREE.AnimationMixer;
  blinkTimer: number;
  talkPhase: number;
  def: CharacterDefinition;
}

const UNIFORM_GREEN = 0x0d8e5f;
const UNIFORM_GREY = 0x73777c;
const REFLECTIVE_SILVER = 0xd2d8de;
const BOOT_DARK = 0x222428;

export function buildCharacterRig(def: CharacterDefinition): CharacterRig {
  const root = new THREE.Group();
  root.name = `character_${def.id}`;

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const w = def.widthScale;
  const h = def.heightScale;

  const skinMat = new THREE.MeshStandardMaterial({
    color: def.skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: UNIFORM_GREEN,
    roughness: 0.82,
    metalness: 0.04,
  });
  const greyMat = new THREE.MeshStandardMaterial({
    color: UNIFORM_GREY,
    roughness: 0.86,
    metalness: 0.04,
  });
  const reflectiveMat = new THREE.MeshStandardMaterial({
    color: REFLECTIVE_SILVER,
    roughness: 0.25,
    metalness: 0.68,
    emissive: 0x1a2026,
    emissiveIntensity: 0.15,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: BOOT_DARK,
    roughness: 0.55,
    metalness: 0.12,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: def.hairColor,
    roughness: 0.78,
    metalness: 0.05,
  });

  // Contact shadow disc under feet
  const shadowGeo = new THREE.CircleGeometry(0.36 * w, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Legs (pivot at hip y = 0.78)
  const hipY = 0.78 * h;
  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.125 * w, hipY, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.088 * w, 0.24 * h, 6, 12),
      greyMat,
    );
    thigh.position.y = -0.17 * h;
    thigh.castShadow = true;
    legGroup.add(thigh);

    // Cargo pocket on outer thigh
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.045 * w, 0.14 * h, 0.11 * w),
      greyMat,
    );
    pocket.position.set(side * 0.08 * w, -0.2 * h, 0);
    pocket.castShadow = true;
    legGroup.add(pocket);

    const shinGroup = new THREE.Group();
    shinGroup.position.y = -0.34 * h;
    legGroup.add(shinGroup);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.076 * w, 0.24 * h, 6, 12),
      greyMat,
    );
    shin.position.y = -0.17 * h;
    shin.castShadow = true;
    shinGroup.add(shin);

    // Reflective pant band
    const legBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.081 * w, 0.079 * w, 0.065 * h, 14),
      reflectiveMat,
    );
    legBand.position.y = -0.18 * h;
    shinGroup.add(legBand);

    // Work boot
    const bootUpper = new THREE.Mesh(
      new THREE.BoxGeometry(0.13 * w, 0.11 * h, 0.23 * w),
      bootMat,
    );
    bootUpper.position.set(0, -0.37 * h, 0.035);
    bootUpper.castShadow = true;
    shinGroup.add(bootUpper);

    const bootToe = new THREE.Mesh(
      new THREE.SphereGeometry(0.068 * w, 10, 10),
      bootMat,
    );
    bootToe.scale.set(1, 0.75, 1.15);
    bootToe.position.set(0, -0.38 * h, 0.125);
    shinGroup.add(bootToe);

    bodyPivot.add(legGroup);
    return { legGroup, shinGroup };
  };

  const leftLegObj = makeLeg(-1);
  const rightLegObj = makeLeg(1);

  // Torso (waist at hipY)
  const torso = new THREE.Group();
  torso.position.set(0, hipY, 0);
  bodyPivot.add(torso);

  const lowerWaistWidth = def.gender === 'female' ? 0.175 * w : 0.205 * w;
  const chestWidth = def.gender === 'female' ? 0.185 * w : 0.225 * w;

  // Lower grey torso
  const lowerTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(lowerWaistWidth * 1.04, lowerWaistWidth, 0.26 * h, 16),
    greyMat,
  );
  lowerTorso.scale.set(1, 1, 0.72);
  lowerTorso.position.y = 0.14 * h;
  lowerTorso.castShadow = true;
  torso.add(lowerTorso);

  // Reflective waist band
  const waistBand = new THREE.Mesh(
    new THREE.CylinderGeometry(lowerWaistWidth * 1.06, lowerWaistWidth * 1.05, 0.055 * h, 16),
    reflectiveMat,
  );
  waistBand.scale.set(1, 1, 0.74);
  waistBand.position.y = 0.23 * h;
  torso.add(waistBand);

  // Upper green chest
  const upperChest = new THREE.Mesh(
    new THREE.CylinderGeometry(chestWidth, lowerWaistWidth * 1.05, 0.30 * h, 16),
    greenMat,
  );
  upperChest.scale.set(1, 1, 0.74);
  upperChest.position.y = 0.41 * h;
  upperChest.castShadow = true;
  torso.add(upperChest);

  // Shirt collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.088 * w, 0.025, 8, 16),
    greenMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.56 * h, 0.01);
  torso.add(collar);

  // Chest pockets (grey flaps on front)
  [-1, 1].forEach((side) => {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.095 * w, 0.11 * h, 0.02),
      greyMat,
    );
    pocket.position.set(side * 0.085 * w, 0.33 * h, 0.155 * w);
    torso.add(pocket);
  });

  // Lanyard & ID Badge matching each character
  if (def.badgeStyle !== 'none') {
    const lanyardColor = def.badgeStyle === 'blue_lanyard' ? 0x1d4ed8 : 0x1e293b;
    const lanyardMat = new THREE.MeshStandardMaterial({ color: lanyardColor, roughness: 0.7 });
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.11 * w, 0.009, 6, 16, Math.PI),
      lanyardMat,
    );
    strap.rotation.z = Math.PI;
    strap.rotation.x = -0.35;
    strap.position.set(0, 0.5 * h, 0.11 * w);
    torso.add(strap);

    const badgeColor = def.badgeStyle.includes('yellow') ? 0xfef08a : 0xf8fafc;
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.082, 0.01),
      new THREE.MeshStandardMaterial({ color: badgeColor, roughness: 0.35 }),
    );
    if (def.badgeStyle === 'yellow_clip') {
      badge.position.set(0.085 * w, 0.31 * h, 0.172 * w);
    } else if (def.badgeStyle === 'yellow_sleeve') {
      badge.position.set(0.06 * w, 0.25 * h, 0.17 * w);
    } else {
      badge.position.set(0, 0.25 * h, 0.172 * w);
    }
    torso.add(badge);
  }

  // Carry socket in front of chest for carried items
  const carrySocket = new THREE.Group();
  carrySocket.position.set(0, 0.28 * h, 0.34 * w);
  torso.add(carrySocket);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * (chestWidth + 0.04), 0.52 * h, 0);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.072 * w, 10, 10), greenMat);
    armGroup.add(shoulderBall);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062 * w, 0.17 * h, 6, 10),
      greenMat,
    );
    upperArm.position.y = -0.12 * h;
    upperArm.castShadow = true;
    armGroup.add(upperArm);

    const forearmGroup = new THREE.Group();
    forearmGroup.position.y = -0.24 * h;
    armGroup.add(forearmGroup);

    const sleeveBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065 * w, 0.063 * w, 0.045 * h, 12),
      reflectiveMat,
    );
    sleeveBand.position.y = -0.02 * h;
    forearmGroup.add(sleeveBand);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055 * w, 0.16 * h, 6, 10),
      greenMat,
    );
    forearm.position.y = -0.11 * h;
    forearm.castShadow = true;
    forearmGroup.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052 * w, 10, 10), skinMat);
    hand.position.y = -0.23 * h;
    hand.castShadow = true;
    forearmGroup.add(hand);

    // Watch on Brito / Laís
    if ((def.id === 'brito' && side === -1) || (def.id === 'lais' && side === 1)) {
      const watch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058 * w, 0.058 * w, 0.025, 12),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.3, metalness: 0.5 }),
      );
      watch.position.y = -0.19 * h;
      forearmGroup.add(watch);
    }

    torso.add(armGroup);
    return { armGroup, forearmGroup };
  };

  const leftArmObj = makeArm(-1);
  const rightArmObj = makeArm(1);

  // Neck + Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.59 * h, 0);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * w, 0.075 * w, 0.09 * h, 12), skinMat);
  neck.position.y = 0.03 * h;
  headGroup.add(neck);

  // Stylized cartoon-realistic head (matching the expressive 3D animation style in the team photo)
  const headScaleX = def.gender === 'female' ? 0.92 : 1.0 + (def.widthScale - 1) * 0.4;
  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 22, 20),
    skinMat,
  );
  headMesh.scale.set(headScaleX, 1.08, 0.98);
  headMesh.position.y = 0.21;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), skinMat);
    ear.scale.set(0.55, 1.0, 0.75);
    ear.position.set(side * 0.17 * headScaleX, 0.2, -0.01);
    headGroup.add(ear);
  });

  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), skinMat);
  nose.scale.set(0.85, 1.0, 1.15);
  nose.position.set(0, 0.20, 0.168);
  headGroup.add(nose);

  // Eyes + Pupils + Eyelids (for blinking)
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x26160e, roughness: 0.1 });
  const eyeSize = def.gender === 'female' ? 0.034 : 0.028;

  const makeEye = (side: -1 | 1) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 12, 12), eyeWhiteMat);
    eye.scale.set(1.0, 1.12, 0.7);
    eye.position.set(side * 0.064 * headScaleX, 0.235, 0.145);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(eyeSize * 0.58, 10, 10), pupilMat);
    pupil.position.set(side * 0.064 * headScaleX, 0.235, 0.162);
    headGroup.add(pupil);

    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(eyeSize * 1.08, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      skinMat,
    );
    eyelid.position.set(side * 0.064 * headScaleX, 0.238, 0.146);
    eyelid.scale.set(1, 0.1, 0.75);
    headGroup.add(eyelid);

    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.015, 0.02),
      hairMat,
    );
    brow.position.set(side * 0.064 * headScaleX, 0.28, 0.155);
    brow.rotation.z = side * -0.06;
    headGroup.add(brow);

    return eyelid;
  };

  const leftEyelid = makeEye(-1);
  const rightEyelid = makeEye(1);

  // Articulated Mouth for Expressions & Lip Sync
  const mouthMat = new THREE.MeshStandardMaterial({
    color: def.gender === 'female' ? 0xb4535a : 0x6b2d2d,
    roughness: 0.4,
  });
  const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.02), mouthMat);
  mouthMesh.position.set(0, 0.135, 0.155);
  headGroup.add(mouthMesh);

  // Glasses for Brito
  if (def.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.6 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.012), frameMat);
      rim.position.set(side * 0.064 * headScaleX, 0.235, 0.178);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.032, 0.014), lensMat);
      lens.position.copy(rim.position);
      headGroup.add(rim, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.01), frameMat);
    bridge.position.set(0, 0.24, 0.178);
    headGroup.add(bridge);
  }

  // Facial Hair
  if (def.facialHair === 'full_beard') {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
      hairMat,
    );
    beard.scale.set(headScaleX * 1.01, 1.05, 0.96);
    beard.position.set(0, 0.195, 0.012);
    headGroup.add(beard);
  } else if (def.facialHair === 'goatee_salt' || def.facialHair === 'chin_beard') {
    const goatee = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), hairMat);
    goatee.scale.set(1.05, 0.9, 0.75);
    goatee.position.set(0, 0.105, 0.135);
    headGroup.add(goatee);
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.025), hairMat);
    stache.position.set(0, 0.158, 0.16);
    headGroup.add(stache);
  } else if (def.facialHair === 'mustache_tuft') {
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.025), hairMat);
    stache.position.set(0, 0.158, 0.16);
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), hairMat);
    tuft.position.set(0, 0.098, 0.15);
    headGroup.add(stache, tuft);
  } else if (def.facialHair === 'stubble') {
    const stubbleMat = new THREE.MeshStandardMaterial({
      color: def.hairColor,
      roughness: 0.9,
      transparent: true,
      opacity: 0.45,
    });
    const stubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.166, 14, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
      stubbleMat,
    );
    stubble.scale.set(headScaleX * 1.005, 1.04, 0.96);
    stubble.position.set(0, 0.195, 0.01);
    headGroup.add(stubble);
  }

  // Hair Styles & Cap
  if (def.hairStyle === 'fade') {
    const topHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.25), hairMat);
    topHair.position.set(0, 0.37, -0.01);
    headGroup.add(topHair);
  } else if (def.hairStyle === 'wavy_side') {
    const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), hairMat);
    topHair.scale.set(1.12, 0.72, 1.06);
    topHair.position.set(0, 0.31, -0.02);
    const leftFlow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), hairMat);
    leftFlow.scale.set(0.7, 1.4, 1.0);
    leftFlow.position.set(-0.17, 0.22, -0.04);
    const rightFlow = leftFlow.clone();
    rightFlow.position.x = 0.17;
    headGroup.add(topHair, leftFlow, rightFlow);
  } else if (def.hairStyle === 'long_wavy') {
    const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), hairMat);
    topHair.scale.set(1.04, 0.85, 1.05);
    topHair.position.set(0, 0.28, -0.02);
    const backCascade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.42, 14), hairMat);
    backCascade.position.set(0, 0.07, -0.09);
    const sideLockL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 6, 8), hairMat);
    sideLockL.position.set(-0.14, 0.09, 0.03);
    const sideLockR = sideLockL.clone();
    sideLockR.position.x = 0.14;
    headGroup.add(topHair, backCascade, sideLockL, sideLockR);
  } else if (def.hairStyle === 'curly_fringe' || def.hairStyle === 'short_curly_salt') {
    const curls = new THREE.Group();
    const curlOffsets: [number, number, number, number][] = [
      [0, 0.35, 0.04, 0.11],
      [-0.08, 0.34, 0.07, 0.08],
      [0.08, 0.34, 0.07, 0.08],
      [0, 0.33, -0.06, 0.12],
      [-0.1, 0.3, -0.02, 0.085],
      [0.1, 0.3, -0.02, 0.085],
    ];
    curlOffsets.forEach(([x, y, z, r]) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), hairMat);
      c.position.set(x, y, z);
      curls.add(c);
    });
    headGroup.add(curls);
  } else if (def.hairStyle === 'neat_side' || def.hairStyle === 'parted_slick') {
    const capHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    capHair.scale.set(1.0, 0.92, 1.03);
    capHair.position.set(0, 0.23, -0.01);
    const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), hairMat);
    quiff.scale.set(1.4, 0.65, 1.0);
    quiff.position.set(0.03, 0.35, 0.07);
    headGroup.add(capHair, quiff);
  } else if (def.hairStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.72 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat,
    );
    crown.position.set(0, 0.235, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.02, 16, 1, false, -0.9, 1.8), capMat);
    brim.position.set(0, 0.275, 0.08);
    brim.rotation.x = 0.15;
    headGroup.add(crown, brim);
  } else if (def.hairStyle === 'bald') {
    // Subtle smooth specular shine on Sawio's bald head
    headMesh.material = new THREE.MeshStandardMaterial({
      color: def.skinColor,
      roughness: 0.38,
      metalness: 0.04,
    });
  }

  return {
    root,
    bodyPivot,
    torso,
    headGroup,
    mouthMesh,
    leftEyelid,
    rightEyelid,
    leftArm: leftArmObj.armGroup,
    leftForearm: leftArmObj.forearmGroup,
    rightArm: rightArmObj.armGroup,
    rightForearm: rightArmObj.forearmGroup,
    leftLeg: leftLegObj.legGroup,
    leftShin: leftLegObj.shinGroup,
    rightLeg: rightLegObj.legGroup,
    rightShin: rightLegObj.shinGroup,
    carrySocket,
    blinkTimer: Math.random() * 4,
    talkPhase: 0,
    def,
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  pose: AnimationPose,
  expression: FacialExpression,
  time: number,
  dt: number,
  isTalking: boolean,
) {
  if (rig.customMixer) {
    rig.customMixer.update(dt);
    return;
  }

  const dampRate = 10;

  // Blinking logic
  rig.blinkTimer -= dt;
  let blinkScale = 0.08;
  if (rig.blinkTimer <= 0) {
    if (rig.blinkTimer > -0.14) {
      blinkScale = 1.1;
    } else {
      rig.blinkTimer = 2.4 + Math.random() * 3.5;
    }
  }
  rig.leftEyelid.scale.y = blinkScale;
  rig.rightEyelid.scale.y = blinkScale;

  // Lip-sync & facial expression
  if (isTalking) {
    rig.talkPhase += dt * 15;
    const open = 0.9 + Math.abs(Math.sin(rig.talkPhase)) * 1.9;
    rig.mouthMesh.scale.set(1.05, open, 1);
  } else if (expression === 'happy') {
    rig.mouthMesh.scale.set(1.28, 1.35, 1);
  } else if (expression === 'surprised') {
    rig.mouthMesh.scale.set(0.75, 2.2, 1);
  } else if (expression === 'annoyed') {
    rig.mouthMesh.scale.set(0.95, 0.7, 1);
  } else {
    rig.mouthMesh.scale.set(1, 1, 1);
  }

  // Target joint angles
  let lLegX = 0;
  let rLegX = 0;
  let lShinX = 0;
  let rShinX = 0;
  let lArmX = 0;
  let lArmZ = 0.14;
  let lForeX = -0.12;
  let rArmX = 0;
  let rArmZ = -0.14;
  let rForeX = -0.12;
  let torsoX = 0;
  let torsoY = 0;
  let headX = 0;
  let headY = 0;
  let bobY = 0;

  if (pose === 'idle') {
    bobY = Math.sin(time * 2.1) * 0.015;
    lArmZ = 0.12 + Math.sin(time * 1.6) * 0.02;
    rArmZ = -0.12 - Math.sin(time * 1.6) * 0.02;
    headY = Math.sin(time * 0.8) * 0.07;
  } else if (pose === 'present') {
    bobY = Math.sin(time * 2.2) * 0.015;
    const sig = rig.def.signaturePose;
    if (sig === 'crossed') {
      lArmX = -0.85;
      lArmZ = -0.45;
      lForeX = -1.1;
      rArmX = -0.88;
      rArmZ = 0.45;
      rForeX = -1.1;
    } else if (sig === 'shaka' || sig === 'peace' || sig === 'thumbs_up') {
      rArmX = -1.35;
      rArmZ = -0.35;
      rForeX = -0.95;
      lArmZ = 0.18;
      lForeX = -0.25;
      headY = -0.08 + Math.sin(time * 1.4) * 0.05;
    } else if (sig === 'clasped') {
      lArmX = -0.55;
      lArmZ = -0.32;
      lForeX = -0.75;
      rArmX = -0.55;
      rArmZ = 0.32;
      rForeX = -0.75;
    }
  } else if (pose === 'walk') {
    const cycle = time * 7.5;
    bobY = Math.abs(Math.sin(cycle)) * 0.045;
    lLegX = Math.sin(cycle) * 0.55;
    rLegX = -Math.sin(cycle) * 0.55;
    lShinX = Math.max(0, -Math.sin(cycle)) * 0.45;
    rShinX = Math.max(0, Math.sin(cycle)) * 0.45;
    lArmX = -Math.sin(cycle) * 0.45;
    rArmX = Math.sin(cycle) * 0.45;
    lForeX = -0.3;
    rForeX = -0.3;
    torsoY = Math.sin(cycle) * 0.06;
    torsoX = 0.04;
  } else if (pose === 'run') {
    const cycle = time * 12.2;
    bobY = Math.abs(Math.sin(cycle)) * 0.085;
    lLegX = Math.sin(cycle) * 0.92;
    rLegX = -Math.sin(cycle) * 0.92;
    lShinX = Math.max(0, -Math.sin(cycle)) * 0.85;
    rShinX = Math.max(0, Math.sin(cycle)) * 0.85;
    lArmX = -Math.sin(cycle) * 0.85;
    rArmX = Math.sin(cycle) * 0.85;
    lForeX = -0.95;
    rForeX = -0.95;
    torsoX = 0.16;
    torsoY = Math.sin(cycle) * 0.1;
  } else if (pose === 'jump') {
    lLegX = -0.35;
    rLegX = 0.25;
    lShinX = 0.55;
    rShinX = 0.35;
    lArmX = -0.7;
    lArmZ = 0.5;
    rArmX = -0.7;
    rArmZ = -0.5;
    torsoX = -0.05;
  } else if (pose === 'carry') {
    const cycle = time * 6.8;
    bobY = Math.abs(Math.sin(cycle)) * 0.03;
    lLegX = Math.sin(cycle) * 0.42;
    rLegX = -Math.sin(cycle) * 0.42;
    lArmX = -1.05;
    lArmZ = -0.22;
    lForeX = -0.45;
    rArmX = -1.05;
    rArmZ = 0.22;
    rForeX = -0.45;
    torsoX = -0.05;
  } else if (pose === 'talk') {
    bobY = Math.sin(time * 3.0) * 0.02;
    rArmX = -0.75 + Math.sin(time * 6.5) * 0.28;
    rArmZ = -0.25;
    rForeX = -0.85 + Math.cos(time * 5.2) * 0.25;
    lArmX = -0.4 + Math.cos(time * 4.0) * 0.15;
    lForeX = -0.55;
    headX = Math.sin(time * 4.5) * 0.06;
    headY = Math.cos(time * 2.5) * 0.1;
  } else if (pose === 'wave') {
    rArmX = -2.35;
    rArmZ = -0.35 + Math.sin(time * 8) * 0.25;
    rForeX = -0.35 + Math.sin(time * 8) * 0.3;
    headY = Math.sin(time * 3) * 0.1;
  }

  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, bobY, dampRate, dt);
  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, torsoX, dampRate, dt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, torsoY, dampRate, dt);
  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headX, dampRate, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headY, dampRate, dt);

  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lLegX, dampRate, dt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rLegX, dampRate, dt);
  rig.leftShin.rotation.x = THREE.MathUtils.damp(rig.leftShin.rotation.x, lShinX, dampRate, dt);
  rig.rightShin.rotation.x = THREE.MathUtils.damp(rig.rightShin.rotation.x, rShinX, dampRate, dt);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, lArmX, dampRate, dt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, lArmZ, dampRate, dt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(rig.leftForearm.rotation.x, lForeX, dampRate, dt);

  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rArmX, dampRate, dt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rArmZ, dampRate, dt);
  rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, rForeX, dampRate, dt);
}

/**
 * Allows loading an external custom GLB/GLTF 3D model for any of the 9 collaborators
 * when supplied by the user, normalizing its height and enabling shadows.
 */
export async function loadCustomCharacterGLB(rig: CharacterRig, url: string): Promise<void> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;

  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const targetHeight = 1.75 * rig.def.heightScale;
  const scale = size.y > 0 ? targetHeight / size.y : 1;
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  rig.bodyPivot.visible = false;
  if (rig.customModelRoot) {
    rig.root.remove(rig.customModelRoot);
  }
  rig.customModelRoot = model;
  rig.root.add(model);

  if (gltf.animations && gltf.animations.length > 0) {
    const mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(gltf.animations[0]).play();
    rig.customMixer = mixer;
  }
}
