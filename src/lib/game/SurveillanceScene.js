import Phaser from 'phaser';

const MAP_WIDTH = 3200;
const MAP_HEIGHT = 1802;

const mainRoute = [
	{ x: 184, y: 1803 }, { x: 368, y: 1723 }, { x: 510, y: 1658 }, { x: 616, y: 1603 },
	{ x: 732, y: 1535 }, { x: 846, y: 1451 }, { x: 955, y: 1372 }, { x: 1038, y: 1315 },
	{ x: 1123, y: 1269 }, { x: 1203, y: 1241 }, { x: 1292, y: 1225 }, { x: 1383, y: 1210 },
	{ x: 1468, y: 1204 }, { x: 1573, y: 1180 }, { x: 1667, y: 1147 }, { x: 1769, y: 1088 },
	{ x: 1874, y: 1030 }, { x: 2014, y: 941 }, { x: 2152, y: 866 }, { x: 2240, y: 807 },
	{ x: 2275, y: 764 }, { x: 2286, y: 720 }, { x: 2303, y: 668 }, { x: 2339, y: 642 },
	{ x: 2409, y: 608 }, { x: 2509, y: 579 }, { x: 2585, y: 559 }, { x: 2647, y: 541 },
	{ x: 2698, y: 518 }, { x: 2753, y: 497 }, { x: 2800, y: 464 }, { x: 2834, y: 433 },
	{ x: 2844, y: 397 }, { x: 2831, y: 369 }, { x: 2819, y: 328 }, { x: 2835, y: 310 },
	{ x: 2875, y: 277 }, { x: 2914, y: 246 }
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
		this.traceMode = new URLSearchParams(window.location.search).has('traceRoute');
		this.tracePointerId = null;
		this.tracePoints = [];
		this.traceAction = null;
		this.traceSelected = -1;
		this.traceLastTap = null;
		this.lastManualCameraMove = 0;
		this.idleAnchorX = 0;
		this.idleAnchorY = 0;
		this.handleZoomEvent = (event) => {
			this.zoom = Phaser.Math.Clamp(event.detail?.zoom ?? 1, this.getMinZoom(), 1.65);
			this.cameras.main.setZoom(this.zoom);
			this.idleAnchorX = this.cameras.main.scrollX;
			this.idleAnchorY = this.cameras.main.scrollY;
			this.lastManualCameraMove = performance.now();
			window.dispatchEvent(new CustomEvent('dis-camera-zoom-updated', { detail: { zoom: this.zoom, minZoom: this.getMinZoom() } }));
		};
	}

	getMinZoom() {
		const camera = this.cameras?.main;
		if (!camera) return 0.3;
		return Math.max(camera.width / MAP_WIDTH, camera.height / MAP_HEIGHT);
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
		this.routeDebug = new URLSearchParams(window.location.search).has('routeDebug') && !this.traceMode;
		this.drawRouteDebug();
		this.traceGraphics = this.add.graphics().setDepth(MAP_HEIGHT + 110);
		if (this.traceMode) this.setTraceMode(true);
		this.idleAnchorX = camera.scrollX;
		this.idleAnchorY = camera.scrollY;
		this.lastManualCameraMove = performance.now();
		for (const vehicle of vehicleSchedule) {
			this.createMover(vehicle.id, vehicle.texture, vehicle.frame, mainRoute, vehicle.speed, vehicle.start, vehicle.direction);
		}

		this.keys = this.input.keyboard.addKeys('W,A,S,D,R,T,C,ESC,DELETE,BACKSPACE');
		this.input.keyboard.addCapture(['W', 'A', 'S', 'D']);
		this.keys.R.on('down', () => {
			this.routeDebug = !this.routeDebug;
			this.drawRouteDebug();
		});
		this.keys.T.on('down', () => this.setTraceMode(!this.traceMode));
		this.keys.C.on('down', () => window.dispatchEvent(new CustomEvent('dis-route-trace-copy-request')));
		this.keys.DELETE.on('down', () => this.deleteSelectedTraceVertex());
		this.keys.BACKSPACE.on('down', () => this.deleteSelectedTraceVertex());
		this.keys.ESC.on('down', () => {
			if (this.traceMode) this.setTraceMode(false);
		});
		const downPointers = () => [this.input.pointer1, this.input.pointer2].filter((pointer) => pointer?.isDown);
		this.input.on('pointerdown', (pointer) => {
			if (this.traceMode) {
				this.beginTracePointer(pointer);
				return;
			}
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
			if (this.traceMode && pointer.isDown && pointer.id === this.tracePointerId) {
				if (this.traceAction === 'move' && this.traceSelected >= 0) {
					this.tracePoints[this.traceSelected] = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
					this.drawTrace();
				}
				return;
			}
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
			if (this.traceMode && pointer.id === this.tracePointerId) {
				this.endTracePointer(pointer);
				return;
			}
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
		this.handleTraceMode = (event) => {
			this.setTraceMode(Boolean(event.detail?.active));
		};
		this.handleTraceClear = () => {
			this.startNewTrace();
		};
		this.handleTraceCommand = (event) => this.runTraceCommand(event.detail?.command);
		window.addEventListener('dis-route-trace-mode', this.handleTraceMode);
		window.addEventListener('dis-route-trace-clear', this.handleTraceClear);
		window.addEventListener('dis-route-trace-command', this.handleTraceCommand);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			window.removeEventListener('dis-camera-zoom', this.handleZoomEvent);
			window.removeEventListener('dis-route-trace-mode', this.handleTraceMode);
			window.removeEventListener('dis-route-trace-clear', this.handleTraceClear);
			window.removeEventListener('dis-route-trace-command', this.handleTraceCommand);
		});
	}

	setTraceMode(active) {
		this.traceMode = active;
		this.tracePointerId = null;
		if (active) {
			this.startNewTrace();
			this.routeDebug = false;
			this.drawRouteDebug();
			this.setCameraZoom(0.15);
		} else {
			if (this.traceDrawing && this.tracePoints.length >= 2) this.finishTrace();
			this.traceDrawing = false;
		}
		this.drawTrace();
		this.publishTraceState();
	}

	startNewTrace() {
		this.tracePoints = [];
		this.traceSelected = -1;
		this.traceLastTap = null;
		this.traceDrawing = true;
		this.traceAction = null;
		this.drawTrace();
		this.publishTraceState();
	}

	finishTrace() {
		this.traceDrawing = false;
		this.traceAction = null;
		this.tracePointerId = null;
		this.traceLastTap = null;
		this.applyTraceRouteToVehicles();
		this.publishTraceState();
		this.copyTrace();
	}

	applyTraceRouteToVehicles() {
		if (this.tracePoints.length < 2) return;
		const route = this.tracePoints.map(({ x, y }) => ({ x, y }));
		for (const mover of this.movers) {
			let nearest = 0;
			let distance = Number.POSITIVE_INFINITY;
			for (let i = 0; i < route.length; i += 1) {
				const candidate = Phaser.Math.Distance.Between(mover.sprite.x, mover.sprite.y, route[i].x, route[i].y);
				if (candidate < distance) { distance = candidate; nearest = i; }
			}
			mover.route = route;
			if (nearest === route.length - 1) mover.direction = -1;
			else if (nearest === 0) mover.direction = 1;
			mover.waypoint = Phaser.Math.Clamp(nearest + mover.direction, 0, route.length - 1);
		}
	}

	deleteSelectedTraceVertex() {
		if (this.traceSelected < 0 || this.traceSelected >= this.tracePoints.length) return;
		this.tracePoints.splice(this.traceSelected, 1);
		this.traceSelected = Math.min(this.traceSelected, this.tracePoints.length - 1);
		this.drawTrace();
		if (!this.traceDrawing) this.applyTraceRouteToVehicles();
		this.publishTraceState();
	}

	runTraceCommand(command) {
		if (command === 'new') this.startNewTrace();
		if (command === 'finish') this.finishTrace();
		if (command === 'delete') this.deleteSelectedTraceVertex();
		if (command === 'exit') this.setTraceMode(false);
		if (command === 'copy') this.copyTrace();
	}

	publishTraceState() {
		window.dispatchEvent(new CustomEvent('dis-route-trace-state', {
			detail: {
				active: this.traceMode,
				drawing: Boolean(this.traceDrawing),
				selected: this.traceSelected,
				points: this.tracePoints.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }))
			}
		}));
	}

	beginTracePointer(pointer) {
		this.tracePointerId = pointer.id;
		this.traceDown = { x: pointer.x, y: pointer.y };
		this.traceAction = 'place';
		if (this.traceDrawing || this.tracePoints.length === 0) return;

		const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
		const radius = 20 / this.cameras.main.zoom;
		let nearest = -1;
		let nearestDistance = radius;
		for (let i = 0; i < this.tracePoints.length; i += 1) {
			const distance = Phaser.Math.Distance.Between(point.x, point.y, this.tracePoints[i].x, this.tracePoints[i].y);
			if (distance < nearestDistance) { nearest = i; nearestDistance = distance; }
		}
		if (nearest >= 0) {
			this.traceSelected = nearest;
			this.traceAction = 'move';
			this.publishTraceState();
			return;
		}

		let insertAt = -1;
		let bestDistance = radius;
		for (let i = 0; i < this.tracePoints.length - 1; i += 1) {
			const a = this.tracePoints[i];
			const b = this.tracePoints[i + 1];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const denominator = dx * dx + dy * dy || 1;
			const t = Phaser.Math.Clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / denominator, 0, 1);
			const distance = Phaser.Math.Distance.Between(point.x, point.y, a.x + t * dx, a.y + t * dy);
			if (distance < bestDistance) { bestDistance = distance; insertAt = i + 1; }
		}
		if (insertAt >= 0) {
			this.tracePoints.splice(insertAt, 0, point);
			this.traceSelected = insertAt;
			this.traceAction = 'move';
			this.drawTrace();
		}
		this.publishTraceState();
	}

	endTracePointer(pointer) {
		const action = this.traceAction;
		const moved = this.traceDown && Phaser.Math.Distance.Between(pointer.x, pointer.y, this.traceDown.x, this.traceDown.y) > 8;
		if (this.traceDrawing && !moved && this.traceAction === 'place') {
			const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
			const now = performance.now();
			const doubleTap = this.traceLastTap && now - this.traceLastTap.time < 360 && Phaser.Math.Distance.Between(pointer.x, pointer.y, this.traceLastTap.x, this.traceLastTap.y) < 22;
			if (doubleTap) {
				const last = this.tracePoints[this.tracePoints.length - 1];
				if (!last || Phaser.Math.Distance.Between(last.x, last.y, point.x, point.y) > 12) this.tracePoints.push(point);
				this.drawTrace();
				this.finishTrace();
			} else {
				this.tracePoints.push(point);
				this.traceSelected = this.tracePoints.length - 1;
				this.traceLastTap = { time: now, x: pointer.x, y: pointer.y };
				this.drawTrace();
				this.publishTraceState();
			}
		}
		this.tracePointerId = null;
		this.traceAction = null;
		this.traceDown = null;
		if (action === 'move') {
			if (!this.traceDrawing) this.applyTraceRouteToVehicles();
			this.publishTraceState();
		}
	}

	copyTrace() {
		if (this.tracePoints.length < 2) return;
		window.dispatchEvent(new CustomEvent('dis-route-traced', {
			detail: { points: this.tracePoints.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })) }
		}));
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

	drawTrace() {
		this.traceGraphics.clear();
		if (this.tracePoints.length === 0) return;
		this.traceGraphics.lineStyle(6, 0xffa33b, 1);
		this.traceGraphics.beginPath();
		this.traceGraphics.moveTo(this.tracePoints[0].x, this.tracePoints[0].y);
		for (const point of this.tracePoints.slice(1)) this.traceGraphics.lineTo(point.x, point.y);
		this.traceGraphics.strokePath();
		for (let i = 0; i < this.tracePoints.length; i += 1) {
			const point = this.tracePoints[i];
			const selected = i === this.traceSelected;
			this.traceGraphics.fillStyle(selected ? 0xffffff : 0xffe1a8, 1);
			this.traceGraphics.fillCircle(point.x, point.y, selected ? 13 : 9);
			this.traceGraphics.lineStyle(3, 0xff8d36, 1);
			this.traceGraphics.strokeCircle(point.x, point.y, selected ? 13 : 9);
		}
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
		this.zoom = Phaser.Math.Clamp(zoom, this.getMinZoom(), 1.65);
		this.cameras.main.setZoom(this.zoom);
		this.idleAnchorX = this.cameras.main.scrollX;
		this.idleAnchorY = this.cameras.main.scrollY;
		this.lastManualCameraMove = performance.now();
		window.dispatchEvent(new CustomEvent('dis-camera-zoom-updated', { detail: { zoom: this.zoom, minZoom: this.getMinZoom() } }));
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
