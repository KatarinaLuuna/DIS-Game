<script>
	import { onMount } from 'svelte';

	let booting = $state(true);
	let timeLeft = $state(120);
	let secondsElapsed = $state(0);
	let missionState = $state('active');
	let cameraZoom = $state(1);
	let feedLive = $state(false);
	let formattedTime = $derived(`${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`);

	onMount(() => {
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
			window.clearTimeout(bootTimer);
			window.clearInterval(clock);
		};
	});

	function confirmTarget() {
		if (missionState === 'active') missionState = 'confirmed';
	}

	function rescan() {
		if (missionState !== 'active') return;
		feedLive = false;
		cameraZoom = cameraZoom === 1 ? 1.13 : 1;
		window.setTimeout(() => (feedLive = true), 450);
	}
</script>

<svelte:head>
	<title>DIS — Signal Room</title>
	<meta name="description" content="A surveillance target identification game prototype." />
</svelte:head>

<main class="app-shell">
	<div class="top-rail">
		<a class="brand" href="/" aria-label="DIS home"><span class="brand-emblem">D<span>I</span>S</span><span class="brand-name">DEFENCE INTELLIGENCE<br />SYSTEMS</span></a>
		<div class="operation-tag"><span class="pulse"></span><span>OPERATION <b>GREYLINE</b></span><i></i><span>FIELD TERMINAL 04</span></div>
		<div class="connection"><span class="signal-bars"><i></i><i></i><i></i><i></i></span> SECURE LINK <b>ESTABLISHED</b></div>
	</div>

	<section class="mission-bar">
		<div class:urgent={timeLeft <= 20} class="timer-block"><span class="timer-icon">◷</span><div><small>TIME REMAINING</small><strong>{formattedTime}</strong></div></div>
		<div class="mission-title"><span class="section-label">LIVE SURVEILLANCE / MISSION 01</span><h1>Locate and verify the target</h1></div>
		<div class="mission-state"><span class:state-live={missionState === 'active'} class="state-indicator"></span><span>{missionState === 'active' ? 'MISSION IN PROGRESS' : missionState === 'confirmed' ? 'TARGET CONFIRMED' : 'TIME EXPIRED'}</span></div>
	</section>

	<div class="workspace">
		<section class="monitor-panel" aria-label="Live surveillance camera">
			<div class="monitor-topline"><div><span class="red-led"></span><b>CAM 04</b><span class="thin-divider">/</span> NORTH RIDGE SECTOR</div><div class="camera-state"><span class:offline={!feedLive} class="live-pill">{feedLive ? 'LIVE' : 'SYNCING'}</span><span>IR · 2.4 GHZ</span></div></div>
			<div class="camera-screen" style={`--zoom:${cameraZoom}`}>
				<div class="scene">
					<div class="terrain terrain-a"></div><div class="terrain terrain-b"></div><div class="terrain terrain-c"></div>
					<div class="field field-one"></div><div class="field field-two"></div><div class="field field-three"></div>
					<div class="road road-main"></div><div class="road road-branch"></div><div class="road road-side"></div>
					<div class="tree-line line-one"></div><div class="tree-line line-two"></div><div class="tree-line line-three"></div>
					<div class="building b-one"></div><div class="building b-two"></div><div class="building b-three"></div><div class="building b-four"></div><div class="building b-five"></div>
					<div class="vehicle"><span></span></div>
				</div>
				<div class="screen-shade"></div><div class="scanlines"></div><div class="screen-noise"></div>
				<div class="hud-corners corner-tl"></div><div class="hud-corners corner-tr"></div><div class="hud-corners corner-bl"></div><div class="hud-corners corner-br"></div>
				<div class="hud-top"><span>DIS / ISR <b>OPTICAL FEED</b></span><span>LAT 01°18'12.4"N &nbsp; LON 103°51'42.8"E</span><span>24 DEC 2026</span></div>
				<div class="crosshair"><i></i><i></i><span></span></div>
				<div class="target-lock"><span class="lock-label">POSSIBLE MATCH · 87%</span><i class="lock-corner lock-tl"></i><i class="lock-corner lock-tr"></i><i class="lock-corner lock-bl"></i><i class="lock-corner lock-br"></i><span class="lock-center"></span></div>
				<div class="hud-left"><span>ALT <b>1,250 M</b></span><span>HEADING <b>278° W</b></span><span>ZOOM <b>{cameraZoom === 1 ? '1.0×' : '1.3×'}</b></span></div>
				<div class="hud-right"><span>N</span><div class="compass"><i></i></div><span>W</span><span>S</span></div>
				<div class="hud-bottom"><span>TRACK <b>NX-204</b></span><span>THERMAL <b>ON</b></span><span>FRAME <b>04-{String(secondsElapsed + 128).padStart(4, '0')}</b></span></div>
				{#if missionState === 'confirmed'}<div class="result-overlay"><span>✓</span><strong>TARGET VERIFIED</strong><small>Intelligence report submitted to command.</small></div>{/if}
				{#if missionState === 'expired'}<div class="result-overlay expired-overlay"><span>!</span><strong>MISSION TIME EXPIRED</strong><small>The surveillance window has closed.</small></div>{/if}
			</div>
			<div class="monitor-controls"><div class="feed-meta"><span>FEED QUALITY <b>GOOD</b></span><span>LATENCY <b>42 MS</b></span></div><button class="rescan-button" onclick={rescan} disabled={missionState !== 'active'}><span>↻</span> RECALIBRATE FEED</button><div class="zoom-controls"><span>ZOOM</span><button aria-label="Zoom out" onclick={() => cameraZoom = 1}>−</button><button aria-label="Zoom in" onclick={() => cameraZoom = 1.13}>+</button></div></div>
		</section>

		<aside class="briefing-panel">
			<div class="briefing-heading"><div><span class="section-label">INTELLIGENCE FILE</span><h2>Target briefing</h2></div><span class="file-mark">TSK<br /><b>01</b></span></div>
			<div class="classification"><span>CLASSIFICATION</span><b>RESTRICTED</b></div>
			<div class="target-identity"><div class="target-icon">⌖</div><div><small>DESIGNATION</small><h3>Subject NX-204</h3><span>Vehicle of interest</span></div></div>
			<p class="briefing-copy">A dark utility vehicle was observed entering the North Ridge perimeter. Confirm its location and visual characteristics before the surveillance window closes.</p>
			<div class="intel-list">
				<div class="intel-row"><span class="intel-icon">▰</span><div><small>VEHICLE</small><b>Dark 4×4 utility vehicle</b></div></div>
				<div class="intel-row"><span class="intel-icon">◎</span><div><small>LAST KNOWN POSITION</small><b>Outer access road, grid 04-C</b></div></div>
				<div class="intel-row"><span class="intel-icon">➤</span><div><small>TRAVEL DIRECTION</small><b>Westbound · toward the ridge</b></div></div>
				<div class="intel-row"><span class="intel-icon">♟</span><div><small>OCCUPANTS</small><b>Two persons, estimate</b></div></div>
			</div>
			<div class="objective"><span class="objective-check">01</span><div><small>YOUR OBJECTIVE</small><p>Match the vehicle in the feed to the briefing, then confirm the target.</p></div></div>
			<button class="confirm-button" onclick={confirmTarget} disabled={missionState !== 'active'}><span>CONFIRM VISUAL MATCH</span><b>↗</b></button>
			<div class="briefing-foot"><span>REPORTING CHANNEL</span><b>COMMAND / ISR DESK</b></div>
		</aside>
	</div>

	<footer class="bottom-rail"><span>DIS <b>·</b> FIELD OPERATIONS INTERFACE</span><span>UNCLASSIFIED DEMONSTRATION BUILD <b>0.2.0</b></span><span>SYS STATUS <b class="status-good">NOMINAL</b></span></footer>

	{#if booting}
		<div class="boot-screen" aria-label="DIS system startup"><div class="boot-grid"></div><div class="boot-center"><div class="boot-logo">D<span>I</span>S</div><div class="boot-line"></div><div class="boot-text">DEFENCE INTELLIGENCE SYSTEMS</div><div class="boot-status"><span class="pulse"></span> INITIALIZING SECURE FIELD TERMINAL</div></div><div class="boot-version">TERMINAL 04 · BUILD 0.2.0</div></div>
	{/if}
</main>
