import * as THREE from 'three';

const _desiredPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export class ThirdPersonCamera {
  public yaw = 0; // camera orbit angle around Y
  public pitch = 0.28; // elevation angle
  public distance = 5.2;
  private currentPos = new THREE.Vector3(0, 4, 20);
  private currentLook = new THREE.Vector3(0, 1.3, 14);
  private baseFov = 58;

  public setBaseDistance(dist: number) {
    this.distance = THREE.MathUtils.clamp(dist, 3.2, 8.5);
  }

  public snapToTarget(targetPos: THREE.Vector3, yaw: number) {
    this.yaw = yaw;
    const horiz = Math.cos(this.pitch) * this.distance;
    const vert = Math.sin(this.pitch) * this.distance;
    this.currentPos.set(
      targetPos.x - Math.sin(this.yaw) * horiz,
      targetPos.y + 1.55 + vert,
      targetPos.z - Math.cos(this.yaw) * horiz,
    );
    this.currentLook.set(targetPos.x, targetPos.y + 1.35, targetPos.z);
  }

  public update(
    camera: THREE.PerspectiveCamera,
    targetPos: THREE.Vector3,
    lookDeltaX: number,
    lookDeltaY: number,
    isRunning: boolean,
    dt: number,
  ) {
    this.yaw -= lookDeltaX * 0.0045;
    this.pitch = THREE.MathUtils.clamp(this.pitch + lookDeltaY * 0.0038, -0.1, 1.05);

    const horiz = Math.cos(this.pitch) * this.distance;
    const vert = Math.sin(this.pitch) * this.distance;

    // Camera positioned behind target along -yaw forward vector
    let camX = targetPos.x - Math.sin(this.yaw) * horiz;
    let camY = targetPos.y + 1.55 + vert;
    let camZ = targetPos.z - Math.cos(this.yaw) * horiz;

    // Keep camera inside warehouse / yard safe bounds so walls/ceiling don't occlude player
    if (targetPos.z < 18.2) {
      camX = THREE.MathUtils.clamp(camX, -23.1, 23.1);
      camZ = THREE.MathUtils.clamp(camZ, -19.1, 21.5);
      camY = THREE.MathUtils.clamp(camY, 0.7, 6.7);
    } else {
      camX = THREE.MathUtils.clamp(camX, -31.0, 31.0);
      camZ = THREE.MathUtils.clamp(camZ, 15.0, 45.0);
      camY = THREE.MathUtils.clamp(camY, 0.7, 9.5);
    }

    _desiredPos.set(camX, camY, camZ);
    _lookTarget.set(targetPos.x, targetPos.y + 1.35, targetPos.z);

    this.currentPos.x = THREE.MathUtils.damp(this.currentPos.x, _desiredPos.x, 11, dt);
    this.currentPos.y = THREE.MathUtils.damp(this.currentPos.y, _desiredPos.y, 11, dt);
    this.currentPos.z = THREE.MathUtils.damp(this.currentPos.z, _desiredPos.z, 11, dt);

    this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, _lookTarget.x, 14, dt);
    this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, _lookTarget.y, 14, dt);
    this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, _lookTarget.z, 14, dt);

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    const targetFov = isRunning ? this.baseFov + 5.5 : this.baseFov;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
      camera.updateProjectionMatrix();
    }
  }
}
