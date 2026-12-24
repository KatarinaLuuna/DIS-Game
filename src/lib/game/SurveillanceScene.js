import Phaser from 'phaser';

const MAP_WIDTH = 3200;
const MAP_HEIGHT = 2200;

const mainRoute = [
	{ x: 90, y: 1960 },
	{ x: 510, y: 1850 },
	{ x: 880, y: 1585 },
	{ x: 1190, y: 1460 },
	{ x: 1470, y: 1305 },
	{ x: 1780, y: 1190 },
	{ x: 2030, y: 1010 },
	{ x: 2250, y: 690 },
	{ x: 2670, y: 480 },
	{ x: 3150, y: 250 }
];

const villageRoute = [
	{ x: 580, y: 1070 },
	{ x: 800, y: 1140 },
	{ x: 1000, y: 1300 },
	{ x: 1220, y: 1450 },
	{ x: 1460, y: 1310 },
	{ x: 1740, y: 1160 },
	{ x: 1970, y: 970 },
	{ x: 2240, y: 700 }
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
		this.handleZoomEvent = (event) => {
			this.zoom = Phaser.Math.Clamp(event.detail?.zoom ?? 1, 0.78, 1.65);
			this.cameras.main.setZoom(this.zoom);
		};
	}

	preload() {
		this.load.image('north-ridge', '/maps/north-ridge.svg');
		this.load.image('target-utility', '/sprites/target-utility.svg');
		this.load.image('decoy-sedan', '/sprites/decoy-sedan.svg');
	}

	create() {
		const camera = this.cameras.main;
		camera.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
		camera.setBackgroundColor('#4e514b');
		camera.centerOn(1600, 1100);

		this.add.image(0, 0, 'north-ridge').setOrigin(0).setDepth(-10);
		this.createMover('NX-204', 'target-utility', mainRoute, 93, 3, 1);
		this.createMover('CIV-12', 'decoy-sedan', villageRoute, 68, 1, 1);

		this.keys = this.input.keyboard.addKeys('W,A,S,D');
		this.input.keyboard.addCapture(['W', 'A', 'S', 'D']);
		const downPointers = () => [this.input.pointer1, this.input.pointer2].filter((pointer) => pointer?.isDown);
		this.input.on('pointerdown', (pointer) => {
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

	createMover(id, texture, route, speed, startIndex, direction) {
		const point = route[startIndex];
		const sprite = this.add.image(point.x, point.y, texture).setOrigin(0.5).setScale(texture === 'target-utility' ? 0.78 : 0.66).setDepth(point.y + 5);
		sprite.setData('targetId', id);
		sprite.setInteractive({ useHandCursor: true });
		this.movers.push({ id, sprite, route, speed, waypoint: startIndex + direction, direction });
	}

	setCameraZoom(zoom) {
		this.zoom = Phaser.Math.Clamp(zoom, 0.78, 1.65);
		this.cameras.main.setZoom(this.zoom);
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
		mover.sprite.rotation = Math.atan2(dy, dx);
		mover.sprite.setDepth(mover.sprite.y + 5);
	}
}
