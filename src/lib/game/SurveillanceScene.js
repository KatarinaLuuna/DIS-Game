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
		this.input.on('wheel', (_pointer, _objects, _dx, dy) => {
			this.zoom = Phaser.Math.Clamp(this.zoom + (dy < 0 ? 0.08 : -0.08), 0.78, 1.65);
			camera.setZoom(this.zoom);
			window.dispatchEvent(new CustomEvent('dis-camera-zoom-updated', { detail: { zoom: this.zoom } }));
		});
		window.addEventListener('dis-camera-zoom', this.handleZoomEvent);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('dis-camera-zoom', this.handleZoomEvent));
	}

	createMover(id, texture, route, speed, startIndex, direction) {
		const point = route[startIndex];
		const sprite = this.add.image(point.x, point.y, texture).setOrigin(0.5).setScale(texture === 'target-utility' ? 0.78 : 0.66).setDepth(point.y + 5);
		sprite.setInteractive({ useHandCursor: true });
		sprite.on('pointerdown', (pointer) => {
			this.onTargetSelected?.({
				id,
				x: Phaser.Math.Clamp(pointer.x / this.scale.width, 0.08, 0.92),
				y: Phaser.Math.Clamp(pointer.y / this.scale.height, 0.08, 0.92)
			});
		});
		this.movers.push({ id, sprite, route, speed, waypoint: startIndex + direction, direction });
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
