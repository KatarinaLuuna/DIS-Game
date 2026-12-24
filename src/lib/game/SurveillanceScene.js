import Phaser from 'phaser';

const MAP_WIDTH = 3200;
const MAP_HEIGHT = 1802;

const mainRoute = [
	{ x: 40, y: 1785 }, { x: 230, y: 1645 }, { x: 450, y: 1500 }, { x: 690, y: 1370 },
	{ x: 930, y: 1210 }, { x: 1160, y: 1040 }, { x: 1400, y: 900 }, { x: 1640, y: 740 },
	{ x: 1880, y: 570 }, { x: 2120, y: 420 }, { x: 2380, y: 275 }, { x: 2650, y: 155 },
	{ x: 2910, y: 55 }, { x: 3160, y: 12 }
];

const vehicleSchedule = [
	{ id: 'NX-204', texture: 'utility-atlas', frame: 0, speed: 68, start: 6, direction: 1 },
	{ id: 'PK-03', texture: 'utility-atlas', frame: 1, speed: 61, start: 1, direction: 1 },
	{ id: 'PK-07', texture: 'utility-atlas', frame: 1, speed: 59, start: 12, direction: -1 },
	{ id: 'PK-11', texture: 'utility-atlas', frame: 1, speed: 63, start: 4, direction: -1 },
	{ id: 'SD-14', texture: 'decoy-atlas', frame: 0, speed: 57, start: 3, direction: 1 },
	{ id: 'SD-22', texture: 'decoy-atlas', frame: 0, speed: 56, start: 10, direction: -1 },
	{ id: 'SD-05', texture: 'decoy-atlas', frame: 0, speed: 60, start: 8, direction: 1 },
	{ id: 'VN-08', texture: 'decoy-atlas', frame: 1, speed: 54, start: 5, direction: -1 },
	{ id: 'VN-12', texture: 'decoy-atlas', frame: 1, speed: 55, start: 11, direction: -1 },
	{ id: 'VN-19', texture: 'decoy-atlas', frame: 1, speed: 58, start: 2, direction: 1 }
];

export class SurveillanceScene extends Phaser.Scene {
	constructor({ onTargetSelected }) {
		super('surveillance');
		this.onTargetSelected = onTargetSelected;
		this.movers = [];
		this.cameraSpeed = 590;
		this.zoom = 1;
		this.dragPointerId = null;
		this.dragStart = null;
		this.dragLast = null;
		this.dragMoved = false;
		this.pressedTarget = null;
		this.pinchDistance = 0;
		this.lastManualCameraMove = 0;
		this.idleAnchorX = 0;
		this.idleAnchorY = 0;
		this.handleZoomEvent = (event) => {
			this.zoom = Phaser.Math.Clamp(event.detail?.zoom ?? 1, 0.78, 1.65);
			this.cameras.main.setZoom(this.zoom);
			this.idleAnchorX = this.cameras.main.scrollX;
			this.idleAnchorY = this.cameras.main.scrollY;
			this.lastManualCameraMove = performance.now();
		};
	}

	preload() {
		this.load.image('north-ridge', '/maps/north-ridge-real.png');
		this.load.spritesheet('utility-atlas', '/sprites/oblique-vehicle-atlas.png', { frameWidth: 887, frameHeight: 887 });
		this.load.spritesheet('decoy-atlas', '/sprites/decoy-vehicle-atlas.png', { frameWidth: 887, frameHeight: 887 });
	}

	create() {
		const camera = this.cameras.main;
		camera.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
		camera.setBackgroundColor('#4e514b');
		camera.centerOn(1600, 900);

		this.add.image(0, 0, 'north-ridge').setOrigin(0).setDisplaySize(MAP_WIDTH, MAP_HEIGHT).setDepth(-10);
		this.idleAnchorX = camera.scrollX;
		this.idleAnchorY = camera.scrollY;
		this.lastManualCameraMove = performance.now();
		for (const vehicle of vehicleSchedule) {
			this.createMover(vehicle.id, vehicle.texture, vehicle.frame, mainRoute, vehicle.speed, vehicle.start, vehicle.direction);
		}

		this.keys = this.input.keyboard.addKeys('W,A,S,D');
		this.input.keyboard.addCapture(['W', 'A', 'S', 'D']);
		const downPointers = () => [this.input.pointer1, this.input.pointer2].filter((pointer) => pointer?.isDown);
		this.input.on('pointerdown', (pointer) => {
			this.lastManualCameraMove = performance.now();
			this.dragPointerId = pointer.id;
			this.dragStart = { x: pointer.x, y: pointer.y };
			this.dragLast = { x: pointer.x, y: pointer.y };
			this.dragMoved = false;
			const down = downPointers();
			if (down.length > 1) {
				this.dragMoved = true;
				this.pinchDistance = Phaser.Math.Distance.Between(down[0].x, down[0].y, down[1].x, down[1].y);
			}
		});
		this.input.on('gameobjectdown', (pointer, gameObject) => {
			this.pressedTarget = { id: gameObject.getData('targetId'), pointerId: pointer.id };
		});
		this.input.on('pointermove', (pointer) => {
			const down = downPointers();
			if (down.length > 1) {
				const distance = Phaser.Math.Distance.Between(down[0].x, down[0].y, down[1].x, down[1].y);
				if (this.pinchDistance > 0) this.setCameraZoom(this.zoom * distance / this.pinchDistance);
				this.pinchDistance = distance;
				this.dragMoved = true;
				return;
			}
			this.pinchDistance = 0;
			if (!pointer.isDown || pointer.id !== this.dragPointerId || !this.dragLast) return;
			const dx = pointer.x - this.dragLast.x;
			const dy = pointer.y - this.dragLast.y;
			if (this.dragStart && Phaser.Math.Distance.Between(pointer.x, pointer.y, this.dragStart.x, this.dragStart.y) > 6) this.dragMoved = true;
			if (this.dragMoved) {
				this.cameras.main.scrollX -= dx / this.cameras.main.zoom;
				this.cameras.main.scrollY -= dy / this.cameras.main.zoom;
				this.idleAnchorX = this.cameras.main.scrollX;
				this.idleAnchorY = this.cameras.main.scrollY;
				this.lastManualCameraMove = performance.now();
			}
			this.dragLast = { x: pointer.x, y: pointer.y };
		});
		this.input.on('pointerup', (pointer) => {
			if (this.pressedTarget?.pointerId === pointer.id && !this.dragMoved) {
				this.onTargetSelected?.({
					id: this.pressedTarget.id,
					x: Phaser.Math.Clamp(pointer.x / this.scale.width, 0.08, 0.92),
					y: Phaser.Math.Clamp(pointer.y / this.scale.height, 0.08, 0.92)
				});
			}
			this.pressedTarget = null;
			this.lastManualCameraMove = performance.now();
			const remaining = downPointers();
			if (remaining.length === 1) {
				this.dragPointerId = remaining[0].id;
				this.dragStart = { x: remaining[0].x, y: remaining[0].y };
				this.dragLast = { x: remaining[0].x, y: remaining[0].y };
			} else {
				this.dragPointerId = null;
				this.dragStart = null;
				this.dragLast = null;
				this.pinchDistance = 0;
			}
		});
		this.input.on('wheel', (_pointer, _objects, _dx, dy) => {
			this.setCameraZoom(this.zoom + (dy < 0 ? 0.08 : -0.08));
		});
		window.addEventListener('dis-camera-zoom', this.handleZoomEvent);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('dis-camera-zoom', this.handleZoomEvent));
	}

	createMover(id, texture, frame, route, speed, startIndex, direction) {
		const point = route[startIndex];
		const sprite = this.add.image(point.x, point.y, texture, frame).setOrigin(0.5).setScale(texture === 'utility-atlas' ? 0.16 : 0.15).setDepth(point.y + 5);
		sprite.setData('targetId', id);
		sprite.setInteractive({ useHandCursor: true });
		this.movers.push({ id, sprite, route, speed, waypoint: startIndex + direction, direction });
	}

	setCameraZoom(zoom) {
		this.zoom = Phaser.Math.Clamp(zoom, 0.78, 1.65);
		this.cameras.main.setZoom(this.zoom);
		this.idleAnchorX = this.cameras.main.scrollX;
		this.idleAnchorY = this.cameras.main.scrollY;
		this.lastManualCameraMove = performance.now();
		window.dispatchEvent(new CustomEvent('dis-camera-zoom-updated', { detail: { zoom: this.zoom } }));
	}

	update(_time, delta) {
		const dt = Math.min(delta, 40) / 1000;
		let x = Number(this.keys.D.isDown) - Number(this.keys.A.isDown);
		let y = Number(this.keys.S.isDown) - Number(this.keys.W.isDown);
		if (x || y) {
			const length = Math.hypot(x, y) || 1;
			this.cameras.main.scrollX += (x / length) * this.cameraSpeed * dt;
			this.cameras.main.scrollY += (y / length) * this.cameraSpeed * dt;
			this.idleAnchorX = this.cameras.main.scrollX;
			this.idleAnchorY = this.cameras.main.scrollY;
			this.lastManualCameraMove = performance.now();
		} else if (this.dragPointerId === null && performance.now() - this.lastManualCameraMove > 800) {
			const swayTime = _time / 1000;
			this.cameras.main.scrollX = this.idleAnchorX + Math.sin(swayTime * 0.46) * 5;
			this.cameras.main.scrollY = this.idleAnchorY + Math.sin(swayTime * 0.33 + 0.8) * 3;
		}

		for (const mover of this.movers) this.advanceMover(mover, dt);
	}

	advanceMover(mover, dt) {
		const target = mover.route[mover.waypoint];
		if (!target) return;
		const dx = target.x - mover.sprite.x;
		const dy = target.y - mover.sprite.y;
		const distance = Math.hypot(dx, dy);
		const step = mover.speed * dt;
		if (distance <= step) {
			mover.sprite.setPosition(target.x, target.y);
			if (mover.waypoint === mover.route.length - 1) mover.direction = -1;
			if (mover.waypoint === 0) mover.direction = 1;
			mover.waypoint += mover.direction;
			return;
		}
		mover.sprite.x += (dx / distance) * step;
		mover.sprite.y += (dy / distance) * step;
		mover.sprite.rotation = Math.atan2(dy, dx) - 0.6;
		mover.sprite.setDepth(mover.sprite.y + 5);
	}
}
