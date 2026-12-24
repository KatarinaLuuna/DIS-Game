<script>
	import { onMount } from 'svelte';

	let booting = $state(true);
	let timeLeft = $state(120);
	let secondsElapsed = $state(0);
	let missionState = $state('active');
	let cameraZoom = $state(1);
	let minCameraZoom = $state(0.3);
	let feedLive = $state(false);
	let staticFlash = $state(false);
	let routeTraceMode = $state(false);
	let routeTraceDrawing = $state(false);
	let routeTraceSelected = $state(-1);
	let routeTracePoints = $state([]);
	let routeTraceCopied = $state(false);
	let gameMount;
	let game;
	let selectedTarget = $state('');
	let selectedCorrect = $state(false);
	let lockX = $state('56%');
	let lockY = $state('47%');
	let formattedTime = $derived(`${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`);

	onMount(() => {
		let destroyed = false;
		let staticTimer;
		let staticClearTimer;
		const scheduleStatic = () => {
			staticTimer = window.setTimeout(() => {
				if (destroyed) return;
				staticFlash = true;
				staticClearTimer = window.setTimeout(() => {
					staticFlash = false;
					scheduleStatic();
				}, 190);
			}, 11000 + Math.random() * 14000);
		};
		scheduleStatic();
		const targetPicked = (event) => {
			selectedTarget = event.detail.id;
			selectedCorrect = event.detail.id === 'NX-204';
			lockX = `${Math.round(event.detail.x * 100)}%`;
			lockY = `${Math.round(event.detail.y * 100)}%`;
		};
		const zoomUpdated = (event) => {
			cameraZoom = event.detail.zoom;
			if (event.detail.minZoom) minCameraZoom = event.detail.minZoom;
		};
		const traceStateUpdated = (event) => {
			routeTraceMode = Boolean(event.detail?.active);
			routeTraceDrawing = Boolean(event.detail?.drawing);
			routeTraceSelected = event.detail?.selected ?? -1;
			routeTracePoints = event.detail?.points ?? [];
			routeTraceCopied = false;
		};
		const traceSaved = (event) => {
			routeTracePoints = event.detail?.points ?? [];
			routeTraceCopied = false;
		};
		window.addEventListener('dis-target-picked', targetPicked);
		window.addEventListener('dis-camera-zoom-updated', zoomUpdated);
		window.addEventListener('dis-route-trace-state', traceStateUpdated);
		window.addEventListener('dis-route-traced', traceSaved);
		const traceCopyRequested = () => copyRouteTrace();
		window.addEventListener('dis-route-trace-copy-request', traceCopyRequested);
		routeTraceMode = new URLSearchParams(window.location.search).has('traceRoute');
		routeTraceDrawing = routeTraceMode;
		import('$lib/game/SurveillanceScene.js').then(({ SurveillanceScene }) => {
			if (destroyed) return;
			import('phaser').then((PhaserModule) => {
				if (destroyed) return;
				const Phaser = PhaserModule.default;
				game = new Phaser.Game({
					type: Phaser.AUTO,
					parent: gameMount,
					backgroundColor: '#4e514b',
					input: { activePointers: 2 },
					scale: { mode: Phaser.Scale.RESIZE, width: 900, height: 560 },
					render: { antialias: true, pixelArt: false },
					scene: [new SurveillanceScene({ onTargetSelected: (detail) => window.dispatchEvent(new CustomEvent('dis-target-picked', { detail })) })]
				});
			});
		});

		const bootTimer = window.setTimeout(() => {
			booting = false;
			feedLive = true;
		}, 1800);

		const clock = window.setInterval(() => {
			if (booting || missionState !== 'active') return;
			if (timeLeft > 0) {
				timeLeft -= 1;
				secondsElapsed += 1;
			} else {
				missionState = 'expired';
				feedLive = false;
			}
		}, 1000);

		return () => {
			destroyed = true;
			window.removeEventListener('dis-target-picked', targetPicked);
			window.removeEventListener('dis-camera-zoom-updated', zoomUpdated);
			window.removeEventListener('dis-route-trace-state', traceStateUpdated);
			window.removeEventListener('dis-route-traced', traceSaved);
			window.removeEventListener('dis-route-trace-copy-request', traceCopyRequested);
			window.clearTimeout(staticTimer);
			window.clearTimeout(staticClearTimer);
			game?.destroy(true);
			window.clearTimeout(bootTimer);
			window.clearInterval(clock);
		};
	});

	function confirmTarget() {
		if (missionState === 'active' && selectedTarget) missionState = selectedCorrect ? 'confirmed' : 'missed';
	}

	function rescan() {
		if (missionState !== 'active') return;
		feedLive = false;
		cameraZoom = cameraZoom === 1 ? 1.13 : 1;
		window.dispatchEvent(new CustomEvent('dis-camera-zoom', { detail: { zoom: cameraZoom } }));
		window.setTimeout(() => (feedLive = true), 450);
	}

	function setZoom(zoom) {
		cameraZoom = Math.max(minCameraZoom, zoom);
		window.dispatchEvent(new CustomEvent('dis-camera-zoom', { detail: { zoom: cameraZoom } }));
	}

	function routeCommand(command) {
		window.dispatchEvent(new CustomEvent('dis-route-trace-command', { detail: { command } }));
	}

	async function copyRouteTrace() {
		if (routeTracePoints.length < 2) return;
		await navigator.clipboard.writeText(JSON.stringify(routeTracePoints));
		routeTraceCopied = true;
	}
</script>

<svelte:head>
	<title>DIS — Signal Room</title>
	<meta name="description" content="A surveillance target identification game prototype." />
</svelte:head>

<main class="app-shell">
	<div class="top-rail">
		<a class="brand" href="/" aria-label="DIS home"><span class="brand-globe" aria-hidden="true"><svg viewBox="0 0 64 64" role="presentation">
			<g class="brand-orbit brand-orbit-back"><ellipse cx="32" cy="32" rx="29" ry="11" transform="rotate(-28 32 32)" /></g>
			<circle class="brand-sphere" cx="32" cy="32" r="20" />
			<ellipse class="brand-mesh" cx="32" cy="32" rx="9" ry="20" />
			<ellipse class="brand-mesh" cx="32" cy="32" rx="16" ry="20" />
			<ellipse class="brand-mesh" cx="32" cy="32" rx="20" ry="8" />
			<ellipse class="brand-mesh" cx="32" cy="32" rx="20" ry="14" />
			<path class="brand-mesh" d="M14 22 25 14 41 13 50 23 52 39 43 50 27 52 14 42 12 31 14 22ZM14 22 32 32 50 23M12 31 32 32 52 39M14 42 32 32 43 50M25 14 32 32 41 13M27 52 32 32 43 50" />
			<g class="brand-nodes"><circle cx="14" cy="22" r="1.5"/><circle cx="25" cy="14" r="1.5"/><circle cx="41" cy="13" r="1.5"/><circle cx="50" cy="23" r="1.5"/><circle cx="52" cy="39" r="1.5"/><circle cx="43" cy="50" r="1.5"/><circle cx="27" cy="52" r="1.5"/><circle cx="14" cy="42" r="1.5"/><circle cx="32" cy="32" r="1.8"/></g>
			<g class="brand-orbit brand-orbit-front"><ellipse cx="32" cy="32" rx="29" ry="11" transform="rotate(28 32 32)" /></g>
		</svg></span><span class="brand-name">DIGITAL &amp; INTELLIGENCE<br />SERVICE</span></a>
		<div class="operation-tag"><span class="pulse"></span><span>OPERATION <b>GREYLINE</b></span><i></i><span>FIELD TERMINAL 04</span></div>
		<div class="connection"><span class="signal-bars"><i></i><i></i><i></i><i></i></span> SECURE LINK <b>ESTABLISHED</b></div>
	</div>

	<section class="mission-bar">
		<div class:urgent={timeLeft <= 20} class="timer-block"><span class="timer-icon">◷</span><div><small>TIME REMAINING</small><strong>{formattedTime}</strong></div></div>
		<div class="mission-title"><span class="section-label">LIVE SURVEILLANCE / MISSION 01</span><h1>Locate and verify the target</h1></div>
		<div class="mission-state"><span class:state-live={missionState === 'active'} class="state-indicator"></span><span>{missionState === 'active' ? 'MISSION IN PROGRESS' : missionState === 'confirmed' ? 'TARGET CONFIRMED' : missionState === 'missed' ? 'TARGET MISMATCH' : 'TIME EXPIRED'}</span></div>
	</section>

	<div class="workspace">
		<section class="monitor-panel" aria-label="Live surveillance camera">
			<div class="monitor-topline"><div><span class="red-led"></span><b>CAM 04</b><span class="thin-divider">/</span> NORTH RIDGE SECTOR</div><div class="camera-state"><span class:offline={!feedLive} class="live-pill">{feedLive ? 'LIVE' : 'SYNCING'}</span><span>IR · 2.4 GHZ</span></div></div>
			<div class="camera-screen" class:trace-fullscreen={routeTraceMode} style={`--zoom:${cameraZoom};--lock-x:${lockX};--lock-y:${lockY}`}>
				<div class="phaser-mount" bind:this={gameMount} aria-label="Surveillance map. Drag to pan, pinch to zoom, and tap a vehicle to select it. On desktop, use W A S D and the mouse wheel."></div>
				{#if routeTraceMode}
					<div class="trace-toolbar">
						<div class="trace-instructions"><b>ROAD TRACE</b><span>{routeTraceDrawing ? 'Click to place vertices · double-click to finish' : `${routeTracePoints.length} vertices · drag to move · click a segment to insert`}</span></div>
						<div class="trace-actions">
							<button onclick={() => routeCommand('new')}>NEW TRACE</button>
							<button onclick={() => routeCommand('delete')} disabled={routeTraceSelected < 0}>DELETE VERTEX</button>
							<button onclick={() => routeCommand('finish')} disabled={!routeTraceDrawing || routeTracePoints.length < 2}>FINISH LINE</button>
							<button onclick={copyRouteTrace} disabled={routeTracePoints.length < 2}>{routeTraceCopied ? 'COPIED' : 'COPY COORDINATES'}</button>
							<button class="trace-exit" onclick={() => routeCommand('exit')}>EXIT TRACE</button>
						</div>
					</div>
				{/if}
				<div class="screen-shade"></div><div class="scanlines"></div><div class="screen-noise"></div><div class="signal-burst" class:active={staticFlash}></div>
				<div class="hud-corners corner-tl"></div><div class="hud-corners corner-tr"></div><div class="hud-corners corner-bl"></div><div class="hud-corners corner-br"></div>
				<div class="hud-top"><span>DIS / ISR <b>OPTICAL FEED</b></span><span>LAT 01°18'12.4"N &nbsp; LON 103°51'42.8"E</span><span>24 DEC 2026</span></div>
				<div class="crosshair"><i></i><i></i><span></span></div>
				<div class="target-lock" class:hidden={!selectedTarget || missionState !== 'active'}><span class="lock-label">SELECTED: {selectedTarget} · LOCKED</span><i class="lock-corner lock-tl"></i><i class="lock-corner lock-tr"></i><i class="lock-corner lock-bl"></i><i class="lock-corner lock-br"></i><span class="lock-center"></span></div>
				<div class="hud-left"><span>ALT <b>1,250 M</b></span><span>HEADING <b>278° W</b></span><span>ZOOM <b>{cameraZoom.toFixed(1)}×</b></span></div>
				<div class="hud-right"><span>N</span><div class="compass"><i></i></div><span>W</span><span>S</span></div>
				<div class="hud-bottom"><span>TRACK <b>NX-204</b></span><span>THERMAL <b>ON</b></span><span>FRAME <b>04-{String(secondsElapsed + 128).padStart(4, '0')}</b></span></div>
				{#if missionState === 'confirmed'}<div class="result-overlay"><span>✓</span><strong>TARGET VERIFIED</strong><small>Intelligence report submitted to command.</small></div>{/if}
				{#if missionState === 'expired'}<div class="result-overlay expired-overlay"><span>!</span><strong>MISSION TIME EXPIRED</strong><small>The surveillance window has closed.</small></div>{/if}
				{#if missionState === 'missed'}<div class="result-overlay expired-overlay"><span>!</span><strong>INCORRECT VEHICLE</strong><small>Review the briefing and locate NX-204.</small></div>{/if}
			</div>
			<div class="monitor-controls"><div class="feed-meta"><span>FEED QUALITY <b>GOOD</b></span><span>LATENCY <b>42 MS</b></span></div><button class="rescan-button" onclick={rescan} disabled={missionState !== 'active'}><span>↻</span> RECALIBRATE FEED</button><div class="zoom-controls"><span>ZOOM</span><button aria-label="Zoom out" onclick={() => setZoom(Math.max(minCameraZoom, cameraZoom - 0.15))}>−</button><button aria-label="Zoom in" onclick={() => setZoom(Math.min(1.65, cameraZoom + 0.15))}>+</button></div></div>
		</section>

		<aside class="briefing-panel">
			<div class="briefing-heading"><div><span class="section-label">INTELLIGENCE FILE</span><h2>Target briefing</h2></div><span class="file-mark">TSK<br /><b>01</b></span></div>
			<div class="classification"><span>CLASSIFICATION</span><b>RESTRICTED</b></div>
			<div class="target-identity"><div class="target-icon">⌖</div><div><small>DESIGNATION</small><h3>Subject NX-204</h3><span>Vehicle of interest</span></div></div>
			<p class="briefing-copy">Find NX-204. It is the only charcoal 4x4 with a roof rack and two visible cabin silhouettes. Decoys are pale open-bed pickups, silver sedans and gray panel vans.</p>
			<div class="intel-list">
				<div class="intel-row"><span class="intel-icon">▰</span><div><small>VEHICLE</small><b>Charcoal enclosed 4×4 with roof rack</b></div></div>
				<div class="intel-row"><span class="intel-icon">◎</span><div><small>LAST KNOWN POSITION</small><b>Village access road, grid 04-C</b></div></div>
				<div class="intel-row"><span class="intel-icon">➤</span><div><small>TRAVEL DIRECTION</small><b>Northeast · toward the ridge</b></div></div>
				<div class="intel-row"><span class="intel-icon">♟</span><div><small>OCCUPANTS</small><b>Two visible cabin silhouettes</b></div></div>
			</div>
			<div class="objective"><span class="objective-check">01</span><div><small>YOUR OBJECTIVE</small><p>Tap or click a vehicle to select it. Drag to pan and pinch to zoom on touchscreens; use WASD and the mouse wheel on desktop. Confirm the vehicle that matches NX-204.</p></div></div>
			<button class="confirm-button" onclick={confirmTarget} disabled={missionState !== 'active' || !selectedTarget}><span>CONFIRM VISUAL MATCH</span><b>↗</b></button>
			<div class="briefing-foot"><span>REPORTING CHANNEL</span><b>COMMAND / ISR DESK</b></div>
		</aside>
	</div>

	<footer class="bottom-rail"><span>DIS <b>·</b> FIELD OPERATIONS INTERFACE</span><span>UNCLASSIFIED DEMONSTRATION BUILD <b>0.2.0</b></span><span>SYS STATUS <b class="status-good">NOMINAL</b></span></footer>

	{#if booting}
		<div class="boot-screen" aria-label="DIS system startup"><div class="boot-grid"></div><div class="boot-center"><div class="boot-logo">D<span>I</span>S</div><div class="boot-line"></div><div class="boot-text">DIGITAL &amp; INTELLIGENCE SERVICE</div><div class="boot-status"><span class="pulse"></span> INITIALIZING SECURE FIELD TERMINAL</div></div><div class="boot-version">TERMINAL 04 · BUILD 0.2.0</div></div>
	{/if}
</main>

