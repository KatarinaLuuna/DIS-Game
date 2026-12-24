<script>
	import { cases, dailyRule } from '$lib/cases.js';

	let caseIndex = $state(0);
	let decided = $state(false);
	let lastDecision = $state('');
	let correct = $state(0);
	let errors = $state(0);
	let credits = $derived(20 + correct * 5 - errors * 3);
	let currentCase = $derived(cases[caseIndex % cases.length]);

	function decide(admit) {
		if (decided) return;
		lastDecision = admit ? 'admit' : 'deny';
		if (admit === currentCase.shouldAdmit) correct += 1;
		else errors += 1;
		decided = true;
	}

	function nextCase() {
		caseIndex += 1;
		decided = false;
		lastDecision = '';
	}
</script>

<svelte:head>
	<title>DisGame — Border Office</title>
	<meta name="description" content="A document inspection game prototype." />
</svelte:head>

<main class="game-shell">
	<header class="topbar">
		<a class="brand" href="/" aria-label="DisGame home"><span class="brand-mark">D</span><span>DISGAME</span></a>
		<div class="shift-label"><span class="live-dot"></span> BORDER OFFICE <span class="divider">/</span> DAY 01</div>
		<div class="top-stats"><span>CASE <b>{String(caseIndex + 1).padStart(2, '0')}</b></span><span>CREDITS <b>{credits}</b></span><button class="icon-button" aria-label="Settings">⚙</button></div>
	</header>

	<section class="desk-layout">
		<aside class="side-panel rules-panel">
			<div class="panel-kicker">TODAY’S BRIEFING</div>
			<h1>Entry rules</h1>
			<div class="rule-card"><span class="rule-icon">✓</span><p>{dailyRule}</p></div>
			<div class="rule-note"><span class="tiny-icon">i</span><p>Check the issuing country and passport expiry before making a decision.</p></div>
			<div class="shift-progress">
				<div class="progress-heading"><span>SHIFT PROGRESS</span><b>{Math.min(caseIndex, 4)} / 4</b></div>
				<div class="progress-track"><span style={`width: ${Math.min(caseIndex, 4) / 4 * 100}%`}></span></div>
				<div class="mini-stats"><div><span class="stat-number">{correct}</span><span>Correct</span></div><div><span class="stat-number error">{errors}</span><span>Mistakes</span></div></div>
			</div>
			<div class="tip"><span>✦</span><p>Take your time. A careful inspection keeps the office running.</p></div>
		</aside>

		<section class="inspection-area" aria-label="Document inspection desk">
			<div class="desk-caption"><span>INSPECTION DESK</span><span>LOCAL TIME <b>09:14</b></span></div>
			<div class="document-wrap">
				<div class="passport">
					<div class="passport-top"><div class="passport-seal">✦</div><div><span class="doc-eyebrow">COMMONWEALTH OF {currentCase.country.toUpperCase()}</span><h2>TRAVEL PASSPORT</h2></div><span class="passport-code">{currentCase.code}</span></div>
					<div class="passport-body">
						<div class="portrait"><span>{currentCase.portrait}</span><small>IDENTITY PHOTO</small></div>
						<div class="passport-fields">
							<div class="field"><span>SURNAME / GIVEN NAMES</span><strong>{currentCase.name}</strong></div>
							<div class="field-row"><div class="field"><span>NATIONALITY</span><strong>{currentCase.country}</strong></div><div class="field"><span>DATE OF BIRTH</span><strong>{currentCase.arrival}</strong></div></div>
							<div class="field-row"><div class="field"><span>PASSPORT NUMBER</span><strong>{currentCase.passport}</strong></div><div class="field"><span>VALID UNTIL</span><strong class:expired={currentCase.validUntil.includes('2025')}>{currentCase.validUntil}</strong></div></div>
							<div class="field"><span>REASON FOR VISIT</span><strong>{currentCase.purpose}</strong></div>
						</div>
					</div>
					<div class="machine-code">P&lt;{currentCase.code}{currentCase.name.toUpperCase().replaceAll(' ', '&lt;')}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</div>
					<div class="passport-footer"><span>KEEP THIS DOCUMENT SAFE</span><span>◈ ◈ ◈</span><span>SPECIMEN · {currentCase.code}</span></div>
				</div>
				<div class="desk-shadow"></div>
			</div>
			<div class="decision-row">
				<button class="decision deny" onclick={() => decide(false)} disabled={decided}><span class="decision-symbol">×</span><span><b>DENY ENTRY</b><small>Return document</small></span><kbd>D</kbd></button>
				<div class="stamp-hint">{decided ? 'DECISION RECORDED' : 'INSPECT DOCUMENT · MAKE YOUR DECISION'}</div>
				<button class="decision admit" onclick={() => decide(true)} disabled={decided}><span class="decision-symbol">✓</span><span><b>ADMIT ENTRY</b><small>Stamp and proceed</small></span><kbd>A</kbd></button>
			</div>
			{#if decided}
				<div class:good={lastDecision === (currentCase.shouldAdmit ? 'admit' : 'deny')} class="feedback-card">
					<div class="feedback-icon">{lastDecision === (currentCase.shouldAdmit ? 'admit' : 'deny') ? '✓' : '!'}</div>
					<div><strong>{lastDecision === (currentCase.shouldAdmit ? 'admit' : 'deny') ? 'Decision correct' : 'That was a mistake'}</strong><p>{currentCase.clue}</p></div>
					<button onclick={nextCase}>NEXT CASE <span>→</span></button>
				</div>
			{/if}
		</section>

		<aside class="side-panel applicant-panel">
			<div class="panel-kicker">ARRIVAL RECORD</div>
			<h2>Applicant</h2>
			<div class="applicant-avatar">{currentCase.portrait}<span class="avatar-status"></span></div>
			<h3>{currentCase.name}</h3>
			<p class="applicant-sub">{currentCase.country} citizen</p>
			<div class="applicant-details"><div><span>ARRIVAL TIME</span><b>09:14 AM</b></div><div><span>DECLARED PURPOSE</span><b>{currentCase.purpose}</b></div><div><span>DOCUMENTS</span><b>1 <i>· PASSPORT</i></b></div></div>
			<div class="status-box"><span class="status-dot"></span><div><b>Awaiting decision</b><small>Review the passport details</small></div></div>
		</aside>
	</section>
	<footer class="footer"><span>DISGAME PROTOTYPE <span class="footer-dot">·</span> BUILD 0.1.0</span><span>DESK TERMINAL <b>ONLINE</b></span></footer>
</main>
