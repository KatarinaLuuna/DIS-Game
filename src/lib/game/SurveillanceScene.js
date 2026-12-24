import Phaser from 'phaser';

const MAP_WIDTH = 3200;
const MAP_HEIGHT = 1802;

const mainRoute = [
	{ x: 0, y: 1787 }, { x: 115, y: 1727 }, { x: 230, y: 1657 }, { x: 345, y: 1579 },
	{ x: 460, y: 1513 }, { x: 574, y: 1436 }, { x: 689, y: 1360 }, { x: 804, y: 1291 },
	{ x: 919, y: 1222 }, { x: 1034, y: 1168 }, { x: 1148, y: 1121 }, { x: 1263, y: 1074 },
	{ x: 1378, y: 1026 }, { x: 1493, y: 981 }, { x: 1608, y: 928 }, { x: 1723, y: 855 },
	{ x: 1837, y: 785 }, { x: 1952, y: 722 }, { x: 2067, y: 666 }, { x: 2182, y: 615 },
	{ x: 2297, y: 561 }, { x: 2412, y: 494 }, { x: 2526, y: 421 }, { x: 2641, y: 356 },
	{ x: 2756, y: 287 }, { x: 2871, y: 216 }, { x: 2986, y: 147 }, { x: 3101, y: 67 },
	{ x: 3200, y: 4 }
];

const vehicleSchedule = [
	{ id: 'NX-204', texture: 'utility-atlas', frame: 0, speed: 68, start: 14, direction: 1 },
	{ id: 'PK-03', texture: 'utility-atlas', frame: 1, speed: 61, start: 1, direction: 1 },
	{ id: 'PK-07', texture: 'utility-atlas', frame: 1, speed: 59, start: 26, direction: -1 },
	{ id: 'PK-11', texture: 'utility-atlas', frame: 1, speed: 63, start: 7, direction: -1 },
	{ id: 'SD-14', texture: 'decoy-atlas', frame: 0, speed: 57, start: 5, direction: 1 },
	{ id: 'SD-22', texture: 'decoy-atlas', frame: 0, speed: 56, start: 20, direction: -1 },
	{ id: 'SD-05', texture: 'decoy-atlas', frame: 0, speed: 60, start: 24, direction: 1 },
	{ id: 'VN-08', texture: 'decoy-atlas', frame: 1, speed: 54, start: 10, direction: -1 },
	{ id: 'VN-12', texture: 'decoy-atlas', frame: 1, speed: 55, start: 17, direction: -1 },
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
			this.zoom = Phaser.Math.Clamp(event.detail?.zoom ?? 1, 0.3, 1.65);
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
		this.routeDebug = new URLSearchParams(window.location.search).has('routeDebug');
		this.routeGraphics = this.add.graphics().setDepth(MAP_HEIGHT + 100);
		this.drawRouteDebug();
		this.idleAnchorX = camera.scrollX;
		this.idleAnchorY = camera.scrollY;
		this.lastManualCameraMove = performance.now();
		for (const vehicle of vehicleSchedule) {
			this.createMover(vehicle.id, vehicle.texture, vehicle.frame, mainRoute, vehicle.speed, vehicle.start, vehicle.direction);
		}

		this.keys = this.input.keyboard.addKeys('W,A,S,D,R');
		this.input.keyboard.addCapture(['W', 'A', 'S', 'D']);
		this.keys.R.on('down', () => {
			this.routeDebug = !this.routeDebug;
			this.drawRouteDebug();
		});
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

	drawRouteDebug() {
		this.routeGraphics.clear();
		if (!this.routeDebug) return;

		this.routeGraphics.lineStyle(5, 0xff8d36, 0.9);
		this.routeGraphics.beginPath();
		this.routeGraphics.moveTo(mainRoute[0].x, mainRoute[0].y);
		for (const point of mainRoute.slice(1)) this.routeGraphics.lineTo(point.x, point.y);
		this.routeGraphics.strokePath();
		this.routeGraphics.fillStyle(0xffc071, 1);
		for (const point of mainRoute) this.routeGraphics.fillCircle(point.x, point.y, 7);
	}

	createMover(id, texture, frame, route, speed, startIndex, direction) {
		const point = route[startIndex];
		const sprite = this.add.image(point.x, point.y, texture, frame).setOrigin(0.5).setScale(texture === 'utility-atlas' ? 0.16 : 0.15).setDepth(point.y + 5);
		const next = route[startIndex + direction];
		this.orientVehicle(sprite, next.x - point.x, next.y - point.y);
		sprite.setData('targetId', id);
		sprite.setInteractive({ useHandCursor: true });
		this.movers.push({ id, sprite, route, speed, waypoint: startIndex + direction, direction });
	}

	orientVehicle(sprite, dx, dy) {
		const travelAngle = Math.atan2(dy, dx);
		const naturalRotation = Phaser.Math.Angle.Wrap(travelAngle - 0.6);
		const mirroredRotation = Phaser.Math.Angle.Wrap(travelAngle - (Math.PI - 0.6));
		const flipX = Math.abs(mirroredRotation) < Math.abs(naturalRotation);
		sprite.setFlipX(flipX);
		sprite.rotation = flipX ? mirroredRotation : naturalRotation;
	}

	setCameraZoom(zoom) {
		this.zoom = Phaser.Math.Clamp(zoom, 0.3, 1.65);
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
		this.orientVehicle(mover.sprite, dx, dy);
		mover.sprite.setDepth(mover.sprite.y + 5);
	}
}
