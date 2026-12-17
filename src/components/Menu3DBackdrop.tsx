import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { animateCharacterRig, buildCharacterRig, CharacterRig } from '../game/CharacterBuilder';
import { CHARACTERS } from '../game/characters';
import {
  afterDraw,
  applyRoomEnvironment,
  createConcreteFloorTexture,
  createStudioRenderer,
  detectSoftwareWebGL,
} from '../game/renderUtils';

export function Menu3DBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createStudioRenderer(container, isSoftwareGl, 'high');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c131d);
    scene.fog = new THREE.FogExp2(0x0c131d, 0.042);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      80,
    );
    camera.position.set(0, 2.35, 11.4);

    const envTex = applyRoomEnvironment(renderer, scene);

    // Studio & Industrial Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.65);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e0, 1.8);
    key.position.set(6, 11, 9);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x10b981, 1.15);
    rim.position.set(-7, 5, -6);
    scene.add(rim);

    const amberSpot = new THREE.PointLight(0xf59e0b, 3.5, 18);
    amberSpot.position.set(3.5, 4.5, 2.5);
    scene.add(amberSpot);

    // Concrete warehouse stage floor
    const floorTex = createConcreteFloorTexture(4);
    floorTex.repeat.set(6, 6);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.15 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Background industrial racks & crates silhouette
    const rackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.4 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xb4834e, roughness: 0.85 });

    [-6.5, 6.5].forEach((rx) => {
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.2, 0.16), rackMat);
      postL.position.set(rx - 2, 2.6, -4.5);
      const postR = postL.clone();
      postR.position.x = rx + 2;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.2), orangeMat);
      beam.position.set(rx, 2.1, -4.5);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.0), boxMat);
      crate.position.set(rx - 0.6, 2.75, -4.5);
      scene.add(postL, postR, beam, crate);
    });

    // Spawn all 9 official characters in a cinematic semicircle!
    const rigs: CharacterRig[] = CHARACTERS.map((def, idx) => {
      const rig = buildCharacterRig(def);
      const offset = idx - 4; // -4..4
      const x = offset * 1.18 + 1.8; // shifted slightly right so left menu panel never obscures them
      const z = Math.abs(offset) * 0.28 - 1.2;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = -0.22 - offset * 0.06;
      scene.add(rig.root);
      return rig;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    const handleResize = () => {
      if (disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      // Smooth cinematic camera drift
      camera.position.x = Math.sin(elapsed * 0.28) * 0.85;
      camera.position.y = 2.2 + Math.cos(elapsed * 0.22) * 0.14;
      camera.lookAt(1.5, 1.15, -1.0);

      rigs.forEach((rig, idx) => {
        animateCharacterRig(rig, 'present', 'happy', elapsed + idx * 0.5, dt, false);
      });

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
      floorTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="fixed inset-0 z-0" />;
}
