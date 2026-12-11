/* How to Startup: screen, taps, unlocks, tutorials, popups. Rules live in clicker-core.js. */
{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n) => (ART.icon[n] ? `<span class="ic">${ART.icon[n]()}</span>` : '');
  const rich = (t) => esc(t).replace(/:([a-z]+):/g, (m, n) => (ART.icon[n] ? ic(n) : m)); // ":heart:" -> doodle icon
  const now = () => Date.now() / 1000;
  const fmt = SC.fmt;
  const KEY = 'startup-clicker-v1';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TABS = [['shop', 'person', 'Hire'], ['boosts', 'bolt', 'Boosts'], ['bills', 'bill', 'Bills'], ['bank', 'piggy', 'Piggy Bank'], ['invest', 'shark', 'Investors'], ['politics', 'podium', 'Politics'], ['feedback', 'mail', 'Feedback'], ['trophies', 'trophy', 'Trophies']];
  const PLACE_ICON = ['bed', 'car', 'plant', 'office', 'city', 'moon', 'mars', 'galaxy'];

  let S = null, tab = 'shop', last = 0, acc = { fast: 0, sec: 0, save: 0, news: 0 }, paneSig = '', crewSig = '', stageShown = -1, newsI = 0;
  let shownIdea = -1, ideaTagHtml = '', ownerHtml = '', goalHtml = '';
  let nextOuster = Infinity, paused = false, pausedAt = 0, musicWasOn = false;
  /** Pause everything: earnings, bills, days, boosts and surprise events all wait until you're back. */
  function setPaused(on) {
    if (on === paused) return;
    paused = on;
    if (on) { pausedAt = now(); musicWasOn = !!AUD.settings.music; if (musicWasOn) AUD.set('music', false); }
    else {
      const gap = now() - pausedAt; // everything that runs on the clock moves forward by the time spent paused
      nextGolden += gap; nextHurdle += gap; nextProblem += gap; nextNag += gap; nextOuster += gap;
      S.buffs.forEach((b) => { b.until += gap; });
      if (S.hype) { S.hype.until = (S.hype.until || 0) + gap; S.hype.cool = (S.hype.cool || 0) + gap; S.hype.last = (S.hype.last || 0) + gap; }
      if (musicWasOn) { AUD.set('music', true); musicWasOn = false; }
    }
    document.body.classList.toggle('paused', on);
    const b = $('pauseBtn'); if (b) { b.innerHTML = ic(on ? 'play' : 'pause'); b.setAttribute('aria-label', on ? 'Resume game' : 'Pause game'); b.setAttribute('aria-pressed', String(on)); }
    $('pauseShade').hidden = !on;
    save();
  }
  let nextProblem = Infinity, fixLeft = 0, stormGain = 0, fireMode = false, alertHtml = '', cpsHtml = '';
  let nextHurdle = Infinity, nextGolden = Infinity, nextNag = Infinity, goldenEl = null, recentHurdles = [];

  // ---------------------------------------------------------------- save / load
  function save() {
    S.lastSeen = now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: game still works this session */ }
  }
  function load() {
    let raw; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || (raw.v !== 1 && raw.v !== 2)) return null;
    const s = SC.migrateStage(SC.migrate(Object.assign(SC.newState(raw.name), raw, { v: raw.v })), raw);
    s.visited = s.visited || [];
    return s;
  }

  // ---------------------------------------------------------------- small UI helpers
  function toast(text) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = rich(text);
    const box = $('toasts'); box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.remove(), 3200);
  }
  function confetti(n) {
    const colors = ['#ff4f9a', '#ffd23f', '#2ecc71', '#7fd6ff', '#b48cff'];
    for (let i = 0; i < (n || 40); i++) {
      const c = document.createElement('div'); c.className = 'confetti';
      c.style.left = rnd(0, 100) + 'vw'; c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', rnd(-80, 80) + 'px'); c.style.animationDelay = rnd(0, 0.5) + 's';
      document.body.appendChild(c); setTimeout(() => c.remove(), 2600);
    }
  }
  let modal = null;
  function openModal(html) {
    closeModal(true);
    document.querySelectorAll('#spot,.bubble').forEach((e) => e.remove()); // a running tutorial waits behind popups
    modal = document.createElement('div'); modal.className = 'shade';
    modal.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(modal);
    const f = modal.querySelector('input, .btn'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 50);
  }
  function closeModal(silent) { if (modal) { modal.remove(); modal = null; } if (!silent) setTimeout(() => { if (modal) return; if (tut) drawTut(); else nextTut(); }, 300); }
  const busy = () => !!modal || !!tut;
  function phone(art, who, text) {
    AUD.play('buzz'); setTimeout(() => AUD.play('ding'), 380);
    const old = $('phone'); if (old) old.remove();
    const p = document.createElement('div'); p.id = 'phone'; p.setAttribute('role', 'status');
    p.innerHTML = `<div class="face">${art}</div><div><b>${esc(who)}</b><div>${rich(text)}</div></div>`;
    document.body.appendChild(p); setTimeout(() => p.remove(), 7000);
  }

  // ---------------------------------------------------------------- tutorials (spotlight + Bulby speech bubble)
  const TUT = {
    welcome: [
      { t: '#bulby', h: 'Hi, I\'m Bulby :bulb:', p: 'I\'m your startup idea! Every tap is you working on me: thinking it through, sketching, asking people what they think. Good ideas make money, so each tap earns a little. Tap me, or anywhere in the office!' },
      { t: '#ideaTag', h: 'How strong is your idea?', p: 'This shows what I look like and how much each tap of work earns. Later, AI plans can upgrade me onto a laptop and bigger computers, so your work goes further.' },
      { t: '#goalBtn', h: 'Your goal :flag:', p: 'Grow from your bedroom into a giant company, then win: get bought, go public, or become a Profitable Empire. This shows your next step. Tap it any time to see how close you are. Now go on, tap tap tap!' },
    ],
    goal: [{ t: '#goalBtn', h: 'How do I win? :flag:', p: 'Grow from your bedroom into a giant company, then win: get bought, go public, or become a Profitable Empire. This shows your next step. Tap it any time to see how close you are.' }],
    aiplan: [{ t: '[data-up="click1"]', tab: 'boosts', h: 'AI can help you think :laptop:', p: 'You hired an AI assistant, so you can now buy an AI plan. I\'ll move onto a laptop and every tap of work earns 3× more. That\'s why real founders pay for AI tools.' }],
    shop: [
      { t: '#panel', h: 'Whoa, your company grew!', p: 'A new area opened. Tapping all day is tiring, so now you can get help that earns money for you every second, even while you nap.' },
      { t: '[data-buy="sibling"]', tab: 'shop', h: 'Start with family', p: 'Real founders usually start with family helping out for free (well, for snacks). Next up is a cheap AI assistant. Every helper costs a bit more than the last.' },
    ],
    boosts: [{ t: '[data-tab="boosts"]', tab: 'boosts', h: 'Boosts unlocked! :bolt:', p: 'Campaigns are things founders do again and again, like posting flyers: a boost for a while, then a cooldown. Milestones, like building your first website, happen once and last forever. Upgrades make your team better.' }],
    bank: [
      { t: '[data-tab="bank"]', tab: 'bank', h: 'Your Piggy Bank :piggy:', p: 'This is your money: what you have, what you earn each second, and where it went. Real founders watch every dollar.' },
      { t: '#momCard', tab: 'bank', h: 'The Bank of Mom & Dad', p: 'Your parents offered a ONE-TIME loan to help you grow faster. Pay it back whenever you can. Until then, Mom will text. A lot.' },
    ],
    golden: [{ t: '#golden', h: 'A viral unicorn! :unicorn:', p: 'Sometimes your startup goes viral. Tap the sparkly unicorn before it flies away to get a big bonus!' }],
    bills: [
      { t: '[data-tab="bills"]', tab: 'bills', h: 'Welcome to the real world: bills :bill:', p: 'Your company is making real money now, so Mom stopped paying for everything. Now there\'s rent, team costs (snacks, AI subscriptions, Grandma\'s tea) and taxes.' },
      { t: '#pane', tab: 'bills', h: 'Pay within 10 days', p: 'Bills arrive every 5 days and you have 10 days to pay each one. Pay late and interest gets added every day. Watch your profit per day: that\'s what really matters.' },
    ],
    problems: [{ t: '#alertBtn', h: 'Uh oh, a helper has a problem!', p: 'While a helper has a problem, they stop working AND you lose money every second (watch the red number up top). It won\'t fix itself. Tap the red alert, then pay someone to fix it or fix it yourself.' }],
    hurdles: [{ t: '#stage', h: 'Uh oh, real life :eek:', p: 'From now on, bumps in the road will pop up: scams, giant bills, grandmas napping on keyboards. Pick what to do. Each one comes with a real-life tip.' }],
    invest: [{ t: '[data-tab="invest"]', tab: 'invest', h: 'Investors smell money :shark:', p: 'Investors give you a pile of cash right now. In return they own a slice of your company. Own less, and your prize is smaller when you go public.' }],
    trophies: [{ t: '[data-tab="trophies"]', tab: 'trophies', h: 'Trophies! :trophy:', p: 'You win trophies for silly milestones. Can you collect them all?' }],
    move: [{ t: '#place', h: 'Time to move! :party:', p: 'Your company has outgrown this place. Tap this sign to see the new office. Moving costs a deposit and more rent, but everyone works 5% better with the extra space.' }],
    politics: [{ t: '[data-tab="politics"]', tab: 'politics', h: 'Politics? Politics! :podium:', p: 'You\'re a unicorn: rich and famous enough to be taken seriously in politics. Each office gives your company a big perk, but you need voters to like you. Keep your approval up, or you get voted out.' }],
    hype: [{ t: '#hype', h: 'The Hype meter :bolt:', p: 'Every tap on me builds hype. Fill the meter and the Hype Train arrives: everyone earns ×3 for 12 seconds! Stop tapping and the hype fades, so tap in bursts.' }],
    ipo: [{ t: '#goalBtn', h: 'You\'re a UNICORN! :unicorn:', p: 'Your company earned a billion, so you can go public whenever you like. Tap here to ring the bell whenever you like. Going public cashes out your slice and starts a fresh company with Fame stars that make everything earn more forever.' }],
  };
  let tutQ = [], tut = null;
  function queueTut(id) { if (S.tutorials.includes(id) || tutQ.includes(id)) return; tutQ.push(id); nextTut(); }
  function nextTut() {
    if (tut || modal || !tutQ.length) return;
    const id = tutQ.shift();
    if (S.tutorials.includes(id)) return nextTut();
    tut = { id, i: 0 }; drawTut();
  }
  function drawTut() {
    AUD.play('babble', TUT[tut.id][tut.i].p.length);
    const step = TUT[tut.id][tut.i];
    if (step.tab && tab !== step.tab) { tab = step.tab; renderPanel(true); }
    document.querySelectorAll('#spot,.bubble').forEach((e) => e.remove());
    const target = document.querySelector(step.t);
    const spot = document.createElement('div'); spot.id = 'spot';
    const b = document.createElement('div'); b.className = 'bubble'; b.setAttribute('role', 'dialog');
    const steps = TUT[tut.id].length;
    b.innerHTML = `<div class="face">${ART.idea[SC.ideaLevel(S)]()}</div><div><h3>${rich(step.h)}</h3><p>${rich(step.p)}</p>
      <button class="btn pink" data-act="tutNext">${tut.i + 1 < steps ? 'Next →' : 'Got it!'}</button> ${steps > 1 ? `<span class="step">${tut.i + 1} of ${steps}</span>` : ''}</div>`;
    document.body.appendChild(spot); document.body.appendChild(b);
    placeTut(target, spot, b);
  }
  function placeTut(target, spot, b) {
    if (window.scrollY) window.scrollTo(0, 0); // tutorials point at the game, so bring it back into view first
    if (!target) { spot.style.cssText = 'left:50%;top:50%;width:0;height:0'; b.style.top = '30%'; return; }
    target.scrollIntoView({ block: 'nearest' });
    const r = target.getBoundingClientRect(), pad = 8;
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const below = r.top + r.height / 2 < window.innerHeight / 2;
    const bh = b.offsetHeight;
    let y = below ? r.bottom + 16 : r.top - bh - 16;
    y = Math.max(12, Math.min(window.innerHeight - bh - 12, y));
    b.style.top = y + 'px';
  }
  function endTutStep() {
    tut.i++;
    if (tut.i >= TUT[tut.id].length) {
      S.tutorials.push(tut.id); if (tut.id === 'welcome' && !S.tutorials.includes('goal')) S.tutorials.push('goal'); tut = null;
      document.querySelectorAll('#spot,.bubble').forEach((e) => e.remove());
      save(); setTimeout(nextTut, 400);
    } else drawTut();
  }
  window.addEventListener('resize', () => { if (tut) drawTut(); });

  // ---------------------------------------------------------------- stage (office scene + crew)
  // Elok, the (completely made-up) billionaire next door, has opinions about your space real estate.
  const ELOK = {
    moon: 'Hey neighbour, welcome to the moon. I\'m basically your landlord now. Rent is payable in Elok Bucks, a currency I invented this morning.',
    mars: 'How did you get to Mars before me?? I\'m not mad. I\'m just going to post about it 40 times tonight.',
    galaxy: 'Enjoy MY old galaxy. The Wi-Fi is terrible and the black hole in the kitchen eats spoons. Good luck!',
  };
  let sceneShown = '', skyShown = '', placeHtml = '';
  function renderPlace() {
    const i = SC.stageIdx(S), mv = SC.nextMove(S), ready = !!(mv && mv.ready);
    const html = `${ic(PLACE_ICON[i])} ${esc(SC.STAGES[i].name)}${ready ? ' <b class="moveup">Move up!</b>' : ''}`;
    if (html !== placeHtml) { placeHtml = html; $('place').innerHTML = html; $('place').classList.toggle('ready', ready); }
    if (ready && S.moveNotified !== mv.k) { S.moveNotified = mv.k; toast(`:party: You can afford to move to ${mv.stage.name}! Tap the place sign.`); AUD.play('unlock'); queueTut('move'); }
  }
  // ---------------------------------------------------------------- the space battle with Elok for Galactic HQ
  let duel = null, duelTaps = 0, duelTimer = 0, duelLast = 0, rematchAt = 0;
  function duelIntro() {
    const wait = Math.ceil(rematchAt - Date.now() / 1000);
    AUD.play('uhoh');
    openModal(`<div class="duelfaces"><div>${ART.idea[SC.ideaLevel(S)]()}</div><b>VS</b><div class="elok">${ART.sprite.rocket()}<span>${ART.satai()}</span></div></div>
      <h2>Elok claims the galaxy!</h2>
      <p>"Actually, I called dibs on this galaxy in 2019," says Elok, the (made-up) billionaire next door. He's brought his <b>satellite AI</b>, and he won't hand over the deed without a fight.</p>
      <p><b>Space battle:</b> every tap fires <b>lasers from your eyes</b>. Push your beam all the way into his satellite within ${SC.DUEL.secs} seconds. He fights back on his own and <b>gets stronger every second</b>. Use two thumbs!</p>
      <div class="btns">${wait > 0 ? `<button class="btn" disabled>Rematch in ${wait}s</button>` : `<button class="btn pink" data-act="duelStart">${ic('bolt')} Fire the eye lasers!</button>`}<button class="btn white" data-act="close">Not now</button></div>`);
  }
  function duelStart() {
    duel = SC.newDuel(); duelTaps = 0; duelLast = performance.now();
    openModal(`<div class="arena" id="arena">
        <div class="fighter me" id="meF">${ART.idea[SC.ideaLevel(S)]()}</div>
        <div class="beams"><i class="beam mine" id="beamMine"></i><i class="beam his" id="beamHis"></i><span class="clash" id="clash"></span></div>
        <div class="fighter foe">${ART.satai()}<span class="pilot">${ART.sprite.rocket()}</span></div>
        <b class="timer" id="duelTime">${SC.DUEL.secs}s</b>
        <div class="cameo" id="cameo" hidden></div>
        <div class="hugger" id="hugger" hidden>${ART.mom()}</div>
      </div>
      <p class="hint" style="text-align:center;margin:4px 0">Your eye lasers ←  push  → Elok's satellite AI</p>
      <p class="duelmsg" id="duelMsg" role="status"></p>
      <div class="btns"><button class="btn pink huge" id="duelHit" data-act="duelHit">PEW! PEW! PEW!</button></div>
      <div class="lifelines"><button class="btn sun" id="helpMom" data-act="duelHelp" data-who="mom" hidden><span class="mini">${ART.mom()}</span> Mom's here! Let her give Elok a hug</button>
      <button class="btn sun" id="helpGrandma" data-act="duelHelp" data-who="grandma" hidden><span class="mini">${ART.sprite.granny()}</span> Grandma's here! Let her bribe Elok</button>
      <button class="btn pray" id="helpGod" data-act="duelHelp" data-who="god" hidden>${ic('sparkle')} You're losing… pray for help</button></div>`);
    modal.querySelector('.modal').classList.add('battle');
    clearInterval(duelTimer);
    duelTimer = setInterval(() => {
      if (!duel || !$('duelHit')) { clearInterval(duelTimer); duel = null; return; }
      const t = performance.now(), dt = (t - duelLast) / 1000; duelLast = t;
      SC.duelStep(duel, duelTaps, dt); duelTaps = 0;
      duelDraw();
      if (duel.result) { clearInterval(duelTimer); setTimeout(() => duelEnd(duel && duel.result || 'lost'), duel.miracle ? 1600 : 250); }
    }, 50);
  }
  function duelDraw() {
    const pct = (duel.pos + SC.DUEL.goal) / (2 * SC.DUEL.goal) * 100;
    $('beamMine').style.width = `${pct}%`; $('beamHis').style.width = `${100 - pct}%`; $('clash').style.left = `${pct}%`;
    $('duelTime').textContent = `${Math.ceil(duel.left)}s`;
    $('arena').classList.toggle('danger', SC.nearLosing(duel));
    const g = $('helpGrandma'); if (g) g.hidden = !SC.grandmaHere(duel);
    const mo = $('helpMom'); if (mo) mo.hidden = !SC.momHere(duel);
    const hug = $('hugger'); if (hug) { hug.hidden = !(duel.held > 0); $('arena').querySelector('.foe').classList.toggle('choked', duel.held > 0); }
    const p = $('helpGod');
    if (p) {
      const show = SC.prayReady(duel);
      if (show && p.hidden) { AUD.play('magic'); $('duelMsg').textContent = 'Things look bad… but something is glowing above you.'; }
      p.hidden = !show;
    }
  }
  function duelEnd(result) {
    const miracle = duel && duel.miracle, won = result === 'won', d = duel; duel = null;
    if (won) {
      SC.winDuel(S, d); AUD.play('fanfare'); confetti(120);
      setTimeout(() => phone(ART.sprite.rocket(), 'Elok', miracle ? 'Okay that is NOT fair. You brought a guy with a SPACE RAY. I\'m telling everyone. Fine, keep the galaxy.' : 'Fine. FINE. Keep your galaxy. I\'m going to go buy a better one. You\'ve never heard of it.'), 2500);
      openModal(`<div class="art">${miracle ? ART.jesus() : ART.icon.galaxy()}</div><h2>${miracle ? 'Saved by a miracle!' : 'The deed is yours!'}</h2>
        <p>${miracle ? 'A blinding light, a space ray, and Elok\'s satellite AI is a smoking pile of bolts. He signed the deed with shaking hands.' : 'Your eye lasers fried his satellite AI. Elok signed the deed, sulked, and flew off in a huff.'} Galactic HQ is ready for you.</p>
        <div class="btns"><button class="btn sun" data-act="moveYes">${ic('galaxy')} Move into Galactic HQ</button><button class="btn white" data-act="close">Later</button></div>`);
      save();
    } else {
      rematchAt = Date.now() / 1000 + SC.DUEL.rematch; AUD.play('sad');
      openModal(`<div class="art">${ART.satai()}</div><h2>Elok's satellite AI wins (for now)</h2><p>Your eyes need a rest. Elok posted a victory selfie with the deed. Nobody liked it. You kept your deposit, so try again in ${SC.DUEL.rematch} seconds.</p>
        <p class="tip">${ic('bulb')} Tip: he gets stronger every second, so go all-out from the start. Two thumbs, phone flat on the table. And keep an eye out for Grandma…</p>
        <div class="btns"><button class="btn" data-act="close">I\'ll be back</button></div>`);
    }
  }
  function moveModal() {
    const mv = SC.nextMove(S); AUD.play('click');
    if (!mv) { openModal(`<div class="art">${ART.icon.galaxy()}</div><h2>You live in Galactic HQ</h2><p>There is nowhere bigger to move. You own the view.</p><div class="btns"><button class="btn" data-act="close">Nice</button></div>`); return; }
    const i = SC.stageIdx(S);
    openModal(`<div class="moveart">${ART.scene[mv.stage.id]()}</div><h2>${mv.ready ? `Move to ${esc(mv.stage.name)}?` : `Next stop: ${esc(mv.stage.name)}`}</h2>
      ${mv.ready ? `<p>You've outgrown ${i === 0 ? 'your bedroom' : esc(SC.STAGES[i].name.replace(/^(A|The) /, (m) => m.toLowerCase()))}. More space means your team works better.</p>` : `<p>Earn <b>${fmt(mv.stage.at)}</b> in total to be able to move here. You're at <b>${fmt(S.earned)}</b>.</p>`}
      <table class="money"><tr><td>Deposit (one-off)</td><td class="minus">${fmt(mv.deposit)}</td></tr>
      <tr><td>Rent</td><td>${fmt(mv.rentNow)} → <b class="minus">${fmt(mv.rent)}</b>/day</td></tr>
      <tr class="sum"><td>Bonus</td><td class="plus">Everyone +${Math.round((SC.MOVE_PERK - 1) * 100)}%, forever</td></tr></table>
      ${mv.ready && SC.needsDuel(S, mv) ? `<p class="tip">${ic('eek')} Elok also claims this galaxy. You'll have to beat him in a space battle for the deed first.</p>` : ''}
      ${mv.ready && mv.stage.id === 'tower' ? `<p class="tip">${ic('trophy')} Moving into Skyscraper HQ also starts the road to a <b>Profitable Empire</b> win.</p>` : ''}
      <div class="btns">${mv.ready ? `<button class="btn sun" data-act="moveYes" data-cost="${mv.deposit}">${ic(PLACE_ICON[mv.k])} Move in (${fmt(mv.deposit)})</button>` : ''}<button class="btn white" data-act="close">${mv.ready ? 'Not yet' : 'OK'}</button></div>`);
  }
  function renderStage(force) {
    const i = SC.stageIdx(S);
    S.maxStage = Math.max(S.maxStage || 0, i);
    const look = S.look || { scene: 'auto', sky: 'day' }, sceneId = look.scene !== 'auto' && ART.scene[look.scene] ? look.scene : SC.STAGES[i].id;
    if (i !== stageShown || force || sceneId !== sceneShown || look.sky !== skyShown) {
      $('scene').innerHTML = ART.scene[sceneId]();
      $('scene').className = `sky-${look.sky || 'day'}`;
      sceneShown = sceneId; skyShown = look.sky;
      placeHtml = '';
      if (stageShown >= 0 && i > stageShown && !force) {
        confetti(60); AUD.play('fanfare'); toast(`:party: You moved to ${SC.STAGES[i].name}!`);
        if (ELOK[SC.STAGES[i].id]) setTimeout(() => phone(ART.sprite.rocket(), 'Elok', ELOK[SC.STAGES[i].id]), 2500);
      }
      stageShown = i;
    }
    const sig = SC.HIRES.map((h) => S.owned[h.id] || 0).join(',') + (S.problem ? '!' + S.problem.id : '');
    if (sig === crewSig && !force) return;
    crewSig = sig;
    const total = SC.totalOwned(S), MAX = window.innerWidth < 760 ? 18 : 34;
    const list = [];
    for (const h of SC.HIRES) { const n = S.owned[h.id] || 0; if (n) for (let k = 0; k < Math.min(n, Math.max(1, Math.round(n / total * MAX))); k++) list.push(h.id); }
    $('crew').innerHTML = list.slice(0, MAX + 6).map((id, k) => {
      const x = 5 + ((k * 0.61803 + 0.1) % 1) * 90, y = 80 + ((k * 0.377) % 1) * 17;
      return `<div class="mate${S.problem && S.problem.id === id ? ' trouble' : ''}" style="left:${x}%;top:${y}%;animation-delay:-${(k * 0.37) % 1.6}s;z-index:${Math.round(y)}">${ART.sprite[id]()}</div>`;
    }).join('');
  }

  // Bulby's look follows the best AI plan you own. Upgrading shows a little celebration.
  function renderIdea(announce) {
    const lvl = SC.ideaLevel(S);
    if (lvl === shownIdea) return;
    const prev = shownIdea; shownIdea = lvl;
    $('bulby').innerHTML = ART.idea[lvl]();
    $('bulby').setAttribute('aria-label', `Tap to work on your idea (${SC.IDEA_FORMS[lvl].name})`);
    if (announce && prev >= 0 && lvl > prev) {
      const f = SC.IDEA_FORMS[lvl];
      confetti(70); AUD.play('evolve');
      const corp = lvl >= 5;
      openModal(`<div class="art">${ART.idea[lvl]()}</div><h2>${corp ? `Bulby is now ${f.name}!` : `Bulby upgraded to a ${f.name}!`}</h2><p>${esc(f.blurb)}</p>
        <p class="tip">${ic('bulb')} Real life tip: ${corp ? 'as a company grows, the founder\'s job changes from doing all the work to building the team and systems that do it.' : 'AI tools don\'t replace your idea. They help you work on it faster.'} Each tap now earns <b>${fmt(SC.clickValue(S, now()))}</b>.</p>
        <div class="btns"><button class="btn" data-act="close">Back to work</button></div>`);
    }
  }

  // ---------------------------------------------------------------- panel
  function tabOpen(id) { return id === 'trophies' ? !!S.unlocked.trophies : id === 'feedback' ? !!S.unlocked.shop : !!S.unlocked[id]; }
  function renderTabs() {
    const open = TABS.filter(([id]) => tabOpen(id));
    $('world').classList.toggle('open', open.length > 0);
    $('tapHint').hidden = S.clicks >= 5;
    if (!open.some(([id]) => id === tab) && open.length) tab = open[0][0];
    const unpaid = S.bills.filter((b) => !b.paid), day = SC.day(S);
    const late = unpaid.filter((b) => day > b.due).length, soon = unpaid.filter((b) => b.due - day <= 3).length;
    // alarm clock: rings when new bills arrive (until you look) and while anything is overdue
    const alarm = S.billsAlarm || late
      ? `<span class="alarm ring${late ? ' late' : ''}" aria-label="${late ? `${late} overdue` : 'new'} bills">${ic('alarm')}${late ? `<b>${late}</b>` : ''}</span>`
      : soon ? `<span class="alarm" aria-label="${soon} bills due soon">${ic('alarm')}<b>${soon}</b></span>` : '';
    $('tabs').innerHTML = open.map(([id, icon, name]) => `<button class="tab" role="tab" data-tab="${id}" aria-selected="${tab === id}">${ic(icon)} ${name}${id === 'bills' && alarm ? alarm : !S.visited.includes(id) ? '<span class="new">NEW</span>' : ''}</button>`).join('');
  }
  function signature() {
    const t = now();
    return [tab, SC.hireVisibility(S).join(), SC.availableUpgrades(S).map((u) => u.id).join(), S.upgrades.length, JSON.stringify(S.mom), S.ownership,
      SC.pitchReady(S, t), S.achievements.length, S.log.length, S.buyQty, fireMode, fireMode && S.problem ? S.problem.id : '', Object.values(S.owned).join(), tab === 'invest' ? Math.floor(SC.baseCps(S)) : 0,
      tab === 'boosts' ? Object.keys(SC.CAMPAIGNS).map((k) => { const i = SC.campaignInfo(S, k); return `${i.unlocked}${i.active}${i.ready}${Math.ceil(i.activeLeft)}${Math.ceil(i.readyIn)}${(S.realFails || {})[k] || 0}`; }).join() + '|' + Math.round(SC.incomePerDay(S) / 50) : '',
      tab === 'politics' ? `${JSON.stringify(S.pol || {})}|${Math.floor((S.gameTime || 0) / (SC.DAY / 4))}|${Math.round(SC.incomePerDay(S) / 50)}|${Math.floor(Math.log10(S.earned + 1) * 4)}` : '',
      tab === 'bills' ? `${S.dayIndex}|${S.bills.map((b) => b.id + (b.paid ? 'p' : '') + Math.round(b.amount)).join()}` : S.bills.filter((b) => !b.paid).length].join('|');
  }
  function renderPanel(force) {
    // The feedback form is typed into, so never redraw it underneath the player (that would wipe the text and close the keyboard).
    if (tab === 'feedback' && $('fbForm') && paneSig === 'feedback') { renderTabs(); return; }
    const sig = tab === 'feedback' ? 'feedback' : signature();
    if (!force && sig === paneSig) return;
    paneSig = sig;
    if (!S.visited.includes(tab)) S.visited.push(tab);
    if (tab === 'bills' && S.billsAlarm) S.billsAlarm = false;
    renderTabs();
    const pane = $('pane'); const keep = pane.scrollTop;
    pane.innerHTML = ({ shop: viewShop, boosts: viewBoosts, bills: viewBills, bank: viewBank, invest: viewInvest, politics: viewPolitics, feedback: viewFeedback, trophies: viewTrophies }[tab] || viewShop)();
    pane.scrollTop = keep;
    liveUpdate();
  }

  function viewShop() {
    const vis = SC.hireVisibility(S);
    const perDay = !!S.unlocked.bills;
    const money = (v) => `${fmt(v)} a day`;
    return `<p class="hint">${perDay ? 'Hire helpers who earn money for you. Everything here is <b>per day</b> (1 day = 1 minute of play), so you can compare what each one earns with what it costs.' : 'Hire helpers who earn money every second. The more you have, the faster you grow!'}</p>
      <div class="qty">${[1, 10].map((q) => `<button class="chip" data-qty="${q}" aria-pressed="${!fireMode && S.buyQty === q}">Buy ×${q}</button>`).join('')}<button class="chip fire" data-qty="fire" aria-pressed="${fireMode}">Fire</button></div>
      ${fireMode ? '<p class="hint firehint">Fire mode: tap a helper to let one go. You get no money back and pay severance, but you stop paying their upkeep. Firing the one with a problem ends the problem.</p>' : ''}
      ${SC.HIRES.map((h, i) => {
        if (vis[i] === 'hidden') return '';
        if (vis[i] === 'mystery') return `<div class="row mystery"><div class="pic">${ART.sprite[h.id]()}</div><div class="info"><b>???</b><p>Grow your company to discover who joins next…</p></div></div>`;
        const own = S.owned[h.id] || 0, cost = SC.cost(h.id, own, S.buyQty);
        const each = h.cps * SC.hireMult(S, h.id) * SC.globalMult(S);
        if (fireMode) {
          const sev = own ? SC.severance(S, h.id) : 0, trouble = S.problem && S.problem.id === h.id;
          const e = SC.hireEcon(S, h.id);
          return `<button class="row firing${trouble ? ' trouble' : ''}" data-fire="${h.id}" data-cost="${own ? sev : 'Infinity'}"><div class="pic">${ART.sprite[h.id]()}</div>
          <div class="info"><b>${h.name}</b><p>${own ? `Fire one: ${perDay ? `your profit drops by <b class="minus">${money(e.profitDay)}</b>` : `lose <b>${fmt(each)}</b> every second`} · severance <b class="minus">${fmt(sev)}</b>${trouble ? ' · <b class="minus">ends their problem</b>' : ''}` : 'Nobody to fire.'}</p></div><div class="count">${own}</div></button>`;
        }
        return `<button class="row" data-buy="${h.id}" data-cost="${cost}"><div class="pic">${ART.sprite[h.id]()}</div>
          <div class="info"><b>${h.name}</b><p>${h.desc}</p>${econLine(h.id, cost, perDay)}</div><div class="count">${own}</div></button>`;
      }).join('')}`;
  }
  /** "Earns $X a day · costs $Y a day … +$Z profit a day · pays for itself in N days · Hire for $P" */
  function econLine(id, cost, perDay) {
    const e = SC.hireEcon(S, id), q = S.buyQty || 1, hire = `<span class="price">Hire${q > 1 ? ` ${q}` : ''} for ${fmt(cost)}</span>`;
    if (!perDay) return `<p>Each earns <b>${fmt(e.perSec)}</b> every second · ${hire}</p>`;
    const days = cost / Math.max(1e-9, e.profitDay * q);
    const back = days < 1 ? 'pays for itself in under a day' : `pays for itself in ${Math.ceil(days).toLocaleString('en-US')} day${Math.ceil(days) === 1 ? '' : 's'}`;
    return `<p>Each earns <b>${fmt(e.perDay)} a day</b> · costs ${fmt(e.upkeepDay)} a day in ${SC.UPKEEP_WHAT[id]}, plus ${Math.round(SC.taxRate(S) * 100)}% tax</p>
      <p class="econ"><b class="plus">+${fmt(e.profitDay)} profit a day</b> each, after costs · ${back} · ${hire}</p>`;
  }
  // ---------------------------------------------------------------- feedback (sent anonymously to the game's maker)
  let fbType = 'idea', fbSending = false;
  function feedbackForm() {
    const types = [['bug', 'eek', 'Bug'], ['idea', 'bulb', 'Idea'], ['love', 'heart', 'Love it'], ['other', 'scroll', 'Other']];
    return `<div id="fbForm" class="fbform"><h3>${ic('mail')} Tell us what you think</h3>
      <p class="hint">Found a bug? Got an idea? Just want to say hi? It goes straight to the person who makes this game. <b>It's anonymous</b> unless you add your email.</p>
      <div class="fbtypes" role="group" aria-label="Type of feedback">${types.map(([id, icon, name]) => `<button class="chip" data-act="fbType" data-v="${id}" aria-pressed="${fbType === id}">${ic(icon)} ${name}</button>`).join('')}</div>
      <textarea id="fbMsg" maxlength="2000" rows="5" placeholder="What's on your mind?" aria-label="Your feedback"></textarea>
      <label class="fbcheck"><input type="checkbox" id="fbStats" checked> Include my game progress (helps with bugs, no personal info)</label>
      <input id="fbContact" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="Your email (optional, only if you want a reply)" aria-label="Your email, optional">
      <div class="btns"><button class="btn pink" data-act="fbSend">${ic('mail')} Send feedback</button></div>
      <p class="hint" id="fbOut" role="status"></p>
      <p class="hint">How we handle it: <a href="privacy">privacy policy</a>.</p></div>`;
  }
  function viewFeedback() { return feedbackForm(); }
  async function sendFeedback() {
    const msgEl = $('fbMsg'), out = $('fbOut'); if (!msgEl || fbSending) return;
    const message = msgEl.value.trim(), contact = ($('fbContact').value || '').trim();
    if (message.length < 3) { out.textContent = 'Write a little more first.'; msgEl.focus(); return; }
    if (location.protocol === 'file:') { out.textContent = 'Feedback only works on howtostartup.party.'; return; }
    const stats = $('fbStats').checked ? { Place: SC.STAGES[SC.stageIdx(S)].name, Day: SC.day(S), Earned: fmt(S.earned), 'Per second': fmt(SC.cps(S, now())), Helpers: SC.totalOwned(S), Bulby: SC.IDEA_FORMS[SC.ideaLevel(S)].name, Politics: SC.office(S) ? SC.OFFICES[SC.office(S)].name : 'no', Device: window.innerWidth < 760 ? 'phone' : 'computer' } : null;
    fbSending = true; out.textContent = 'Sending…';
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: fbType, message, contact, stats }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { out.textContent = d.error || 'Something went wrong. Try again in a minute.'; return; }
      msgEl.value = ''; out.innerHTML = `${ic('heart')} Sent! Thank you, it really helps.`;
      AUD.play('kaching'); toast(':heart: Feedback sent. Thank you!');
    } catch (err) { out.textContent = 'Couldn\'t send it. Check your connection and try again.'; }
    finally { fbSending = false; }
  }

  // ---------------------------------------------------------------- politics
  /** The Fame multiplier, rounded for people. */
  function fameX() { const m = SC.fameMult(S); return m < 10 ? m.toFixed(2).replace(/\.?0+$/, '') : m.toFixed(1).replace(/\.0$/, ''); }

  function viewPolitics() {
    const p = SC.polState(S), office = SC.office(S), t = S.gameTime || 0, nx = SC.nextOffice(S), odds = Math.round(SC.approvalOdds(S) * 100);
    const tone = p.approval >= 60 ? 'good' : p.approval >= 35 ? '' : 'bad';
    const offices = SC.OFFICES.slice(1).map((o, i) => {
      const k = i + 1, held = office >= k, next = k === office + 1;
      let act = '';
      if (held) act = `<span class="chip ok">${k === office ? 'Your office' : 'Done'}</span>`;
      else if (next && S.earned < o.need) act = `<span class="hint">Earn ${fmt(o.need)} in total to be taken seriously</span>`;
      else if (next && SC.polOut(S)) act = '<span class="hint">You stepped down. Rejoin politics below to run again</span>';
      else if (next && t < p.nextRun) act = `<span class="hint">${p.nextRun - t > SC.DAY ? `You can run again in ${Math.ceil((p.nextRun - t) / SC.DAY)} days` : 'You can run again in under a minute'}</span>`;
      else if (next) act = `<button class="btn sun" data-act="runOffice" data-cost="${o.cost}">${ic('podium')} Run for ${esc(o.name)}: ${fmt(o.cost)} · ${Math.round(SC.electionChance(S) * 100)}% chance</button>`;
      return `<div class="row polrow${held ? ' held' : ''}"><div class="info"><b>${esc(o.name)}</b><p>${esc(o.perk)}</p>${act}</div></div>`;
    }).join('');
    const acts = SC.POL_ACTIONS.map(([id]) => {
      const inf = SC.polActionInfo(S, id), a = inf.a;
      if (!inf.allowed) return `<div class="row mystery locked"><div class="pic">${ART.pol[id]()}</div><div class="info"><b>${esc(a[1])}</b><p>${ic('lock')} Become ${esc(SC.OFFICES[a[5]].name)} to unlock.</p></div></div>`;
      const status = !inf.ready ? `<span class="chip soon">Ready in ${Math.ceil(inf.readyIn)} day${Math.ceil(inf.readyIn) === 1 ? '' : 's'}</span>` : `<span class="price">${inf.cost ? fmt(inf.cost) : 'Free'}</span>`;
      return `<button class="row${inf.ready ? '' : ' waiting'}" data-act="polAct" data-id="${id}" data-cost="${inf.ready ? inf.cost : 'Infinity'}"><div class="pic">${ART.pol[id]()}</div><div class="info"><b>${esc(a[1])}</b><p>${esc(a[2])}</p><p>${status}</p></div></button>`;
    }).join('');
    return `<p class="hint">Run for office for big perks, if the voters like you. Your approval also changes the odds of every real-life move, but politics is risky: scandals hit more often, and if approval drops below ${SC.RECALL_BELOW}% you get voted out.</p>
      <div class="card polhead"><div class="polart">${ART.podium()}</div><div>
        <b>${office ? esc(SC.OFFICES[office].name) : 'Not in politics yet'}</b>
        <div class="approval ${tone}"><i style="width:${p.approval}%"></i><span>Approval ${Math.round(p.approval)}%</span></div>
        <small>${p.entered ? `Real-life moves: ${odds >= 0 ? '+' : ''}${odds}% odds` : 'Approval starts counting once you get involved'}${office ? ` · drops a little every day in office` : ''}</small>
        ${(S.pol && t < S.pol.taxFreeUntil) ? `<small class="plus">Tax-free for ${Math.ceil((S.pol.taxFreeUntil - t) / SC.DAY)} more day(s)</small>` : ''}</div></div>
      <div class="sect"><h3>${ic('podium')} Offices</h3></div>${offices}
      <div class="sect"><h3>${ic('bolt')} Political moves</h3></div>${SC.polOut(S) ? '<p class="hint">You\'re out of politics for now.</p>' : acts}
      ${p.entered ? `<div class="sect"><h3>${ic('eek')} Had enough?</h3></div><button class="btn white leavepol" data-act="leavePolAsk">Leave politics</button>` : ''}
      ${SC.polOut(S) ? `<div class="sect"><h3>${ic('podium')} Miss it?</h3></div>${SC.canRejoin(S)
        ? '<button class="btn sun rejoinpol" data-act="rejoinPol">Rejoin politics</button><p class="hint">You start again as a private citizen, with 50% approval.</p>'
        : `<button class="btn white rejoinpol" disabled>Rejoin politics in ${Math.ceil((p.rejoinAt - t) / SC.DAY)} day(s)</button><p class="hint">The voters need a little break from you first.</p>`}` : ''}`;
  }
  function leavePolAsk() {
    const p = SC.polState(S), office = SC.office(S);
    const lose = SC.OFFICES.slice(1, office + 1).map((o) => `<li>${esc(o.perk)}</li>`).join('');
    openModal(`<div class="art">${ART.podium()}</div><h2>Leave politics?</h2>
      <p>${office ? `You'll stop being <b>${esc(SC.OFFICES[office].name)}</b> and lose these perks:` : 'You\'ll step out of politics.'}</p>${lose ? `<ul class="perklist">${lose}</ul>` : ''}
      <p>Your approval stops affecting your odds, and you can't come back for ${SC.REJOIN_DAYS} days. Also, people will have <b>opinions</b>. Loud ones. Both kinds.</p>
      <div class="btns"><button class="btn pink" data-act="leavePolYes">Step down</button><button class="btn white" data-act="close">Stay in politics</button></div>`);
  }
  function leftPolitics(r) {
    if (!r) return;
    AUD.play('sad'); renderPanel(true); liveUpdate(); save();
    const h = SC.mixedHeadlines(S);
    openModal(`<div class="art">${ART.podium()}</div><h2>You stepped down</h2>
      <p>The internet can't decide if it loves you or hates you. For the next ${SC.MIXED_DAYS} days, the news is going to be... a lot.</p>
      <div class="headlines"><p class="love">${ic('heart')} ${esc(h[0])}</p><p class="hate">${ic('eek')} ${esc(h[1])}</p><p class="love">${ic('heart')} ${esc(h[5])}</p><p class="hate">${ic('eek')} ${esc(h[3])}</p></div>
      <p class="tip">${ic('bulb')} Real life: when business leaders step into politics, their companies often become polarising too. Some customers love it, some leave, and the brand takes time to recover.</p>
      <div class="btns"><button class="btn" data-act="close">Back to business</button></div>`);
    showNews(h[4]);
    if (S.pol.resigned === 1) setTimeout(() => phone(ART.sprite.rocket(), 'Elok', 'Welcome to the club. Half of them think you\'re a genius, half think you\'re the worst. Honestly, that\'s a normal Tuesday.'), 3000);
  }
  function rejoinedPolitics(r) {
    if (!r) return;
    AUD.play('fanfare'); renderPanel(true); liveUpdate(); save();
    const h = SC.comebackHeadlines();
    openModal(`<div class="art">${ART.podium()}</div><h2>${r.times > 1 ? 'Back again!' : 'You\'re back in politics!'}</h2>
      <p>You start as a private citizen with ${Math.round(S.pol.approval)}% approval. Your approval counts again, so you can run for office and make political moves.</p>
      <div class="headlines"><p class="love">${ic('heart')} ${esc(h[0])}</p><p class="love">${ic('heart')} ${esc(h[3])}</p></div>
      <div class="btns"><button class="btn" data-act="close">Let's go</button></div>`);
    showNews(h[1 + (r.times % 2)]);
  }
  function electionResult(r) {
    if (!r) return;
    renderPanel(true); renderTabs(); liveUpdate(); save();
    if (r.won) {
      AUD.play('fanfare'); confetti(120);
      openModal(`<div class="art">${ART.podium()}</div><p class="gametitle">Election night</p><h2>You won! You are now ${esc(r.office.name)}</h2><p>You won with ${Math.round(r.chance * 100)}% odds. ${esc(r.office.perk)}</p>
        ${(() => { const nm = SC.movesFor(SC.office(S)); return nm.length ? `<p><b>New political ${nm.length > 1 ? 'moves' : 'move'} unlocked:</b></p><div class="newmoves">${nm.map((a) => `<div><div class="pic">${ART.pol[a[0]]()}</div><span>${esc(a[1])}</span></div>`).join('')}</div>` : ''; })()}
        <p class="tip">${ic('bulb')} Real life: holding office comes with strict rules about conflicts of interest. Many business leaders step back from their companies while serving.</p>
        <div class="btns"><button class="btn" data-act="close">Victory speech!</button></div>`);
      if (r.office.id === 'president') setTimeout(() => phone(ART.sprite.rocket(), 'Elok', 'Congrats, Madam/Mister President. Can I be Secretary of Rockets? I\'ll bring my own rockets.'), 2500);
    } else {
      AUD.play('sad');
      openModal(`<div class="art">${ART.podium()}</div><p class="gametitle">Election night</p><h2>You lost the race for ${esc(r.office.name)}</h2><p>Your chance was ${Math.round(r.chance * 100)}%. The campaign money is gone and your approval dropped. You can run again ${SC.RERUN_DAYS === 1 ? 'tomorrow' : `in ${SC.RERUN_DAYS} days`} (1 day = 1 minute).</p>
        <p class="tip">${ic('bulb')} Tip: kiss some babies and hold rallies to raise your approval before you run again.</p>
        <div class="btns"><button class="btn" data-act="close">Concede gracefully</button></div>`);
    }
  }
  function boostArt(u) { return u.kind === 'autopay' ? ART.icon.bill() : u.kind === 'hire' ? ART.sprite[u.target]() : u.kind === 'all' ? ART.sprite.unicorn() : u.idea ? ART.idea[u.idea]() : ART.idea[SC.ideaLevel(S)](); }
  function viewBoosts() {
    const av = SC.availableUpgrades(S);
    const moves = av.filter((u) => u.real), ups = av.filter((u) => !u.real);
    const done = SC.UPGRADES.filter((u) => S.upgrades.includes(u.id));
    const row = (u) => `<button class="row" data-up="${u.id}" data-cost="${u.cost}"><div class="pic">${u.real ? ART.real[u.art]() : boostArt(u)}</div><div class="info"><b>${u.name}</b><p>${u.real ? esc(u.desc.split('. ')[0]) + '.' : u.desc}</p><p><span class="price">${fmt(u.cost)}</span>${u.real ? ` · <span class="odds">${(S.realFails || {})[u.art] ? 'Try again · ' : ''}${Math.round(SC.realChance(S, u.art) * 100)}% chance it works</span>` : ''}</p></div></button>`;
    const camps = Object.keys(SC.CAMPAIGNS).filter((k) => SC.campaignInfo(S, k).unlocked);
    const campRow = (key) => {
      const m = SC.move(key), inf = SC.campaignInfo(S, key), cost = SC.campaignCost(S, key);
      const funny = esc(m[5].slice(m[5].indexOf('. ') + 2));
      const days = (d) => (d < 1 ? 'less than a day' : `${Math.ceil(d)} day${Math.ceil(d) === 1 ? '' : 's'}`);
      const state = inf.active ? `<span class="chip ok">Running! ${days(inf.activeLeft)} left</span>`
        : !inf.ready ? `<span class="chip soon">Back in ${days(inf.readyIn)}</span>`
        : `<span class="price">${fmt(cost)}</span> · <span class="odds">${(S.realFails || {})[key] ? 'Try again · ' : ''}${Math.round(SC.realChance(S, key) * 100)}% chance it works</span>`;
      const can = inf.ready && !inf.active;
      return `<button class="row${can ? '' : ' waiting'}" ${can ? `data-camp="${key}" data-cost="${cost}"` : 'disabled'}><div class="pic">${ART.real[key]()}</div><div class="info"><b>${esc(m[1])}</b>
        <p>${esc(SC.campaignEffect(key))}. ${inf.runs ? `Run ${inf.runs} time${inf.runs === 1 ? '' : 's'}.` : funny}</p><p>${state}</p></div></button>`;
    };
    return `<h3 class="sect">${ic('person')} Campaigns <span class="tag">repeatable</span></h3>
      <p class="hint">Marketing wears off, so campaigns give a boost for a while, then need a few days before you can run them again. They cost more as you grow. Not every attempt works, but you pay either way.</p>
      ${camps.length ? camps.map(campRow).join('') : '<div class="card"><p class="hint" style="margin:0">Keep growing. Your first campaign unlocks soon.</p></div>'}
      <h3 class="sect">${ic('trophy')} Milestones <span class="tag">one-time</span></h3>
      <p class="hint">Big moments you only do once, with a boost that lasts forever. If one fails, try again: you get better each time.</p>
      ${moves.length ? moves.map(row).join('') : '<div class="card"><p class="hint" style="margin:0">The next milestone unlocks as you grow.</p></div>'}
      <h3 class="sect">${ic('bolt')} Upgrades</h3>
      <p class="hint">Make your team and your taps better. New ones appear as your company grows.</p>
      ${ups.length ? ups.map(row).join('') : '<div class="card"><p class="hint" style="margin:0">All upgraded for now. Keep tapping and hiring!</p></div>'}
      ${done.length ? `<div class="card"><h3>Already done (${done.length})</h3><p class="hint" style="margin:0">${done.map((u) => esc(u.name)).join(' · ')}</p></div>` : ''}`;
  }
  function viewBills() {
    const day = SC.day(S), c = SC.costs(S), inc = SC.incomePerDay(S), profit = inc - c.total;
    const unpaid = S.bills.filter((b) => !b.paid).sort((a, b) => a.due - b.due), paid = S.bills.filter((b) => b.paid).slice(-4).reverse();
    const nextIn = SC.BILL_EVERY - ((S.dayIndex - (S.billsStart == null ? S.dayIndex : S.billsStart)) % SC.BILL_EVERY);
    const status = (b) => {
      const left = b.due - day;
      if (left > 3) return `<span class="chip ok">Due in ${left} days</span>`;
      if (left > 0) return `<span class="chip soon">Due in ${left} day${left === 1 ? '' : 's'}!</span>`;
      if (left === 0) return '<span class="chip soon">Due today!</span>';
      return `<span class="chip late">${-left} day${left === -1 ? '' : 's'} late · +${fmt(b.interest)} interest</span>`;
    };
    const total = unpaid.reduce((t, b) => t + b.amount, 0);
    return `<div class="card"><h3>${ic('calendar')} Day ${day}</h3>
        <table class="money"><tr><td>Money coming in</td><td class="plus">+${fmt(inc)}/day</td></tr>
        <tr><td>Rent (${esc(SC.STAGES[SC.stageIdx(S)].name)})</td><td class="minus">−${fmt(c.rent)}/day</td></tr>
        <tr><td>Team costs</td><td class="minus">−${fmt(c.team)}/day</td></tr>
        <tr><td>Taxes (10%)</td><td class="minus">−${fmt(c.tax)}/day</td></tr>
        <tr class="sum"><td>Profit</td><td class="${profit >= 0 ? 'plus' : 'minus'}">${profit >= 0 ? '+' : '−'}${fmt(Math.abs(profit))}/day</td></tr></table>
        <p class="hint" style="margin:8px 0 0">${profit >= 0 ? `Profitable${S.profitStreak ? ` ${S.profitStreak} day${S.profitStreak === 1 ? '' : 's'} in a row` : ''}! ` : 'You\'re spending more than you make. Grow, or cut back! '}New bills arrive every ${SC.BILL_EVERY} days (next in ${nextIn} day${nextIn === 1 ? '' : 's'}).</p></div>
      <h3 class="sect">${ic('bill')} Bills to pay</h3>
      <p class="hint">You have ${SC.BILL_DUE} days to pay each bill. After that, ${Math.round(SC.LATE_RATE * 100)}% interest is added every day. ${SC.BANKRUPT_AFTER} days late and the company goes bankrupt.</p>
      ${unpaid.length ? unpaid.map((b) => `<div class="row bill"><div class="pic">${ART.icon.bill()}</div><div class="info"><b>${esc(b.name)}</b><p>${esc(b.period)} · ${status(b)}</p><p class="price">${fmt(b.amount)}</p></div>
        <button class="btn small" data-act="payBill" data-id="${b.id}" data-cost="${b.amount}">Pay</button></div>`).join('')
        + (unpaid.length > 1 ? `<button class="btn wide" data-act="payAll" data-cost="${total}">Pay all bills (${fmt(total)})</button>` : '')
      : '<div class="card"><p class="hint" style="margin:0">No bills right now. Nice and tidy!</p></div>'}
      ${S.upgrades.includes('bookkeeper') ? `<p class="hint">${ic('bill')} Your bookkeeper pays bills on their due date when you have the cash.</p>` : ''}
      ${paid.length ? `<div class="card"><h3>Recently paid</h3><ul class="ledger">${paid.map((b) => `<li><span>${esc(b.name)} (${esc(b.period)})</span><b class="minus">−${fmt(b.amount)}</b></li>`).join('')}</ul></div>` : ''}
      <p class="tip">${ic('bulb')} Real life: making money isn't the same as making a profit. Rent, salaries and taxes come out first, and late payments cost extra. Always know your profit per day.</p>`;
  }

  function viewBank() {
    const m = S.mom;
    const mins = m.borrowed ? Math.max(1, Math.round((now() - m.at) / 60)) : 0;
    let momBody;
    if (!m.borrowed) momBody = `<p>Mom & Dad believe in you (mostly). They'll lend you <b>${fmt(SC.momOffer(S))}</b>, <b>one time only</b>. No interest. Lots of questions.</p><button class="btn pink" data-act="borrow">Borrow ${fmt(SC.momOffer(S))}</button>`;
    else if (!m.repaid) momBody = `<p>You owe Mom & Dad <b>${fmt(m.amount)}</b>. You borrowed it ${mins} minute${mins === 1 ? '' : 's'} ago. They have mentioned it ${m.nags} time${m.nags === 1 ? '' : 's'}.</p><button class="btn" data-act="repay" data-cost="${m.amount}">Pay them back ${fmt(m.amount)}</button><p class="hint" style="margin-top:8px">Paying back earns Mom's thank-you cookies: <b>+10% to everything, forever</b>.</p>`;
    else momBody = `<p>Paid back in full! ${ic('heart')} Mom is telling the whole neighbourhood. Her thank-you cookies give <b>+10% to everything</b>.</p>`;
    return `<div class="card"><h3>${ic('piggy')} Your money</h3><div class="big" data-live="cash">${fmt(S.cash)}</div>
        <p class="hint" style="margin:4px 0 0">Earning <b data-live="cps">${fmt(SC.cps(S, now()))}</b> every second · Earned so far: <b data-live="earned">${fmt(S.earned)}</b></p></div>
      <div class="card" id="momCard"><div class="parents">${ART.mom()}${ART.dad()}</div><h3>Bank of Mom & Dad</h3>${momBody}</div>
      <div class="card"><h3>${ic('scroll')} Big moments</h3>${S.log.length ? `<ul class="ledger">${S.log.slice(0, 12).map((l) => `<li><span>${rich(l.text)}</span>${l.amount ? `<b class="${l.amount > 0 ? 'plus' : 'minus'}">${l.amount > 0 ? '+' : '−'}${fmt(Math.abs(l.amount))}</b>` : ''}</li>`).join('')}</ul>` : '<p class="hint">Loans, investments and disasters will show up here.</p>'}</div>
      <p class="hint">${ic('flask')} All money in this game is fake. PlayBank is not a real bank, and Mom is not a real Mom. (Call your real Mom though.)</p>`;
  }
  function pie(pct) {
    const a = (pct / 100) * Math.PI * 2, x = 50 + 44 * Math.sin(a), y = 50 - 44 * Math.cos(a);
    const slice = pct >= 99.9 ? '<circle cx="50" cy="50" r="44" fill="#ff4f9a"/>' : `<circle cx="50" cy="50" r="44" fill="#7fd6ff"/><path d="M50 50 L50 6 A44 44 0 ${pct > 50 ? 1 : 0} 1 ${x} ${y}Z" fill="#ff4f9a"/>`;
    return `<svg class="pie" viewBox="0 0 100 100">${slice}<circle cx="50" cy="50" r="44" fill="none" stroke="#161616" stroke-width="4"/><text x="50" y="56" text-anchor="middle" font-size="18" font-family="Fredoka" font-weight="700" fill="#fff" stroke="#161616" stroke-width="3" paint-order="stroke">${Math.round(pct)}%</text></svg>`;
  }
  function viewInvest() {
    const t = now(), ready = SC.pitchReady(S, t);
    return `<div class="card" style="display:flex;gap:14px;align-items:center">${pie(S.ownership)}<div><h3>Your slice of the pie</h3><p class="hint" style="margin:0">Pink is yours. Blue belongs to investors. Selling slices gets you cash now, but a smaller prize when you go public.</p></div></div>
      <p class="hint">${ready ? 'Investors are waiting. Pick one deal (or none!):' : `Investors are busy. Next pitch in <b data-live="cool"></b>.`}</p>
      ${SC.offers(S).map((o) => `<div class="card" style="display:flex;gap:12px;align-items:center"><div class="pic">${ART.investor[o.id]()}</div>
        <div class="info"><b>${o.name}</b><p>${o.blurb}</p><p>Offers <b class="plus">${fmt(o.amount)}</b> for <b>${o.pct}%</b> of your company</p>
        <button class="btn ${o.risky ? 'sun' : ''}" data-act="deal" data-id="${o.id}" ${ready && o.ok ? '' : 'disabled'} style="margin-top:6px">${o.ok ? 'Take the deal' : 'You\'d own too little'}</button></div></div>`).join('')}`;
  }
  function viewTrophies() {
    return `<p class="hint">${S.achievements.length} of ${SC.ACH.length} trophies collected.</p><div class="trophies">${SC.ACH.map(([id, name, desc]) => {
      const got = S.achievements.includes(id);
      return `<div class="trophy ${got ? '' : 'locked'}"><div class="medal">${got ? ic('trophy') : ic('lock')}</div><b>${got ? esc(name) : '???'}</b>${esc(desc)}</div>`;
    }).join('')}</div>${S.stars ? `<p class="hint" style="margin-top:12px">${ic('star')} Fame stars: ${S.stars.toLocaleString('en-US')} (everything earns ×${fameX()}) · IPOs: ${S.ipos}</p>` : ''}`;
  }

  // live numbers & which buttons are affordable (no re-render, so taps never get lost)
  function liveUpdate() {
    const t = now();
    document.querySelectorAll('[data-cost]').forEach((b) => { b.disabled = S.cash < Number(b.dataset.cost); });
    const set = (k, v) => document.querySelectorAll(`[data-live="${k}"]`).forEach((e) => { e.textContent = v; });
    set('cash', fmt(S.cash)); set('cps', fmt(SC.cps(S, t))); set('earned', fmt(S.earned)); if (S.problem) set('lost', fmt(S.problem.lost));
    const left = Math.max(0, Math.ceil(SC.PITCH_COOLDOWN - (t - S.lastPitch)));
    set('cool', `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    const cps = SC.cps(S, t);
    const cpsNow = cps > 0 ? `${fmt(cps)} per second` : 'tap Bulby to start';
    const cpsH = S.problem ? `${esc(cpsNow)} <span class="drain">−${esc(fmt(S.problem.bleed))}/sec</span>` : esc(cpsNow);
    if (cpsH !== cpsHtml) { cpsHtml = cpsH; $('cps').innerHTML = cpsH; }
    let al = '';
    if (S.ousted) al = `<span class="pic">${ART.cfo()}</span><span><b>You've been removed as CEO!</b><br>Everyone earns half. Tap to fight back</span>`;
    else if (S.problem) { const P = SC.PROBLEMS[S.problem.id]; al = `<span class="pic">${ART.sprite[S.problem.id]()}</span><span><b>${esc(P[0])}!</b><br>Losing ${esc(fmt(S.problem.bleed))} every second. Tap to fix</span>`; }
    if (al !== alertHtml) {
      alertHtml = al; let a = $('alertBtn');
      if (al && !a) { a = document.createElement('button'); a.id = 'alertBtn'; a.className = 'alert'; a.dataset.act = 'problem'; $('stage').appendChild(a); }
      if (a) { if (al) { a.innerHTML = al; a.dataset.act = S.ousted ? 'ousted' : 'problem'; } else a.remove(); }
    }
    const own = `${S.legendCrowned ? '👑 Legend · ' : ''}Day ${SC.day(S)} · You own ${Math.round(S.ownership)}%${S.stars ? ` · ${ic('star')} ${S.stars.toLocaleString('en-US')}` : ''}`;
    if (own !== ownerHtml) { ownerHtml = own; $('owner').innerHTML = own; }
    const lvl = SC.ideaLevel(S), tag = `${ic(lvl >= 5 ? 'office' : lvl ? 'laptop' : 'bulb')} ${SC.IDEA_FORMS[lvl].name} · ${fmt(SC.clickValue(S, t))} per tap`;
    if (tag !== ideaTagHtml) { ideaTagHtml = tag; $('ideaTag').innerHTML = tag; }
    const g = SC.nextGoal(S), ready = SC.winPaths(S).some((w) => w.ready);
    const label = ready && g.done ? 'You can win now!' : ready ? `Win anytime · Next: ${esc(g.label)}` : `Goal: ${esc(g.label)}`;
    const goal = `${ic(ready ? 'trophy' : 'flag')}<span>${label}</span>${g.done ? '' : `<b>${g.move ? 'Ready!' : `${g.pct >= 0.995 ? 99 : Math.floor(g.pct * 100)}%`}</b>`}<i style="width:${Math.round(g.pct * 100)}%"></i>`;
    if (goal !== goalHtml) { goalHtml = goal; $('goalBtn').innerHTML = goal; $('goalBtn').classList.toggle('ready', ready); }
    const camp = Object.keys(SC.CAMPAIGNS).map((k) => [k, SC.campaignInfo(S, k)]).filter(([, i]) => i.active)
      .map(([k, i]) => `<div class="buff camp">${esc(SC.move(k)[1].split(' ').slice(0, 2).join(' '))} ×${SC.CAMPAIGNS[k][1]} · ${Math.ceil(i.activeLeft * SC.DAY)}s</div>`).join('');
    renderHype(t);
    const storm = S.buffs.find((b) => b.click > 1 && b.until > t);
    $('stage').classList.toggle('storm', !!storm);
    let stTag = $('stormTag');
    if (storm) {
      if (!stTag) { stTag = document.createElement('div'); stTag.id = 'stormTag'; stTag.className = 'storm-tag'; $('stage').appendChild(stTag); }
      const html = `${ic('bolt')} TAP STORM! Tap fast! ×${storm.click} · ${Math.ceil(storm.until - t)}s`;
      if (stTag.innerHTML !== html) stTag.innerHTML = html;
    } else if (stTag) {
      stTag.remove();
      if (stormGain > 0) toast(`:bolt: Tap storm over! It earned you an extra ${fmt(stormGain)}.`);
      stormGain = 0;
    }
    const items = camp + S.buffs.filter((b) => b.until > t).map((b) => `<div class="buff ${(b.cps || b.click || 1) < 1 ? 'bad' : ''}${b.hype ? ' hypebuff' : ''}">${esc(b.label)} ${Math.ceil(b.until - t)}s</div>`).join('');
    renderBuffs(items, t);
    renderPlace();
  }

  // ---------------------------------------------------------------- tapping
  // ---------------------------------------------------------------- power-ups list (collapsible, scrollable)
  let buffsOpen = (() => { try { const v = localStorage.getItem('hts-buffs-open'); return v == null ? window.innerWidth >= 760 : v === '1'; } catch (e) { return true; } })();
  function renderBuffs(items, t) {
    const box = $('buffs'), n = (items.match(/class="buff/g) || []).length;
    if (!n) { if (box.innerHTML) box.innerHTML = ''; return; }
    const allMult = SC.buffMult(S, t, 'cps') * SC.campaignMult(S, 'all'), tapMult = SC.buffMult(S, t, 'click') * SC.campaignMult(S, 'click');
    const sum = [allMult !== 1 ? `everyone ×${+allMult.toFixed(2)}` : '', tapMult !== 1 ? `taps ×${+tapMult.toFixed(2)}` : ''].filter(Boolean).join(' · ');
    const head = `${ic('bolt')}<span>${n} boost${n === 1 ? '' : 's'}${sum ? ` · ${sum}` : ''}</span><b>${buffsOpen ? '▾' : '▸'}</b>`;
    let h = box.querySelector('.buffs-head'), list = box.querySelector('.buffs-list');
    if (!h) { box.innerHTML = '<button class="buffs-head" data-act="buffsToggle" aria-expanded="true"></button><div class="buffs-list"></div>'; h = box.querySelector('.buffs-head'); list = box.querySelector('.buffs-list'); }
    if (h.innerHTML !== head) h.innerHTML = head;
    h.setAttribute('aria-expanded', String(buffsOpen)); box.classList.toggle('closed', !buffsOpen);
    if (list.innerHTML !== items) { const y = list.scrollTop; list.innerHTML = items; list.scrollTop = y; }
  }

  // ---------------------------------------------------------------- hype meter
  function renderHype(t) {
    const el = $('hype'); if (!el) return;
    el.hidden = !S.unlocked.hype; if (!S.unlocked.hype) return;
    const h = SC.hypeState(S), train = t < h.until, cool = !train && t < h.cool;
    el.classList.toggle('train', train); el.classList.toggle('cool', cool);
    el.querySelector('i').style.height = `${Math.round((train ? (h.until - t) / SC.HYPE.secs : cool ? 0 : h.v) * 100)}%`;
    const label = train ? `×${SC.HYPE.mult} ${Math.ceil(h.until - t)}s` : cool ? `${Math.ceil(h.cool - t)}s` : 'HYPE';
    const lab = el.querySelector('span'); if (lab.textContent !== label) lab.textContent = label;
  }
  function autoVisual() {
    const r = SC.autoRate(S), f = $('autoFinger');
    f.hidden = !r; if (!r) return;
    const b = $('bulby').getBoundingClientRect(), st = $('stage').getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'pop auto'; p.textContent = '+' + fmt(SC.clickValue(S, now(), true) * r * 0.25);
    p.style.left = b.left - st.left + b.width * (0.25 + Math.random() * 0.5) + 'px'; p.style.top = b.top - st.top + b.height * 0.25 + 'px';
    $('stage').appendChild(p); setTimeout(() => p.remove(), 1000);
    const bb = $('bulby'); bb.classList.add('squish'); setTimeout(() => bb.classList.remove('squish'), 60);
  }
  function tap(x, y) {
    const trains0 = (S.hype || {}).trains || 0;
    const t = now(), v = SC.click(S, t), sm = SC.buffMult(S, t, 'click');
    if (((S.hype || {}).trains || 0) > trains0) { AUD.play('fanfare'); confetti(60); toast(`:bolt: HYPE TRAIN! Everyone earns ×${SC.HYPE.mult} for ${SC.HYPE.secs} seconds!`); }
    renderHype(t);
    if (sm > 1) stormGain += v - v / sm;
    $('cash').textContent = fmt(S.cash);
    const st = $('stage').getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'pop'; p.textContent = '+' + fmt(v);
    p.style.left = x - st.left - 20 + 'px'; p.style.top = y - st.top - 30 + 'px';
    $('stage').appendChild(p); setTimeout(() => p.remove(), 1000);
    if (Math.random() < 0.35) {
      const c = document.createElement('div'); c.className = 'coin';
      c.style.left = x - st.left + 'px'; c.style.top = y - st.top + 'px';
      c.style.setProperty('--dx', rnd(-90, 90) + 'px'); c.style.setProperty('--dy', rnd(20, 120) + 'px');
      $('stage').appendChild(c); setTimeout(() => c.remove(), 800);
    }
    AUD.play('tap', shownIdea);
    const b = $('bulby'); b.classList.add('squish'); setTimeout(() => b.classList.remove('squish'), 80);
    if (S.clicks === 5) $('tapHint').hidden = true;
  }

  // ---------------------------------------------------------------- viral unicorn
  function spawnGolden(first) {
    if (goldenEl) return;
    const b = document.createElement('button'); b.id = 'golden'; b.setAttribute('aria-label', 'Viral unicorn! Tap it for a bonus');
    b.innerHTML = ART.golden();
    const left = Math.random() < 0.5 ? rnd(4, 26) : rnd(62, 84);
    b.style.left = left + '%'; b.style.top = rnd(12, 48) + '%';
    $('stage').appendChild(b); goldenEl = b; AUD.play('shimmer');
    const life = first ? 40000 : 12000;
    b._t = setTimeout(() => { if (goldenEl === b) { b.remove(); goldenEl = null; } }, life);
    if (first) queueTut('golden');
  }
  function catchGolden() {
    if (!goldenEl) return;
    clearTimeout(goldenEl._t); goldenEl.remove(); goldenEl = null; AUD.play('magic');
    const r = SC.goldenReward(S, now());
    confetti(30); toast(':unicorn: ' + r.text);
    if (tut && tut.id === 'golden') endTutStep();
    nextGolden = now() + rnd(60, 160) / SC.goldenSpeed(S);
  }

  // ---------------------------------------------------------------- hurdles
  function showHurdle() {
    const h = SC.pickHurdle(S, Math.random, recentHurdles);
    nextHurdle = now() + rnd(120, 220);
    if (!h) return;
    recentHurdles = [h.id, ...recentHurdles].slice(0, 4);
    const art = h.who === 'mom' ? ART.mom() : ART.sprite[h.who]();
    AUD.play('uhoh');
    openModal(`<div class="art">${art}</div><h2>${esc(h.title)}</h2><p>${esc(h.text)}</p><div class="btns">${h.choices.map((c, i) => `<button class="btn ${i ? 'pink' : 'white'}" data-act="choose" data-h="${h.id}" data-i="${i}">${esc(c.label)}</button>`).join('')}</div>`);
  }

  // ---------------------------------------------------------------- unlocks, trophies, timers
  function checkProgress() {
    for (const f of SC.checkUnlocks(S)) {
      if (['shop', 'boosts', 'bank', 'invest'].includes(f)) {
        if (!$('world').classList.contains('open')) tab = f;
        toast(':sparkle: New area unlocked!'); AUD.play('unlock'); renderPanel(true); queueTut(f);
      }
      if (f === 'hype') { renderHype(now()); queueTut('hype'); }
      if (f === 'scandal') nextOuster = now() + rnd(240, 420);
      if (f === 'politics') { toast(':podium: Politics unlocked! You can run for office.'); AUD.play('unlock'); renderPanel(true); queueTut('politics'); }
      if (f === 'golden') nextGolden = now() + rnd(15, 40);
      if (f === 'hurdles') { queueTut('hurdles'); nextHurdle = now() + rnd(40, 80); }
      if (f === 'problems') nextProblem = now() + rnd(20, 40);
      if (f === 'ipo') { liveUpdate(); queueTut('ipo'); confetti(80); }
    }
    handleInbox();
    for (const id of SC.checkAchievements(S)) {
      const a = SC.ACH.find((x) => x[0] === id);
      toast(`:trophy: Trophy: ${a[1]}`); AUD.play('trophy');
    }
    if (S.unlocked.boosts && !S.tutorials.includes('aiplan') && SC.availableUpgrades(S).some((u) => u.id === 'click1')) { if (tab !== 'boosts' && !tut) renderPanel(true); queueTut('aiplan'); }
    if (!S.unlocked.trophies && S.achievements.length >= 4) { S.unlocked.trophies = true; renderPanel(true); queueTut('trophies'); }
    const t = now();
    if (S.unlocked.golden && t > nextGolden && !goldenEl) { spawnGolden(!S.tutorials.includes('golden')); nextGolden = t + rnd(60, 160) / SC.goldenSpeed(S); }
    if (!S.legendCrowned && SC.legendReady(S) && !busy()) legendCeremony();
    if (S.unlocked.hurdles && t > nextHurdle && !busy()) showHurdle();
    if (S.unlocked.scandal && !S.ousted && t > nextOuster && !busy()) {
      nextOuster = t + rnd(900, 1500) / (S.pol && S.pol.office ? 2 : 1);
      if (SC.startOuster(S, t)) { AUD.play('uhoh'); liveUpdate(); ousterModal(); }
    }
    if (S.unlocked.problems && !S.problem && t > nextProblem && !busy()) {
      const pr = SC.startProblem(S, t);
      if (pr) { AUD.play('uhoh'); toast(`:eek: ${SC.PROBLEMS[pr.id][0]}!`); liveUpdate(); renderStage(); queueTut('problems'); }
      nextProblem = Infinity; // the next one is scheduled after you fix this one
    }
    if (S.mom.borrowed && !S.mom.repaid && t > nextNag) {
      S.mom.nags++; phone(ART.mom(), 'Mom', SC.MOM_NAGS[(S.mom.nags - 1) % SC.MOM_NAGS.length]);
      nextNag = t + rnd(80, 140);
      if (tab === 'bank') renderPanel(true);
    } else if (S.unlocked.bank && (!S.mom.borrowed || S.mom.repaid) && t > nextNag) {
      phone(ART.mom(), 'Mom', SC.MOM_NICE[Math.floor(Math.random() * SC.MOM_NICE.length)]); nextNag = t + rnd(240, 400);
    }
  }

  // ---------------------------------------------------------------- news ticker: swipe it, or let it scroll itself
  const ticker = document.querySelector('.ticker');
  let newsHold = 8, tickPos = 0, tickWait = 0, touchedUntil = 0;
  const tickerHeld = () => now() < touchedUntil;
  function showNews(text) {
    $('news').innerHTML = rich(text);
    ticker.scrollLeft = 0; tickPos = 0; tickWait = 1.8;
    const extra = Math.max(0, ticker.scrollWidth - ticker.clientWidth);
    newsHold = Math.max(8, 1.8 + extra / 35 + 2.5); // long headlines stay up until they've scrolled past
  }
  function tickerStep(dt) {
    if (tickerHeld()) { tickPos = ticker.scrollLeft; return; }
    if (tickWait > 0) { tickWait -= dt; return; }
    const max = ticker.scrollWidth - ticker.clientWidth;
    if (max <= 0 || tickPos >= max) return;
    tickPos = Math.min(max, tickPos + 35 * dt);
    ticker.scrollLeft = Math.round(tickPos);
  }
  for (const ev of ['touchstart', 'pointerdown', 'wheel']) ticker.addEventListener(ev, () => { touchedUntil = now() + 6; acc.news = Math.min(acc.news, newsHold - 3); }, { passive: true });
  ticker.addEventListener('scroll', () => { if (tickerHeld()) touchedUntil = now() + 6; }, { passive: true });

  // ---------------------------------------------------------------- main loop
  function frame(ts) {
    const t = ts / 1000, dt = last ? Math.min(t - last, 3600) : 0; last = t;
    if (paused) { requestAnimationFrame(frame); return; }
    SC.tick(S, dt, now());
    // a tap storm only counts down while you can actually reach Bulby (not behind a popup or tutorial)
    if (dt > 0 && dt < 5 && (modal || document.querySelector('.bubble'))) S.buffs.forEach((b) => { if (b.click > 1) b.until += dt; });
    $('cash').textContent = fmt(S.cash);
    acc.fast += dt; acc.sec += dt; acc.save += dt; acc.news += dt;
    if (acc.fast > 0.25) { acc.fast = 0; liveUpdate(); autoVisual(); }
    if (acc.sec > 1) { acc.sec = 0; checkProgress(); renderIdea(true); renderStage(); renderPanel(); }
    if (acc.save > 5) { acc.save = 0; save(); }
    tickerStep(dt);
    if (acc.news > newsHold && !tickerHeld()) { acc.news = 0; const n = SC.news(S); newsI = (newsI + 1) % n.length; showNews(n[newsI]); }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- input
  // Tap anywhere in the office to work on your idea; buttons and badges on top keep their own job.
  const NOT_A_TAP = 'button:not(#bulby), a, input, #golden, #buffs, #alertBtn, .idea-tag';
  $('stage').addEventListener('pointerdown', (e) => {
    if (e.button > 0 || e.target.closest(NOT_A_TAP)) return;
    e.preventDefault(); tap(e.clientX, e.clientY);
  });
  $('bulby').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const r = $('bulby').getBoundingClientRect(); tap(r.left + r.width / 2, r.top + r.height / 3); }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#golden')) return catchGolden();
    const el = e.target.closest('[data-tab],[data-buy],[data-fire],[data-up],[data-camp],[data-qty],[data-act],#menuBtn,#pauseBtn');
    if (!el) return;
    const t = now();
    if (el.id === 'menuBtn') return menuModal();
    if (el.id === 'pauseBtn' || el.dataset.act === 'resume') { AUD.play('click'); return setPaused(!paused); }
    if (el.dataset.tab) { tab = el.dataset.tab; renderPanel(true); $('pane').scrollTop = 0; return; }
    if (el.dataset.qty) { if (el.dataset.qty === 'fire') fireMode = !fireMode; else { fireMode = false; S.buyQty = Number(el.dataset.qty); } AUD.play('click'); renderPanel(true); return; }
    if (el.dataset.fire) { fireAsk(el.dataset.fire); return; }
    if (el.dataset.buy) {
      if (SC.buy(S, el.dataset.buy, S.buyQty)) { AUD.play('buy', el.dataset.buy); renderStage(); renderPanel(true); if (tut && tut.id === 'shop' && tut.i === 1) endTutStep(); }
      return;
    }
    if (el.dataset.camp) {
      const key = el.dataset.camp, r = SC.runCampaign(S, key);
      if (!r) return;
      const m = SC.move(key), art = ART.real[key]();
      if (!r.success) {
        AUD.play('sad');
        openModal(`<div class="art">${art}</div><h2>That didn't work this time</h2><p>${esc(r.text)}</p>
          <p>You spent <b>${fmt(r.cost)}</b>. You can try again right away, and because you learned something, your chance is now <b>${Math.round(r.next * 100)}%</b>.</p>
          <p class="tip">${ic('bulb')} Real life: most marketing doesn't work the first time. Change one thing and try again.</p><div class="btns"><button class="btn" data-act="close">I'll try again</button></div>`);
      } else {
        AUD.play('boost'); confetti(30);
        openModal(`<div class="art">${art}</div><h2>It worked! ${esc(m[1])}</h2><p>${esc(m[5].slice(m[5].indexOf('. ') + 2))}</p>
          <p><b>${r.cash ? `+${fmt(r.cash)} from new customers!` : esc(SC.campaignEffect(key)) + '!'}</b> You can run it again in ${r.cooldown} days.</p>
          <p class="tip">${ic('bulb')} Real life: ${esc(m[6])}</p><div class="btns"><button class="btn" data-act="close">Nice!</button></div>`);
      }
      renderPanel(true); liveUpdate(); return;
    }
    if (el.dataset.up) { const res = SC.buyUpgrade(S, el.dataset.up); if (res) {
        const u = SC.UPGRADES.find((x) => x.id === el.dataset.up);
        if (res.real && !res.success) {
          AUD.play('sad');
          openModal(`<div class="art">${ART.real[u.art]()}</div><h2>That didn't work this time</h2><p>${esc(res.text)}</p>
            <p>You spent <b>${fmt(u.cost)}</b>. The move is back in Boosts, and because you learned something, your chance is now <b>${Math.round(res.next * 100)}%</b>.</p>
            <p class="tip">${ic('bulb')} Real life: most things founders try don't work the first time. The trick is to learn why and try again.</p><div class="btns"><button class="btn" data-act="close">I'll try again</button></div>`);
        } else if (res.real) {
          AUD.play('boost');
          openModal(`<div class="art">${ART.real[u.art]()}</div><h2>It worked! ${esc(u.name)}</h2><p>${esc(u.desc)}</p><p class="tip">${ic('bulb')} Real life: ${esc(u.tip)}</p><div class="btns"><button class="btn" data-act="close">Nice!</button></div>`);
        } else { AUD.play('boost'); toast(':bolt: Boost bought!'); } renderPanel(true); if (tut && tut.id === 'aiplan') endTutStep(); renderIdea(true); } return; }
    switch (el.dataset.act) {
      case 'tutNext': endTutStep(); break;
      case 'borrow': {
        const amt = SC.borrowMom(S, t);
        if (amt) AUD.play('kaching');
        if (amt) { nextNag = t + 60; openModal(`<div class="art">${ART.mom()}</div><h2>Mom & Dad came through!</h2><p>${fmt(amt)} landed in your Piggy Bank. Mom says: "No rush, sweetie." Dad says: "There's a little rush."</p><div class="btns"><button class="btn" data-act="close">Thanks, Mom ${ic('heart')}</button></div>`); renderPanel(true); }
        break;
      }
      case 'repay':
        if (SC.repayMom(S)) { confetti(70); AUD.play('aww'); openModal(`<div class="art">${ART.mom()}</div><h2>You paid them back! ${ic('teary')}</h2><p>Mom cried. Dad shook your hand and called you "a businessperson". As thanks, Mom's cookies give <b>+10% to everything, forever</b>.</p><div class="btns"><button class="btn" data-act="close">Best kid ever</button></div>`); renderPanel(true); }
        break;
      case 'deal': {
        const r = SC.takeDeal(S, el.dataset.id, t);
        if (r) AUD.play('kaching');
        if (r) { confetti(40); openModal(`<div class="art">${ART.investor[el.dataset.id]()}</div><h2>Deal!</h2><p>${esc(r.text)}</p><p class="tip">Real life tip: investors buy part of your company. Every deal means you own a smaller slice of the final prize.</p><div class="btns"><button class="btn" data-act="close">Cha-ching</button></div>`); renderPanel(true); }
        break;
      }
      case 'choose': {
        const cashBefore = S.cash, buffsBefore = S.buffs.length;
        const r = SC.resolveHurdle(S, el.dataset.h, Number(el.dataset.i), t);
        const newBuff = S.buffs.length > buffsBefore ? S.buffs[S.buffs.length - 1] : null;
        const bad = S.cash < cashBefore * 0.97 || (newBuff && (newBuff.cps || 1) < 1);
        AUD.play(bad ? 'sad' : S.cash > cashBefore * 1.01 || newBuff ? 'kaching' : 'boop');
        const h = SC.HURDLES.find((x) => x.id === el.dataset.h);
        openModal(`<div class="art">${h.who === 'mom' ? ART.mom() : ART.sprite[h.who]()}</div><h2>${esc(h.title)}</h2><p>${rich(r.text)}</p><p class="tip">${ic('bulb')} ${esc(r.tip)}</p><div class="btns"><button class="btn" data-act="close">OK!</button></div>`);
        break;
      }
      case 'ipo': ipoModal(); break;
      case 'goal': AUD.play('click'); goalModal(); break;
      case 'legendAsk': legendAsk(); break;
      case 'legendShow': legendCeremony(); break;
      case 'legendYes': { const f = SC.claimLegend(S); if (f) { closeModal(true); save(); showEnding(f); } break; }
      case 'fbType': fbType = el.dataset.v; document.querySelectorAll('[data-act=fbType]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === fbType))); AUD.play('click'); break;
      case 'fbSend': sendFeedback(); break;
      case 'fbOpen':
        if (S.unlocked.shop) { closeModal(true); tab = 'feedback'; renderPanel(true); $('pane').scrollTop = 0; setTimeout(() => $('fbMsg') && $('fbMsg').focus({ preventScroll: true }), 100); }
        else { openModal(`${feedbackForm()}<div class="btns"><button class="btn white" data-act="close">Back to the game</button></div>`); }
        break;
      case 'settings': settings(); break;
      case 'move': moveModal(); if (tut && tut.id === 'move') endTutStep(); break;
      case 'duelStart': duelStart(); break;
      case 'duelHelp': {
        if (!duel) break;
        const r = SC.duelHelp(duel, el.dataset.who); if (!r) break;
        el.hidden = true;
        const cameo = $('cameo');
        if (r.who === 'mom') {
          $('duelMsg').textContent = '\u{1F917} "Come here, sweetie!" Mom gives Elok a big hug... it\'s a chokehold on his satellite! It can\'t fire for a few seconds. Tap NOW!';
          AUD.play('aww'); duelDraw();
        } else if (r.who === 'grandma') {
          cameo.innerHTML = `${ART.sprite.granny()}<span>${r.worked ? 'Cookies, dear!' : 'Hmph!'}</span>`; cameo.hidden = false; setTimeout(() => { if ($('cameo')) $('cameo').hidden = true; }, 2600);
          const arena = $('arena'), w = arena.clientWidth;
          for (let k = 0; k < 9; k++) setTimeout(() => { // a volley of cookies at Elok's satellite
            if (!$('arena')) return;
            const c = document.createElement('i'); c.className = 'cookieshot';
            c.style.setProperty('--dx', `${Math.round(w * (0.42 + Math.random() * 0.06))}px`); c.style.setProperty('--dy', `${Math.round(30 + Math.random() * 50)}px`);
            arena.appendChild(c); setTimeout(() => c.remove(), 800);
          }, k * 110);
          $('duelMsg').textContent = r.worked ? '\u{1F36A} Elok took the cookies! Your lasers are now 1.5\u00D7 stronger!' : '\u{1F36A} Elok says he\'s "off sugar". The bribe failed. Keep firing!';
          AUD.play(r.worked ? 'aww' : 'boop'); if (r.worked) confetti(25);
        } else {
          cameo.innerHTML = `${ART.jesus()}<i class="gun"></i>`; cameo.hidden = false; cameo.classList.add('holy');
          setTimeout(() => { // aim the space laser gun from Jesus's gun straight into the satellite
            const arena = $('arena'); if (!arena) return;
            const A = arena.getBoundingClientRect(), g = arena.querySelector('.cameo .gun').getBoundingClientRect(), t = arena.querySelector('.foe').getBoundingClientRect();
            const x1 = g.right - A.left, y1 = g.top + g.height / 2 - A.top, x2 = t.left + t.width * 0.5 - A.left, y2 = t.top + t.height * 0.42 - A.top;
            const ray = document.createElement('i'); ray.className = 'holyray';
            ray.style.left = `${x1}px`; ray.style.top = `${y1 - 6}px`; ray.style.width = `${Math.hypot(x2 - x1, y2 - y1)}px`;
            ray.style.transform = `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)`;
            arena.appendChild(ray);
          }, 350);
          $('duelMsg').textContent = '\u2728 A blinding light… Jesus appears beside Bulby and fires his space laser gun straight through Elok\'s satellite!';
          AUD.play('magic'); setTimeout(() => AUD.play('fanfare'), 500); confetti(80); duelDraw();
        }
        break;
      }
      case 'duelHit': if (duel && !duel.result) { duelTaps++; AUD.play('tap', 0); const b = $('duelHit'); b.classList.remove('jiggle'); void b.offsetWidth; b.classList.add('jiggle'); const me = $('meF'); me.classList.remove('zap'); void me.offsetWidth; me.classList.add('zap'); } break;
      case 'moveYes': if (SC.needsDuel(S, SC.nextMove(S))) { duelIntro(); break; } { const m = SC.moveUp(S); if (m) { closeModal(true); renderStage(); renderTabs(); renderPanel(true); liveUpdate(); save(); } break; }
      case 'buffsToggle': buffsOpen = !buffsOpen; try { localStorage.setItem('hts-buffs-open', buffsOpen ? '1' : '0'); } catch (err) { /* private mode */ } AUD.play('click'); liveUpdate(); break;
      case 'lookScene': S.look = { ...(S.look || {}), scene: el.dataset.v }; AUD.play('click'); renderStage(true); save(); settings(); break;
      case 'lookSky': S.look = { ...(S.look || {}), sky: el.dataset.v }; AUD.play('click'); renderStage(true); save(); settings(); break;
      case 'hall': hallModal(); break;
      case 'hofBack': AUD.play('click'); showEnding(S.finished, true); break;
      case 'hofSubmit': hallSubmit(); break;
      case 'cashOutAsk': cashOutModal(); break;
      case 'cashOut': { const f = SC.cashOut(S); if (f) { closeModal(true); save(); showEnding(f); } break; }
      case 'acqShow': acquisitionModal(); break;
      case 'doIpo': {
        AUD.play('bell');
        if (S.earned >= 1e9) { closeModal(true); showEnding(SC.endRun(S, 'ipo')); }
        break;
      }
      case 'rename': { const v = $('nameInput').value.trim(); if (v) { S.name = v.slice(0, 28); $('coName').textContent = S.name; } closeModal(); break; }
      case 'reset1': $('resetZone').innerHTML = '<p><b>Really?</b> Every hire, grandma and trophy will be gone forever.</p><button class="btn pink" data-act="reset2">Yes, start over</button>'; break;
      case 'reset2': startOver(); break;
      case 'start': {
        const v = ($('nameInput').value || '').trim();
        S.name = (v || 'Pawsome Inc.').slice(0, 28); $('coName').textContent = S.name; closeModal(true); queueTut('welcome'); save(); break;
      }
      case 'close': if (S.finished) break; AUD.play('click'); closeModal(); break;
      case 'aud-test': AUD.test(); break;
      case 'payBill': if (SC.payBill(S, el.dataset.id)) { AUD.play('kaching'); toast(':bill: Bill paid!'); renderTabs(); renderPanel(true); } break;
      case 'payAll': { const n = SC.payAll(S); if (n) { AUD.play('kaching'); toast(`:bill: Paid ${n} bill${n === 1 ? '' : 's'}!`); renderTabs(); renderPanel(true); } break; }
      case 'goBills': closeModal(true); tab = 'bills'; renderPanel(true); break;
      case 'acqYes': { closeModal(true); showEnding(SC.acceptAcquisition(S)); break; }
      case 'acqHaggle': { const ok = SC.negotiateAcquisition(S); if (ok) { AUD.play('kaching'); acquisitionModal(); } else { AUD.play('sad'); openModal(`<div class="art">${ART.investor.shark()}</div><h2>They walked away</h2><p>"We'll pass." The buyer left. Another offer might come along later if you keep growing.</p><div class="btns"><button class="btn" data-act="close">Oh well</button></div>`); } break; }
      case 'acqNo': SC.declineAcquisition(S); closeModal(); break;
      case 'endProfit': closeModal(true); showEnding(SC.endRun(S, 'profitable', SC.valuation(S) * S.ownership / 100)); break;
      case 'newRun': {
        SC.newRun(S); closeModal(true); shownIdea = -1; stageShown = -1; crewSig = ''; paneSig = '';
        renderIdea(false); renderStage(true); renderTabs(); renderPanel(true); liveUpdate(); save();
        newsI = 0; showNews(SC.news(S)[0]);
        toast(`:sparkle: A brand new startup! Your Fame stars make everything earn ×${fameX()}.`);
        break;
      }
      case 'problem': problemModal(); break;
      case 'fireAsk': fireAsk(el.dataset.id); break;
      case 'fireSet': { AUD.play('click'); const g = $('fireGo'); if (g) fireDraw(g.dataset.id, Number(el.dataset.n)); break; }
      case 'fireYes': {
        const r = SC.fire(S, el.dataset.id, t, Number(el.dataset.n) || 1);
        if (!r) break;
        AUD.play('sad'); closeModal(true);
        if (r.cancelled) nextProblem = now() + rnd(90, 180);
        renderStage(); renderTabs(); renderPanel(true); liveUpdate(); save();
        openModal(`<div class="art">${ART.sprite[r.id]()}</div><h2>${r.cancelled ? 'Problem gone (the hard way)' : r.count > 1 ? `You let ${r.count} go` : 'You let them go'}</h2><p>${esc(r.line)}</p>
          <p>Severance paid: <b class="minus">${fmt(r.pay)}</b>. The office feels awkward, so everyone earns ×${SC.AWKWARD.mult} for ${SC.AWKWARD.secs} seconds.</p>
          <p class="tip">${ic('bulb')} Real life: firing is sometimes the right call, but it's never free. You pay severance, morale dips, and what they knew walks out the door.</p>
          <div class="btns"><button class="btn" data-act="close">Back to work</button></div>`);
        break;
      }
      case 'ousted': ousterModal(); break;
      case 'runOffice': electionResult(SC.runForOffice(S)); break;
      case 'leavePolAsk': leavePolAsk(); break;
      case 'leavePolYes': leftPolitics(SC.leavePolitics(S)); break;
      case 'rejoinPol': rejoinedPolitics(SC.rejoinPolitics(S)); break;
      case 'polAct': {
        const r = SC.polAct(S, el.dataset.id, t); if (!r) break;
        AUD.play(r.good ? 'kaching' : 'sad'); toast(`${r.good ? ':smile:' : ':eek:'} ${r.text}`); renderPanel(true); liveUpdate(); save();
        break;
      }
      case 'letter': letterModal(); break;
      case 'letterHit': {
        AUD.play('tap', 0); letterLeft--; letterLast = Date.now();
        if (letterLeft <= 0) { letterDraw(); reinstated('letter'); } else { letterDraw(); const b = $('letterHit'); b.classList.remove('jiggle'); void b.offsetWidth; b.classList.add('jiggle'); }
        break;
      }
      case 'favours': if (S.cash >= SC.favoursCost(S)) reinstated('pay'); break;
      case 'fixPay': { const r = SC.fixProblem(S, 'pay'); if (r) problemFixed(r); break; }
      case 'fixTap': fixTotal = fixLeft = SC.fixTaps(S); fixLastHit = Date.now(); fixTapModal(); break;
      case 'fixHit': {
        AUD.play('tap', 0); fixLeft--; fixLastHit = Date.now();
        if (fixLeft <= 0) { clearInterval(fixSlipTimer); const r = SC.fixProblem(S, 'tap'); if (r) problemFixed(r); }
        else { fixDraw(); const b = $('fixHit'); b.classList.remove('jiggle'); void b.offsetWidth; b.classList.add('jiggle'); }
        break;
      }
      case 'aud-sfx': AUD.set('sfx', !AUD.settings.sfx); AUD.unlock(); AUD.play('click'); settings(); break;
      case 'aud-music': AUD.set('music', !AUD.settings.music); AUD.unlock(); AUD.play('click'); settings(); break;
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'hofName') { e.preventDefault(); hallSubmit(); } });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'volRange') AUD.set('vol', Number(e.target.value));
    if (e.target.id === 'fireN') { const g = $('fireGo'); if (g) fireDraw(g.dataset.id, Number(e.target.value)); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'volRange') AUD.play('boop'); });
  // Safari only counts a tap as permission for sound when the finger lifts, so listen to all of these.
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(ev, () => AUD.unlock(), { capture: true, passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'nameInput') { const b = document.querySelector('[data-act=start],[data-act=rename]'); if (b) b.click(); } });

  // ---------------------------------------------------------------- days, bills and endings
  let lastDay = 0;
  function handleInbox() {
    if (SC.day(S) !== lastDay) { lastDay = SC.day(S); renderTabs(); }
    const keep = [];
    for (const ev of S.inbox.splice(0)) {
      if (ev.type === 'bills') {
        AUD.play('alarm'); toast(`:alarm: New bills: ${fmt(ev.total)}. You have ${SC.BILL_DUE} days to pay.`);
        if (tab !== 'bills') S.billsAlarm = true;
        renderTabs(); if (tab === 'bills') renderPanel(true);
        const bt = document.querySelector('[data-tab="bills"]'); const bar = $('tabs');
        if (bt && bar) bar.scrollTo({ left: bt.offsetLeft - 10, behavior: 'smooth' }); // make sure the ringing tab is on screen
      }
      else if (ev.type === 'campaignReady') { const m = SC.move(ev.key); if (m) { AUD.play('boop'); toast(`:sparkle: ${m[1]} is ready to run again!`); if (tab === 'boosts') renderPanel(true); } }
      else if (ev.type === 'recall') { AUD.play('sad'); toast(`:eek: Voters recalled you! You are no longer ${ev.office}.`); renderPanel(true); }
      else if (ev.type === 'overdue') { AUD.play('uhoh'); toast(':eek: A bill is overdue! Interest is being added every day.'); renderTabs(); }
      else if (ev.type === 'final' || ev.type === 'bankrupt' || ev.type === 'acquisition' || ev.type === 'profitable') {
        if (busy() && ev.type !== 'bankrupt') { keep.push(ev); continue; }
        if (ev.type === 'final') finalNotice();
        if (ev.type === 'bankrupt') { tut = null; document.querySelectorAll('#spot,.bubble').forEach((e) => e.remove()); showEnding(SC.endRun(S, 'bankrupt')); }
        if (ev.type === 'acquisition') acquisitionModal();
        if (ev.type === 'profitable') profitableModal();
      }
    }
    S.inbox.push(...keep);
  }
  function finalNotice() {
    AUD.play('sad');
    openModal(`<div class="art">${ART.icon.bill()}</div><h2>FINAL NOTICE</h2><p>You have a bill that's 10 days late. If it's still unpaid ${SC.BANKRUPT_AFTER - 10} days from now, the company goes <b>bankrupt</b> and the game ends.</p>
      <p class="tip">${ic('bulb')} Real life: stop buying new things until the bills are paid. Cash in the bank beats a fancy new hire.</p>
      <div class="btns"><button class="btn pink" data-act="goBills">Go to Bills</button></div>`);
  }
  function acquisitionModal() {
    const o = S.acqOffer; if (!o) return;
    AUD.play('kaching');
    const yours = o.price * S.ownership / 100;
    openModal(`<div class="art">${ART.investor.shark()}</div><h2>${esc(o.buyer)} wants to buy ${esc(S.name)}!</h2>
      <p>They're offering <b>${fmt(o.price)}</b> for the whole company. You own ${Math.round(S.ownership)}%, so you'd walk away with <b class="plus">${fmt(yours)}</b>.</p>
      <p>Selling <b>ends this game</b>: you'll see your results, then start a new startup with bonus Fame stars.</p>
      <p class="tip">${ic('bulb')} Real life: an acquisition is one of the most common ways founders cash out. Don't take the first offer without thinking: negotiate, or wait if you're still growing fast.</p>
      <div class="btns"><button class="btn" data-act="acqYes">${ic('handshake')} Sell for ${fmt(o.price)}</button>
      ${o.negotiated ? '' : '<button class="btn sun" data-act="acqHaggle">Ask for 30% more (might walk away)</button>'}
      <button class="btn white" data-act="acqNo">No thanks, keep growing</button></div>`);
  }
  function goalModal() {
    const g = SC.nextGoal(S);
    const road = SC.ROADMAP.map((r, i) => {
      const done = SC.roadDone(S, r), now = i === g.i;
      return `<li class="${done ? 'done' : now ? 'now' : ''}">${ic(r.icon)}<span>${esc(r.label)}</span><small>${i ? fmt(r.at) : 'start'}</small>${done ? '<em>✓</em>' : now ? `<em>${Math.floor(g.pct * 100)}%</em>` : ''}</li>`;
    }).join('');
    const mv = SC.nextMove(S);
    const moveBtn = mv && mv.ready ? `<div class="btns"><button class="btn sun" data-act="move">${ic(PLACE_ICON[mv.k])} Move to ${esc(mv.stage.name)}</button></div>` : '';
    const go = { acquired: S.acqOffer ? '<button class="btn" data-act="acqShow">See the offer</button>' : '',
      ipo: S.earned >= SC.IPO_AT ? `<button class="btn sun" data-act="ipo">${ic('bell')} Go public</button>` : '',
      profitable: SC.stageIdx(S) >= 4 && (S.profitStreak || 0) >= SC.PROFIT_DAYS ? '<button class="btn" data-act="endProfit">End as a Profitable Empire</button>' : '' };
    const paths = SC.winPaths(S).map((w) => `<div class="winpath ${w.ready ? 'ready' : ''}"><h3>${esc(w.title)}</h3><p>${esc(w.how)}</p>
      <div class="fixbar"><i style="width:${Math.max(2, Math.round(w.pct * 100))}%"></i></div><small>${esc(w.status)}</small>${go[w.id]}</div>`).join('');
    openModal(`<h2>${ic('flag')} How to win</h2><p>Grow from your bedroom into a giant company, then end it your way. Just don't go broke on the way!</p>
      <ol class="road">${road}</ol>${moveBtn}
      <h3 class="ways">3 ways to win</h3>${paths}
      ${S.unlocked.politics ? legendCard() : ''}
      <p class="tip">${ic('sparkle')} <b>Not ready to stop?</b> Keep growing past Skyscraper HQ to the Moon, Mars and a whole galaxy. The bigger your company when you win, the bigger your payout and your Hall of Fame rank.</p>
      <div class="winpath cashout"><h3>${ic('piggy')} Want to stop early?</h3><p>Cash out any time from the Co-working Space (${fmt(SC.CASHOUT_AT)}) on. A small buyer pays half what your share is worth. It counts as a win, just a smaller one.</p>
        ${SC.canCashOut(S) ? `<button class="btn white" data-act="cashOutAsk">Cash out for ${fmt(SC.cashOutValue(S))}</button>` : `<small>${fmt(S.earned)} of ${fmt(SC.CASHOUT_AT)}</small>`}</div>
      <p class="lose">${ic('eek')} <b>How you lose:</b> leave a bill unpaid ${SC.BANKRUPT_AFTER} days past its due date and you go bankrupt.</p>
      <p class="tip">${ic('star')} Every win gives you Fame stars for your next startup. The more of your company you still own, the more stars you get.</p>
      <div class="btns"><button class="btn sun" data-act="hall">${ic('trophy')} See the Hall of Fame</button><button class="btn white" data-act="close">Back to work</button></div>`);
    modal.querySelector('.modal').classList.add('goal');
  }
  function legendCard() {
    const checks = SC.legendChecks(S), ready = SC.legendReady(S);
    return `<div class="winpath legendcard ${ready ? 'ready' : ''}"><h3>${ic('star')} The true ending: win everything</h3>
      <p>Going public is nice. But a true legend wins <b>the business, a religion and their country</b>, all in one lifetime. You can keep playing afterwards.</p>
      <ul class="checks">${checks.map((c) => `<li class="${c.done ? 'done' : ''}"><b>${c.done ? '✓' : '○'} ${esc(c.label)}</b><small>${esc(c.how)}</small></li>`).join('')}</ul>
      ${S.legendCrowned ? `<small><b>👑 You won everything.</b> You're playing on as a Legend (everyone ×${SC.LEGEND_MULT}). Retire whenever you like.</small><button class="btn sun" data-act="legendAsk">${ic('star')} Retire as a Legend</button>`
        : ready ? `<button class="btn sun" data-act="legendShow">${ic('star')} Claim the true ending</button>` : `<small>${checks.filter((c) => c.done).length} of 3 done</small>`}</div>`;
  }
  /** The true ending ceremony: three wins, then keep playing or retire. */
  function legendCeremony() {
    if (!S.legendCrowned && !SC.legendReady(S)) return;
    SC.crownLegend(S); save();
    AUD.play('fanfare'); setTimeout(() => AUD.play('bell'), 700); confetti(160);
    const religionByMiracle = (S.miracles || 0) > 0;
    const card = (icon, art, what, how) => `<div class="win3"><div class="win3art">${art}</div><b>${icon} ${what}</b><small>${how}</small></div>`;
    openModal(`<p class="gametitle">THE TRUE ENDING</p><h2>You won everything</h2>
      <div class="win3row">
        ${card('🏢', ART.idea[SC.ideaLevel(S)](), 'Business', `${esc(S.name)} owns a whole galaxy`)}
        ${card('⛪', religionByMiracle ? ART.jesus() : ART.real.church(), 'Religion', religionByMiracle ? 'Personally saved by a miracle, in space' : 'Founded the Church of Bulby')}
        ${card('🏛', ART.podium(), 'Country', `${esc(SC.OFFICES[Math.max(4, SC.office(S))].name)}, with 100% approval`)}
      </div>
      <div class="ceremony"><p class="brave">"Ladies and gentlemen... the founder." <i>(slow clap)</i></p>
        <ul class="headlines-legend"><li>FOUNDER WINS BUSINESS, RELIGION AND COUNTRY IN ONE AFTERNOON. Experts: "Is that allowed?" Lawyers: "Technically, yes."</li>
        <li>100% APPROVAL RATING CONFIRMED. Pollsters checked three times. Even Elok's mom voted for you.</li>
        <li>Nation's grandmas declare a national cookie day in the founder's honour. Attendance: mandatory.</li>
        <li>Elok reportedly "fine", "totally fine", and "not crying, it's space dust".</li></ul></div>
      <p>You've reached the <b>true ending</b>, and the game keeps going. You're now a <b>Legend</b>: a crown, and everyone earns <b>×${SC.LEGEND_MULT}</b> from now on.</p>
      <p class="tip">${ic('flag')} Whenever you're ready, you can <b>retire as a Legend</b> from the goal screen (the 🚩 goal button): a ×${SC.LEGEND_BONUS} payout, double Fame stars and a WON EVERYTHING badge in the Hall of Fame.</p>
      <div class="btns"><button class="btn pink" data-act="close">👑 Keep playing as a Legend</button></div>`);
    modal.querySelector('.modal').classList.add('ending');
    renderTabs(); liveUpdate();
  }
  function legendAsk() {
    if (!S.legendCrowned && !SC.legendReady(S)) return;
    AUD.play('fanfare');
    openModal(`<div class="art">${ART.idea[SC.ideaLevel(S)]()}</div><h2>Retire as a Legend?</h2>
      <p>You won the business, a religion and your country. Retiring ends this company with the biggest payout in the game. (Or close this and keep playing.)</p>
      <table class="money"><tr><td>Your share is worth</td><td>${fmt(SC.valuation(S) * S.ownership / 100)}</td></tr><tr class="sum"><td>Legendary exit (×${SC.LEGEND_BONUS})</td><td class="plus">${fmt(SC.valuation(S) * S.ownership / 100 * SC.LEGEND_BONUS)}</td></tr></table>
      <p>This ends the game with <b>double Fame stars</b> and a very special badge in the Hall of Fame.</p>
      <div class="btns"><button class="btn sun" data-act="legendYes">${ic('star')} Win everything</button><button class="btn white" data-act="close">Not yet</button></div>`);
  }
  function profitableModal() {
    AUD.play('fanfare'); confetti(80);
    openModal(`<div class="art">${ART.idea[SC.ideaLevel(S)]()}</div><h2>You built a Profitable Empire!</h2>
      <p>Ten days in a row, your giant company made more than it spent, with every bill paid on time. That's what "default alive" means: you never <i>need</i> anyone's money again.</p>
      <p>You can end the game here as a winner, or keep growing (maybe someone will offer to buy you, or you can go public).</p>
      <div class="btns"><button class="btn" data-act="endProfit">End the game as a winner</button><button class="btn white" data-act="close">Keep growing</button></div>`);
  }
  function showEnding(f, quiet) {
    if (!f) return;
    if (!quiet) { AUD.play(f.win ? 'fanfare' : 'sad'); if (f.win) confetti(150); }
    const ceremony = f.type === 'legend' ? `<div class="ceremony"><div class="trio"><div>${ART.podium()}</div><div>${(S.miracles || 0) > 0 ? ART.jesus() : ART.icon.bulb()}</div><div>${ART.idea[SC.ideaLevel(S)]()}</div></div>
      <p class="brave">"Ladies and gentlemen... the founder." <i>(slow clap)</i></p>
      <ul class="headlines-legend"><li>FOUNDER WINS COUNTRY, RELIGION AND BUSINESS IN ONE AFTERNOON. Experts: "Is that allowed?" Lawyers: "Technically, yes."</li>
      <li>Nation's grandmas declare a national cookie day in the founder's honour. Attendance: mandatory.</li>
      <li>Elok reportedly "fine", "totally fine", and "not crying, it's space dust".</li></ul></div>` : '';
    const art = f.type === 'bankrupt' ? ART.icon.bill() : f.type === 'acquired' ? ART.investor.shark() : f.type === 'ipo' ? ART.sprite.unicorn() : f.type === 'retired' ? ART.icon.piggy() : ART.idea[SC.ideaLevel(S)]();
    const hof = !f.win ? '' : f.hofRank
      ? `<div class="hofbox done">${ic('trophy')} <b>You're #${f.hofRank} in the Hall of Fame!</b><button class="btn white" data-act="hall">See the Hall of Fame</button></div>`
      : `<div class="hofbox"><b>${ic('trophy')} What's your name, founder?</b><p class="hint">Add it to the Hall of Fame so everyone who plays can see what you walked away with.</p>
        <input id="hofName" maxlength="20" placeholder="Type your name" aria-label="Your name for the Hall of Fame" enterkeyhint="done" autocomplete="nickname" value="${esc(playerName())}">
        <div class="btns"><button class="btn sun" data-act="hofSubmit">Add me to the Hall of Fame</button><button class="btn white" data-act="hall">Just look</button></div><p class="hint" id="hofMsg" role="status"></p></div>`;
    openModal(`<div class="art">${art}</div><p class="gametitle">${f.type === 'legend' ? 'THE TRUE ENDING' : f.win ? 'You won!' : 'Game over'}</p><h2>${esc(f.title)}</h2><p>${esc(f.text)}</p>${ceremony}
      ${f.win ? `<p class="walkaway">You walked away with <b class="plus">${fmt(f.payout)}</b></p>${hof}` : ''}
      <table class="money"><tr><td>Company</td><td>${esc(S.name)}</td></tr><tr><td>Days played</td><td>${f.day}</td></tr>
      <tr><td>Total earned</td><td>${fmt(f.earned)}</td></tr><tr><td>You owned</td><td>${Math.round(f.ownership)}%</td></tr>
      ${f.win ? `<tr><td>Your payout</td><td class="plus">${fmt(f.payout)}</td></tr>` : ''}<tr><td>Trophies</td><td>${S.achievements.length} of ${SC.ACH.length}</td></tr>
      <tr class="sum"><td>Fame earned</td><td>${ic('star')} +${f.gain}</td></tr></table>
      <p class="hint" style="margin-top:10px">Your next startup keeps your Fame stars (everything earns ×${fameX()}), trophies and everything you've learned.</p>
      <div class="btns"><button class="btn pink" data-act="newRun">Start a new startup</button></div>`);
    modal.querySelector('.modal').classList.add('ending');
  }

  // ---------------------------------------------------------------- Hall of Fame (shared by everyone, served by worker/index.js)
  const HALL_URL = '/api/hall';
  const PLAYER_KEY = 'hts-player';
  const ENDING_BADGE = { legend: ['star', 'WON EVERYTHING'], ipo: ['bell', 'Went public'], acquired: ['handshake', 'Acquired'], profitable: ['city', 'Profitable Empire'], retired: ['piggy', 'Cashed out'] };
  function playerName() { try { return localStorage.getItem(PLAYER_KEY) || ''; } catch (e) { return ''; } }
  const hallOffline = () => location.protocol === 'file:';
  function hallTable(entries, mine) {
    if (!entries.length) return '<p>Nobody here yet. Win a game and be the first!</p>';
    return `<ol class="hall">${entries.map((e, i) => { const b = ENDING_BADGE[e.ending] || ['star', e.ending];
      return `<li class="${i < 3 ? 'top' + (i + 1) : ''}${mine && e.mine ? ' me' : ''}"><span class="rk">${i + 1}</span><span class="who"><b>${esc(e.player)}</b><small>${esc(e.company)} · ${ic(b[0])} ${esc(b[1])} · day ${e.days}</small></span><span class="amt">${fmt(e.payout)}</span></li>`; }).join('')}</ol>`;
  }
  async function hallModal() {
    AUD.play('click');
    const back = S.finished ? '<button class="btn white" data-act="hofBack">Back</button>' : '<button class="btn white" data-act="close">Back to work</button>';
    openModal(`<h2>${ic('trophy')} Hall of Fame</h2><p class="hint">The richest founders who ever played How to Startup.</p><div id="hallList"><p>Loading…</p></div><div class="btns">${back}</div>`);
    modal.querySelector('.modal').classList.add('hallmodal');
    const box = () => $('hallList');
    if (hallOffline()) { box().innerHTML = '<p>The Hall of Fame lives at howtostartup.party. Play there to see it!</p>'; return; }
    try {
      const r = await fetch(HALL_URL, { cache: 'no-store' }); const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'error');
      if (box()) box().innerHTML = hallTable(d.entries) + (d.total > d.entries.length ? `<p class="hint">Showing the top ${d.entries.length} of ${d.total}.</p>` : '');
    } catch (err) { if (box()) box().innerHTML = '<p>Couldn\'t reach the Hall of Fame right now. Check your connection and try again.</p>'; }
  }
  async function hallSubmit() {
    const f = S.finished, input = $('hofName'), msg = $('hofMsg'), btn = modal && modal.querySelector('[data-act=hofSubmit]');
    if (!f || !f.win || f.hofRank || !input) return;
    const player = input.value.trim().slice(0, 20);
    if (!player) { msg.textContent = 'Type your name first.'; input.focus(); return; }
    try { localStorage.setItem(PLAYER_KEY, player); } catch (e) { /* private mode */ }
    if (hallOffline()) { msg.textContent = 'The Hall of Fame only works at howtostartup.party.'; return; }
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch(HALL_URL, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ player, company: f.company || S.name, ending: f.type, payout: f.payout, days: f.day, earned: f.earned, runId: f.runId || S.runId }) });
      const d = await r.json();
      if (!r.ok) { msg.textContent = d.error || 'Something went wrong. Try again.'; btn.disabled = false; return; }
      f.hofRank = d.rank; save(); AUD.play('fanfare'); confetti(60);
      showEnding(f, true);
    } catch (err) { msg.textContent = 'Couldn\'t reach the Hall of Fame. Check your connection and try again.'; btn.disabled = false; }
  }

  // ---------------------------------------------------------------- cash out early
  function cashOutModal() {
    if (!SC.canCashOut(S)) return;
    const pay = SC.cashOutValue(S), full = SC.valuation(S) * S.ownership / 100;
    AUD.play('uhoh');
    openModal(`<div class="art">${ART.icon.piggy()}</div><h2>Cash out early?</h2>
      <p>A small local buyer will take ${esc(S.name)} off your hands today. They pay fast, but only half what it's worth.</p>
      <table class="money"><tr><td>Your share is worth</td><td>${fmt(full)}</td></tr><tr class="sum"><td>You'd walk away with</td><td class="plus">${fmt(pay)}</td></tr></table>
      <p>This <b>ends the game</b> as a win. You can add your name to the Hall of Fame, then start a new startup with Fame stars.</p>
      <p class="tip">${ic('bulb')} Real life: plenty of founders sell early for less, to lock in a good result instead of risking it all. Growing bigger first usually pays more.</p>
      <div class="btns"><button class="btn sun" data-act="cashOut">${ic('piggy')} Cash out for ${fmt(pay)}</button><button class="btn white" data-act="close">Keep growing</button></div>`);
  }

  // ---------------------------------------------------------------- staff problems
  function problemModal() {
    if (!S.problem) return;
    const P = SC.PROBLEMS[S.problem.id], cost = SC.fixCost(S);
    openModal(`<div class="art">${ART.sprite[S.problem.id]()}</div><h2>${esc(P[0])}</h2><p>${esc(P[1])}</p>
      <p>You're losing <b class="minus">${fmt(S.problem.bleed)} every second</b> until this is fixed. Lost so far: <b class="minus" data-live="lost">${fmt(S.problem.lost)}</b>.</p>
      <div class="btns"><button class="btn" data-act="fixPay" data-cost="${cost}">${esc(P[2])} (${fmt(cost)})</button>
      <button class="btn pink" data-act="fixTap">${esc(P[3])} (free, tap ${SC.fixTaps(S)}×)</button>
      ${S.owned[S.problem.id] ? `<button class="btn white" data-act="fireAsk" data-id="${S.problem.id}">Let them go (severance ${fmt(SC.severance(S, S.problem.id))})</button>` : ''}
      <button class="btn white" data-act="close">Later (keep losing money)</button></div>`);
    liveUpdate();
  }
  let fixTotal = 0, fixLastHit = 0, fixSlipTimer = 0;
  function fixDraw() {
    const b = $('fixHit'), bar = $('fixBar'); if (!b || !bar) return;
    b.querySelector('b').textContent = fixLeft;
    bar.style.width = `${(1 - fixLeft / fixTotal) * 100}%`;
  }
  function fireAsk(id) {
    const h = SC.hire(id), own = S.owned[id] || 0; if (!own) return;
    AUD.play('uhoh');
    const slider = own > 1 ? `<div class="firepick"><input id="fireN" type="range" min="1" max="${own}" step="1" value="1" aria-label="How many to fire">
      <div class="firequick"><button class="chip" data-act="fireSet" data-n="1">1</button>${own > 3 ? `<button class="chip" data-act="fireSet" data-n="${Math.ceil(own / 2)}">Half</button>` : ''}<button class="chip" data-act="fireSet" data-n="${own}">All ${own}</button></div></div>` : '';
    openModal(`<div class="art">${ART.sprite[id]()}</div><h2 id="fireTitle"></h2>
      <p id="fireLeft"></p>${slider}
      <table class="money"><tr><td>Earnings lost</td><td class="minus" id="fireLost"></td></tr>
      ${S.unlocked.bills ? '<tr><td>Upkeep &amp; tax saved</td><td class="plus" id="fireSaved"></td></tr><tr class="sum"><td>Profit change</td><td class="minus" id="fireNet"></td></tr>' : ''}
      <tr><td>Severance (pay now)</td><td class="minus" id="fireSev"></td></tr><tr><td>Money back</td><td>$0</td></tr>
      ${S.problem && S.problem.id === id ? '<tr><td>Their problem</td><td class="plus">Gone</td></tr>' : ''}</table>
      <p class="hint" style="margin-top:8px">Everyone earns ×${SC.AWKWARD.mult} for ${SC.AWKWARD.secs} seconds while the office gets over it.</p>
      <div class="btns"><button class="btn pink" id="fireGo" data-act="fireYes" data-id="${id}" data-n="1"></button><button class="btn white" data-act="close">Keep them</button></div>`);
    fireDraw(id, 1);
  }
  /** Refresh the fire popup for `n` helpers. */
  function fireDraw(id, n) {
    const h = SC.hire(id), own = S.owned[id] || 0; n = Math.max(1, Math.min(own, n));
    const each = h.cps * SC.hireMult(S, id) * SC.globalMult(S), up = h.cps * SC.UPKEEP[id] * Math.sqrt(SC.hireMult(S, id)) * SC.DAY, sev = SC.severanceFor(S, id, n);
    const set = (k, v) => { const e = $(k); if (e) e.textContent = v; };
    set('fireTitle', n === own && own > 1 ? `Fire all ${own} ${h.name}s?` : `Fire ${n} ${h.name}${n > 1 ? 's' : ''}?`);
    set('fireLeft', `You have ${own}. After this you'll have ${own - n}.`);
    if (S.unlocked.bills) { const e = SC.hireEcon(S, id); set('fireLost', `−${fmt(e.perDay * n)} a day`); set('fireSaved', `+${fmt((e.upkeepDay + e.taxDay) * n)} a day`); set('fireNet', `−${fmt(e.profitDay * n)} a day`); }
    else set('fireLost', `−${fmt(each * n)} every second`);
    set('fireSev', fmt(sev));
    const go = $('fireGo'); if (go) { go.dataset.n = n; go.dataset.cost = sev; go.textContent = `Fire ${n === own && own > 1 ? 'all' : n} (${fmt(sev)})`; go.disabled = S.cash < sev; }
    const r = $('fireN'); if (r && Number(r.value) !== n) r.value = n;
  }
  // ---------------------------------------------------------------- boardroom scandal
  const LETTER = 'Dear Board, I am writing to humbly ask for my job back. I started this company in my bedroom with a lightbulb called Bulby. The accusation is a big misunderstanding and I have learned a lot. I will return the good stapler. Please. Yours sincerely, the founder (and Bulby)';
  let letterLeft = 0, letterTotal = 0, letterLast = 0, letterTimer = 0;
  function ousterModal() {
    const o = S.ousted; if (!o) return;
    const cfo = o.cfo ? 'Your CFO, Brenda from Finance,' : 'Brenda, the CFO the board hired last week,';
    openModal(`<div class="art">${ART.cfo()}</div><h2>You've been removed as CEO!</h2>
      <p><b>${esc(o.who)}</b> accused you of <b>${esc(o.what)}</b>. The board panicked. ${cfo} is now interim CEO, and she has already cancelled the snack budget.</p>
      <p>While she's in charge, <b class="minus">everyone earns half</b>, including your taps.</p>
      <div class="btns"><button class="btn pink" data-act="letter">Write to the board (free, tap ${SC.letterTaps(S)}×)</button>
      <button class="btn" data-act="favours" data-cost="${SC.favoursCost(S)}">Call in favours (${fmt(SC.favoursCost(S))})</button>
      <button class="btn white" data-act="close">Later</button></div>
      <p class="tip">${ic('bulb')} Real life: boards can remove founders, even very famous ones. Keep your board informed and build trust before you need it.</p>`);
  }
  function letterModal() {
    letterTotal = letterLeft = SC.letterTaps(S); letterLast = Date.now();
    openModal(`<div class="letter" id="letter"><p id="letterText"></p></div><h2>Write to the board</h2><p>Tap to type. <b>Stop, and you start deleting!</b></p>
      <div class="fixbar"><i id="letterBar"></i></div>
      <div class="btns"><button class="btn pink huge" id="letterHit" data-act="letterHit">TYPE! <b>${letterLeft}</b> left</button></div>`);
    letterDraw();
    clearInterval(letterTimer);
    letterTimer = setInterval(() => {
      if (!$('letterHit') || !S.ousted) { clearInterval(letterTimer); return; }
      if (Date.now() - letterLast > SC_SLIP && letterLeft < letterTotal) { letterLeft++; letterDraw(); }
    }, 250);
  }
  const SC_SLIP = 600;
  function letterDraw() {
    const done = 1 - letterLeft / letterTotal, t = $('letterText'), b = $('letterHit'), bar = $('letterBar');
    if (t) t.textContent = LETTER.slice(0, Math.round(LETTER.length * done)) + (done < 1 ? '|' : '');
    if (b) b.querySelector('b').textContent = letterLeft;
    if (bar) bar.style.width = `${done * 100}%`;
  }
  function reinstated(how) {
    const r = SC.reinstate(S, how, now()); if (!r) return;
    clearInterval(letterTimer); AUD.play('fanfare'); confetti(80); nextOuster = now() + rnd(900, 1500) / (S.pol && S.pol.office ? 2 : 1);
    liveUpdate(); save();
    openModal(`<div class="art">${ART.idea[SC.ideaLevel(S)]()}</div><h2>You're back, CEO!</h2>
      <p>${how === 'pay' ? 'You called in some favours. An old friend from the golf club "had a word" with the board.' : 'The board read your letter, cried a little, and gave you your job back.'} Brenda has gone back to Finance, where she is much happier.</p>
      <p>The team is thrilled: <b class="plus">everyone ×${SC.OUST.comeback} for ${SC.OUST.comebackSecs} seconds</b>.</p>
      <div class="btns"><button class="btn" data-act="close">Back to work</button></div>`);
  }
  function fixTapModal() {
    const P = SC.PROBLEMS[S.problem.id];
    openModal(`<div class="art">${ART.sprite[S.problem.id]()}</div><h2>${esc(P[3])}!</h2><p>Tap the button as fast as you can. <b>Stop, and the work slips back!</b></p>
      <div class="fixbar"><i id="fixBar"></i></div>
      <div class="btns"><button class="btn pink huge" id="fixHit" data-act="fixHit">TAP! <b>${fixLeft}</b> left</button></div>`);
    fixDraw();
    clearInterval(fixSlipTimer);
    fixSlipTimer = setInterval(() => {
      if (!$('fixHit') || !S.problem) { clearInterval(fixSlipTimer); return; }
      if (Date.now() - fixLastHit > SC.FIX_SLIP_MS && fixLeft < fixTotal) {
        fixLeft = Math.min(fixTotal, fixLeft + 1); fixDraw(); $('fixBar').parentNode.classList.add('slip');
      } else $('fixBar').parentNode.classList.remove('slip');
    }, 250);
  }
  function problemFixed(r) {
    AUD.play('aww'); confetti(40);
    nextProblem = now() + rnd(90, 180);
    renderStage(); liveUpdate();
    openModal(`<div class="art">${ART.sprite[r.id]()}</div><h2>Fixed! Back to work.</h2><p>That problem cost you <b>${fmt(r.lost)}</b> while it lasted. The faster you fix things, the less you lose.</p>
      <p class="tip">${ic('bulb')} Real life: ${esc(r.tip)}</p><div class="btns"><button class="btn" data-act="close">Phew</button></div>`);
  }

  // ---------------------------------------------------------------- the tab bar scrolls by mouse drag and wheel too (touch already works)
  (function dragScroll(bar) {
    let down = false, startX = 0, startLeft = 0, moved = false;
    bar.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; startX = e.clientX; startLeft = bar.scrollLeft; });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = true; bar.classList.add('dragging'); }
      if (moved) bar.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => { down = false; setTimeout(() => bar.classList.remove('dragging'), 0); });
    bar.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); // a drag isn't a tab click
    bar.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && bar.scrollWidth > bar.clientWidth) { bar.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  })($('tabs'));

  // ---------------------------------------------------------------- the ☰ menu
  const GUIDES = [
    ['start-here', 'How to start a startup: the whole journey'],
    ['find-an-idea', 'How to find an idea people actually want'],
    ['talk-to-customers', 'How to talk to customers without fooling yourself'],
    ['build-a-first-version', 'Build a simple first version (with AI\'s help)'],
    ['money-basics', 'Money basics: runway, burn, pricing and profit'],
    ['set-up-the-business', 'Setting up the business: registering, banking, taxes'],
    ['first-customers', 'How to get your first 100 customers'],
    ['raising-money', 'Should you raise money? Investors explained'],
    ['first-hires', 'Your first hires (and when AI is enough)'],
    ['pricing', 'How to price your product'],
    ['marketing-on-a-budget', 'Marketing on a tiny budget'],
    ['cash-flow', 'Cash flow, explained simply'],
    ['pitching', 'How to pitch your idea in 60 seconds'],
    ['common-mistakes', '10 common first-time founder mistakes'],
    ['look-after-yourself', 'Looking after yourself while you build'],
  ];
  function menuModal() {
    AUD.play('click');
    openModal(`<h2>${ic('menu')} Menu</h2>
      <div class="menulist">
        <button data-act="close">${ic('bulb')} Back to the game</button>
        <button data-act="goal">${ic('flag')} How to win</button>
        <button data-act="hall">${ic('trophy')} Hall of Fame</button>
        <button data-act="settings">${ic('gear')} Settings and sound</button>
        <button data-act="fbOpen">${ic('mail')} Send feedback</button>
      </div>
      <h3>${ic('book')} Learn how real startups work</h3>
      <p class="hint" style="text-align:left">Short, plain-English guides to starting a real business. No jargon, no fluff.</p>
      <ul class="learnlist">${GUIDES.map(([slug, title]) => `<li><a href="learn/${slug}">${esc(title)}</a></li>`).join('')}</ul>
      <div class="menulist"><a href="learn/">${ic('book')} All guides</a><a href="how-to-play">${ic('scroll')} How to play</a><a href="glossary">${ic('book')} Startup glossary</a><a href="about">${ic('bulb')} About</a><a href="contact">${ic('mail')} Contact</a><a href="privacy">${ic('detective')} Privacy policy</a></div>`);
    modal.querySelector('.modal').classList.add('menu');
  }
  function settings() {
    const A = AUD.settings;
    const sw = (act, on, label) => `<button class="switch" role="switch" aria-checked="${on}" data-act="${act}"><span>${label}</span><i aria-hidden="true"></i><b>${on ? 'On' : 'Off'}</b></button>`;
    openModal(`<div class="art">${ART.idea[SC.ideaLevel(S)]()}</div><h2>Settings</h2>
      <div class="sound">${sw('aud-music', A.music, 'Music')}${sw('aud-sfx', A.sfx, 'Sound effects')}
        <button class="btn white" data-act="aud-test">Test sound</button>
        <p class="hint" id="audHint" style="margin:0">You should hear a beep, then a kazoo fanfare. Hear nothing? Turn your volume up. On iPhone, flip the silent switch on the side off and try again.</p>
        <label class="vol" for="volRange"><span>Volume</span><input id="volRange" type="range" min="0" max="1" step="0.05" value="${A.vol}"></label></div>
      <h3 class="looktitle">Office look</h3>
      <div class="looks">${[['auto', 'Follow my growth', 'sparkle'], ...SC.STAGES.slice(0, (S.maxStage || 0) + 1).map((st, k) => [st.id, st.name, PLACE_ICON[k]])].map(([id, name, icon]) => `<button class="chip" data-act="lookScene" data-v="${id}" aria-pressed="${(S.look || {}).scene === id || (!S.look && id === 'auto')}">${ic(icon)} ${esc(name)}</button>`).join('')}</div>
      <div class="looks">${[['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']].map(([id, name]) => `<button class="chip" data-act="lookSky" data-v="${id}" aria-pressed="${((S.look || {}).sky || 'day') === id}">${name}</button>`).join('')}</div>
      <p class="hint">Unlock more offices by growing. Your choice stays for every new startup.</p>
      <p>Rename your startup:</p><input id="nameInput" maxlength="28" value="${esc(S.name)}" aria-label="Company name">
      <div class="btns"><button class="btn" data-act="rename">Save name</button><button class="btn white" data-act="close">Back to work</button></div>
      <div class="btns" style="margin-top:12px"><button class="btn sun" data-act="hall">${ic('trophy')} Hall of Fame</button></div>
      <div id="resetZone" style="margin-top:16px"><button class="btn white" data-act="reset1">Start over</button></div>
      <p class="hint" style="margin-top:12px"><b>How to Startup</b> · Progress saves automatically on this device. All money is pretend. <a href="privacy">Privacy policy</a></p>`);
  }
  function ipoModal() {
    const pay = SC.valuation(S) * S.ownership / 100, stars = Math.max(1, SC.starsFor(S));
    openModal(`<div class="art">${ART.sprite.unicorn()}</div><h2>Go public?</h2><p>Your company is worth about <b>${fmt(SC.valuation(S))}</b>. You own ${Math.round(S.ownership)}%, so your shares are worth <b>${fmt(pay)}</b>.</p>
      <p>Going public <b>ends this game</b> as a win. Your next startup gets <b>${ic('star')} Fame stars</b> (they make everything earn more: the first 50 add 2% each, then each extra star adds a bit less). Trophies, tutorials and Mom's opinion of you carry over.</p>
      <p class="tip">${ic('bulb')} This is why owning more of your company matters: fewer investor slices means more stars.</p>
      <div class="btns"><button class="btn sun" data-act="doIpo">${ic('bell')} Ring the bell!</button><button class="btn white" data-act="close">Not yet</button></div>`);
  }

  function nameModal() {
    openModal(`<div class="art">${ART.bulby()}</div><p class="gametitle">How to Startup</p><h2>You had an idea! ${ic('bulb')}</h2><p>Every big company started as one little idea in someone's bedroom. Give yours a name:</p>
      <input id="nameInput" maxlength="28" placeholder="e.g. Pawsome Inc." aria-label="Company name"><div class="btns"><button class="btn pink" data-act="start">Let's go!</button></div>`);
  }
  /** Wipe everything and begin again, without reloading (a reload would re-save the old game on the way out). */
  function startOver() {
    try { localStorage.removeItem(KEY); } catch (err) { /* private mode */ }
    closeModal(true);
    tut = null; tutQ = [];
    document.querySelectorAll('#spot,.bubble,#golden,#alertBtn,#ipoBtn,#phone,.pop,.coin,.confetti,.toast').forEach((e) => e.remove());
    if (goldenEl) { clearTimeout(goldenEl._t); goldenEl = null; }
    nextGolden = nextHurdle = nextProblem = nextNag = nextOuster = Infinity; recentHurdles = [];
    shownIdea = -1; stageShown = -1; sceneShown = ''; placeHtml = ''; crewSig = ''; paneSig = ''; alertHtml = ''; cpsHtml = ''; ownerHtml = ''; ideaTagHtml = ''; goalHtml = ''; tab = 'shop';
    S = SC.newState('My Startup'); S.visited = []; S.created = now();
    $('coName').textContent = S.name; $('tapHint').hidden = false; $('pane').innerHTML = '';
    renderIdea(false); renderStage(true); renderTabs(); liveUpdate();
    save();
    nameModal();
  }

  // ---------------------------------------------------------------- boot
  function start() {
    S = load();
    const fresh = !S;
    if (fresh) { S = SC.newState('My Startup'); S.visited = []; S.created = now(); }
    renderIdea(false);
    $('menuBtn').innerHTML = ic('menu');
    $('pauseBtn').innerHTML = ic('pause');
    document.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !/input|textarea/i.test(e.target.tagName)) setPaused(!paused); });
    $('autoFinger').innerHTML = ic('pointer');
    $('tapHint').innerHTML = `Tap anywhere to work on your idea ${ic('pointer')}`;
    $('coName').textContent = S.name;
    renderStage(true); renderTabs(); if ($('world').classList.contains('open')) renderPanel(true);
    liveUpdate();
    if (S.unlocked.golden) nextGolden = now() + rnd(20, 60);
    if (S.unlocked.hurdles) nextHurdle = now() + rnd(60, 120);
    if (S.unlocked.problems && !S.problem) nextProblem = now() + rnd(60, 150);
    if (S.unlocked.scandal && !S.ousted) nextOuster = now() + rnd(300, 900);
    if (S.mom.borrowed && !S.mom.repaid) nextNag = now() + 30; else if (S.unlocked.bank) nextNag = now() + 120;
    if (fresh) nameModal();
    else if (S.lastSeen) {
      const away = Math.min(now() - S.lastSeen, 4 * 3600), amt = SC.baseCps(S) * away * 0.5;
      if (amt >= 1 && away > 60) { SC.earn(S, amt); openModal(`<div class="art">${ART.sprite.granny()}</div><h2>Welcome back!</h2><p>While you were gone, your team earned <b>${fmt(amt)}</b>. (Grandma did most of it.)</p><div class="btns"><button class="btn" data-act="close">Nice!</button></div>`); }
      else if (!S.tutorials.includes('welcome')) queueTut('welcome');
      else queueTut('goal');
    }
    if (S.finished) { closeModal(true); showEnding(S.finished); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
    requestAnimationFrame(frame);
  }
  window.__sc = { inbox: (ev) => S.inbox.push(ev), state: () => S, hurdle: () => showHurdle(), golden: () => spawnGolden(false), problem: () => { nextProblem = 0; } }; // handy for playtesting from the console
  start();
}
