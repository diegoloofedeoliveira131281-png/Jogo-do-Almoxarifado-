export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward positive)
  sprint: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
}

export class InputManager {
  private keys = new Set<string>();
  private jumpQueued = false;
  private interactQueued = false;
  private deltaX = 0;
  private deltaY = 0;
  private isDraggingMouse = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private sensitivity = 1.0;
  private paused = false;
  private canvasEl: HTMLElement | null = null;
  private onPauseToggle?: () => void;
  private onMapToggle?: () => void;
  private onInventoryToggle?: () => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseUp: () => void;
  private boundBlur: () => void;

  constructor(callbacks?: {
    onPauseToggle?: () => void;
    onMapToggle?: () => void;
    onInventoryToggle?: () => void;
  }) {
    this.onPauseToggle = callbacks?.onPauseToggle;
    this.onMapToggle = callbacks?.onMapToggle;
    this.onInventoryToggle = callbacks?.onInventoryToggle;

    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundMouseDown = (e) => this.handleMouseDown(e);
    this.boundMouseMove = (e) => this.handleMouseMove(e);
    this.boundMouseUp = () => {
      this.isDraggingMouse = false;
    };
    this.boundBlur = () => {
      this.keys.clear();
      this.isDraggingMouse = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
    };
  }

  public attach(canvasEl: HTMLElement) {
    this.canvasEl = canvasEl;
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    canvasEl.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mouseup', this.boundMouseUp);
  }

  public detach() {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    if (this.canvasEl) {
      this.canvasEl.removeEventListener('mousedown', this.boundMouseDown);
    }
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.canvasEl = null;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.isDraggingMouse = false;
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setSensitivity(val: number) {
    this.sensitivity = Math.max(0.25, Math.min(2.5, val));
  }

  public setTouchJoystick(x: number, y: number) {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  public triggerTouchJump() {
    if (!this.paused) this.jumpQueued = true;
  }

  public triggerTouchInteract() {
    if (!this.paused) this.interactQueued = true;
  }

  public addTouchLookDelta(dx: number, dy: number) {
    if (this.paused) return;
    this.deltaX += dx * 1.45 * this.sensitivity;
    this.deltaY += dy * 1.45 * this.sensitivity;
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (e.code === 'Escape') {
      this.onPauseToggle?.();
      return;
    }
    if (this.paused) return;

    if (e.code === 'KeyM' && !e.repeat) {
      this.onMapToggle?.();
      return;
    }
    if (e.code === 'KeyI' && !e.repeat) {
      this.onInventoryToggle?.();
      return;
    }
    if (e.code === 'Space' && !e.repeat) {
      this.jumpQueued = true;
    }
    if (e.code === 'KeyE' && !e.repeat) {
      this.interactQueued = true;
    }
    this.keys.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent) {
    if (this.paused) return;
    if (e.button === 0 || e.button === 2) {
      this.isDraggingMouse = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (this.paused) return;
    if (document.pointerLockElement === this.canvasEl) {
      this.deltaX += e.movementX * this.sensitivity;
      this.deltaY += e.movementY * this.sensitivity;
    } else if (this.isDraggingMouse) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.deltaX += dx * 1.15 * this.sensitivity;
      this.deltaY += dy * 1.15 * this.sensitivity;
    }
  }

  public consumeState(): InputState {
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY -= 1;

    const moveX = Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : kbX;
    const moveY = Math.abs(this.touchMoveY) > 0.05 ? this.touchMoveY : kbY;

    const state: InputState = {
      moveX,
      moveY,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint,
      jumpPressed: this.jumpQueued,
      interactPressed: this.interactQueued,
      lookDeltaX: this.deltaX,
      lookDeltaY: this.deltaY,
    };

    this.jumpQueued = false;
    this.interactQueued = false;
    this.deltaX = 0;
    this.deltaY = 0;
    return state;
  }
}
