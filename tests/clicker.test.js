// node --test tests/
const test = require('node:test');
const assert = require('node:assert');
require('../js/clicker-core.js');
const SC = globalThis.SC;

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/** A greedy idle player: taps a bit, buys the cheapest useful thing. */
function play(seconds, opts) {
  opts = opts || {};
  const rng = seeded(opts.seed || 7);
  const s = SC.newState('Test Co');
  const order = [];
  let t = 1000;
  for (let i = 0; i < seconds; i++) {
    t += 1;
    for (let k = 0; k < (opts.taps == null ? 3 : opts.taps); k++) SC.click(s, t);
    SC.tick(s, 1, t);
    for (const f of SC.checkUnlocks(s)) order.push(f);
    SC.checkAchievements(s);
    if (!opts.skipBills) SC.payAll(s);
    const saving = !opts.skipBills && s.bills.some((b) => !b.paid && b.due - SC.day(s) <= 4); // save up for bills due soon
    s.inbox.length = 0;
    if (opts.trace && i % 600 === 0 && s.unlocked.bills) { const c = SC.costs(s); opts.trace.push(`day ${SC.day(s)}: income/day ${SC.fmt(SC.incomePerDay(s))}, costs/day ${SC.fmt(c.total)} (${Math.round(c.total / Math.max(1, SC.incomePerDay(s)) * 100)}%), stage ${SC.STAGES[SC.stageIdx(s)].name}`); }
    if (opts.borrow && s.unlocked.bank && !s.mom.borrowed) SC.borrowMom(s, t);
    if (opts.borrow && s.mom.borrowed && !s.mom.repaid && s.cash > s.mom.amount * 3) SC.repayMom(s);
    if (saving) continue;
    for (const u of SC.availableUpgrades(s)) if (s.cash >= u.cost * 1.5) SC.buyUpgrade(s, u.id);
    for (const key of Object.keys(SC.CAMPAIGNS)) { const inf = SC.campaignInfo(s, key); if (inf.unlocked && inf.ready && !inf.active && s.cash > SC.campaignCost(s, key) * 3) SC.runCampaign(s, key, rng); }
    let best = null, bestScore = 0;
    for (const h of SC.HIRES) {
      const c = SC.cost(h.id, s.owned[h.id] || 0, 1);
      const score = h.cps / c;
      if (c <= s.cash && score > bestScore) { best = h.id; bestScore = score; }
    }
    if (best) SC.buy(s, best, 1);
    const mv = SC.nextMove(s); if (mv && mv.ready && s.cash >= mv.deposit * 1.5) SC.moveUp(s);
    if (s.unlocked.hurdles && i % 180 === 0) { const h = SC.pickHurdle(s, rng); if (h) SC.resolveHurdle(s, h.id, Math.floor(rng() * h.choices.length), t, rng); }
    if (s.unlocked.golden && i % 120 === 0) SC.goldenReward(s, t, rng);
    for (const k of ['cash', 'earned', 'allTime']) assert.ok(Number.isFinite(s[k]) && s[k] >= 0, `${k} = ${s[k]}`);
  }
  return { s, order, t };
}

test('features unlock in a gentle order as you play', () => {
  const { s, order } = play(1800);
  assert.deepStrictEqual(order.slice(0, 3), ['shop', 'boosts', 'bank']);
  assert.ok(order.includes('golden') && order.includes('hurdles') && order.includes('invest'), order.join());
  assert.ok(s.owned.granny > 0, 'grandmas get hired early');
  console.log(`  30 min: ${SC.fmt(s.earned)} earned, ${SC.fmt(SC.baseCps(s))}/s, stage ${SC.STAGES[SC.stageIdx(s)].name}`);
});

test('a dedicated session reaches the billion and can go public', () => {
  const { s } = play(4 * 3600, { taps: 4, borrow: true });
  console.log(`  4 h: ${SC.fmt(s.earned)} earned, ${SC.fmt(SC.baseCps(s))}/s, stage ${SC.STAGES[SC.stageIdx(s)].name}`);
  assert.ok(s.earned >= 1e9, 'should be able to IPO within a few hours of play');
  const stars = s.stars;
  const r = SC.ipo(s);
  assert.ok(r && r.gain >= 1);
  assert.equal(s.cash, 0); assert.equal(SC.totalOwned(s), 0);
  assert.ok(s.stars > stars && s.allTime > 1e9, 'fame and lifetime survive the reset');
  assert.ok(s.mom.repaid, 'Mom status carries over');
});

test('Mom & Dad lend exactly once and can be paid back', () => {
  const s = SC.newState('x');
  const amt = SC.borrowMom(s, 0);
  assert.ok(amt >= 1000); assert.equal(s.cash, amt); assert.equal(s.earned, 0, 'a loan is not income');
  assert.equal(SC.borrowMom(s, 10), null, 'no second loan');
  s.cash = amt - 1; assert.equal(SC.repayMom(s), false);
  s.cash = amt + 5; assert.equal(SC.repayMom(s), true); assert.equal(s.cash, 5);
  assert.equal(SC.repayMom(s), false, 'cannot pay twice');
  s.owned.granny = 10;
  const withCookies = SC.baseCps(s); s.mom.repaid = false; assert.ok(withCookies > SC.baseCps(s), 'repaying gives a bonus');
});

test('investors dilute ownership and respect the cooldown', () => {
  const s = SC.newState('x'); s.owned.robot = 5;
  const r = SC.takeDeal(s, 'shark', 1000, () => 0.9);
  assert.ok(r && s.ownership === 85 && s.smartMoney === 1);
  assert.equal(SC.takeDeal(s, 'angel', 1010), null, 'cooldown');
  assert.ok(SC.takeDeal(s, 'angel', 1000 + SC.PITCH_COOLDOWN) !== null);
});

test('numbers read like words', () => {
  assert.equal(SC.fmt(0), '$0'); assert.equal(SC.fmt(1234), '$1,234');
  assert.equal(SC.fmt(2.5e6), '$2.5 million'); assert.equal(SC.fmt(1e9), '$1 billion');
});

test('the first helpers are family and an AI assistant, not interns', () => {
  assert.deepStrictEqual(SC.HIRES.slice(0, 4).map((h) => h.id), ['sibling', 'robot', 'granny', 'intern']);
  const vis = SC.hireVisibility(SC.newState('x'));
  assert.equal(vis[0], 'mystery', 'only the next helper is teased at the start');
  for (const h of SC.HIRES) assert.ok(SC.UPGRADES.some((u) => u.target === h.id), `${h.id} has a boost`);
});

test('old saves (previous hiring order) keep their earning power', () => {
  const old = { v: 1, owned: { intern: 10, granny: 5, robot: 2 }, upgrades: ['click1', 'intern1', 'intern10', 'granny1'] };
  const s = SC.migrate(Object.assign(SC.newState('x'), old, { v: 1 }));
  assert.deepStrictEqual(s.owned, { sibling: 10, robot: 5, granny: 2 });
  assert.deepStrictEqual(s.upgrades.sort(), ['click1', 'robot1', 'sibling1', 'sibling5'].sort());
  assert.equal(s.v, 2);
});

test('real-life moves can fail: you pay, the move stays available, and odds improve', () => {
  const s = SC.newState('x'); s.earned = 1e6; s.cash = 1e6;
  const r1 = SC.buyUpgrade(s, 'real_pitch', () => 0.99); // unlucky roll
  assert.equal(r1, false, 'pitch needs investors unlocked');
  s.unlocked.invest = true;
  const fail = SC.buyUpgrade(s, 'real_pitch', () => 0.99);
  assert.ok(fail.real && !fail.success && fail.text);
  assert.equal(s.cash, 1e6 - SC.UPGRADES.find((u) => u.id === 'real_pitch').cost, 'you still pay');
  assert.ok(SC.availableUpgrades(s).some((u) => u.id === 'real_pitch'), 'the move comes back');
  assert.ok(Math.abs(SC.realChance(s, 'pitch') - 0.6) < 1e-9, 'learned something: +15%');
  const win = SC.buyUpgrade(s, 'real_pitch', () => 0.1);
  assert.ok(win.success && s.upgrades.includes('real_pitch'));
  SC.checkAchievements(s);
  assert.ok(s.achievements.includes('failup'));
});

test('staff problems stop that helper and drain money until you fix them', () => {
  const s = SC.newState('x'); s.owned = { granny: 10, sibling: 5 }; s.cash = 10000;
  const before = SC.baseCps(s);
  const p = SC.startProblem(s, 0, () => 0.1); // biggest earner: grandmas
  assert.equal(p.id, 'granny');
  assert.ok(SC.baseCps(s) < before && SC.hireCps(s, 'granny') === 0, 'grandmas stop working');
  const cashBefore = s.cash; SC.tick(s, 10, 10);
  assert.ok(s.cash < cashBefore + SC.baseCps(s) * 10, 'money drains');
  assert.ok(s.problem.lost > 0);
  assert.equal(SC.startProblem(s, 0), null, 'only one problem at a time');
  const cost = SC.fixCost(s);
  s.cash = cost - 1; assert.equal(SC.fixProblem(s, 'pay'), null, 'cannot afford the fix');
  const fixed = SC.fixProblem(s, 'tap');
  assert.ok(fixed && fixed.tip && !s.problem && s.problemsFixed === 1);
  assert.equal(SC.baseCps(s), before, 'back to work');
  s.cash = 0; SC.startProblem(s, 0); SC.tick(s, 100, 100); assert.ok(s.cash >= 0, 'never below zero');
});

test('bills arrive every 5 days, give 10 days to pay, then charge interest', () => {
  const s = SC.newState('x'); s.owned = { sibling: 20, robot: 5 }; s.earned = 2000; s.cash = 0;
  SC.checkUnlocks(s);
  assert.ok(s.unlocked.bills);
  for (let d = 0; d < 5 * 12; d++) SC.tick(s, 5, 0);
  const bills = s.bills.filter((b) => !b.paid);
  assert.ok(bills.length >= 1, 'first bills after 5 days');
  const b = bills[0];
  assert.equal(b.due, b.issued + 10);
  const before = b.amount;
  for (let d = 0; d < 10 * 12; d++) { s.cash = 0; SC.tick(s, 5, 0); }
  assert.equal(b.amount, before, 'no interest before the due date');
  for (let d = 0; d < 12; d++) { s.cash = 0; SC.tick(s, 5, 0); }
  assert.ok(b.amount > before, 'interest once overdue');
  assert.ok(s.inbox.some((e) => e.type === 'overdue'));
  s.cash = 1e9; assert.ok(SC.payBill(s, b.id)); assert.ok(b.paid);
});

test('ignoring bills long enough ends in bankruptcy; endings start a new run with fame', () => {
  const s = SC.newState('x'); s.owned = { sibling: 50 }; s.earned = 2000; s.cash = 0;
  SC.checkUnlocks(s);
  for (let d = 0; d < 40 * 12 && !s.inbox.some((e) => e.type === 'bankrupt'); d++) { s.cash = 0; SC.tick(s, 5, 0); }
  assert.ok(s.inbox.some((e) => e.type === 'bankrupt'));
  const f = SC.endRun(s, 'bankrupt'); assert.equal(f.gain, 0); assert.equal(f.win, false);
  SC.newRun(s); assert.equal(s.finished, null); assert.equal(s.bills.length, 0);
  // a buyer
  s.earned = 6e7; s.acqOffer = { buyer: 'MegaCorp', price: 1e9, negotiated: false };
  const r = SC.acceptAcquisition(s); assert.ok(r.win && r.payout === 1e9 && r.gain >= 1);
  SC.checkAchievements(s); assert.ok(s.achievements.includes('sold'));
});

test('costs are a real but manageable share of income across a run', () => {
  const trace = [];
  const { s } = play(3 * 3600, { taps: 4, trace });
  trace.forEach((l) => console.log('  ' + l));
  assert.ok(!s.bills.some((b) => !b.paid && SC.day(s) - b.due >= SC.BANKRUPT_AFTER), 'a bill-paying player never goes bankrupt');
});

test('campaigns: temporary boost, then a cooldown, then they come back', () => {
  const s = SC.newState('x'); s.owned = { sibling: 30, robot: 10 }; s.earned = 5000; s.cash = 1e6;
  const base = SC.cps(s, 0);
  assert.equal(SC.UPGRADES.some((u) => u.id === 'real_flyers'), false, 'flyers are a campaign, not a one-time upgrade');
  const r = SC.runCampaign(s, 'flyers', () => 0.1);
  assert.ok(r.success);
  assert.ok(Math.abs(SC.cps(s, 0) - base * 1.3) < 1e-6, 'boost is active');
  assert.equal(SC.runCampaign(s, 'flyers', () => 0.1), null, 'cannot run while active / cooling down');
  for (let i = 0; i < 12 + 1; i++) SC.tick(s, 5, 0); // a bit over a day
  assert.ok(Math.abs(SC.cps(s, 0) - base) < 1e-6, 'boost wore off after a day');
  assert.equal(SC.campaignInfo(s, 'flyers').ready, false, 'still cooling down');
  for (let i = 0; i < 3 * 12; i++) SC.tick(s, 5, 0);
  assert.ok(SC.campaignInfo(s, 'flyers').ready, 'back after its cooldown');
  assert.ok(s.inbox.some((e) => e.type === 'campaignReady' && e.key === 'flyers'));
  // a failed campaign costs money and can be retried straight away with better odds
  const cash = s.cash, f = SC.runCampaign(s, 'flyers', () => 0.99);
  assert.ok(!f.success && s.cash < cash && SC.campaignInfo(s, 'flyers').ready);
  assert.ok(SC.runCampaign(s, 'flyers', () => 0.1).success); SC.checkAchievements(s);
  assert.ok(s.achievements.includes('failup'));
  // campaigns cost more as the company grows
  const small = SC.campaignCost(s, 'samples'); s.owned.robot = 1e5; assert.ok(SC.campaignCost(s, 'samples') > small);
});

test('fixing problems yourself takes more taps for bigger helpers and gets harder each time', () => {
  const s = SC.newState();
  s.owned.sibling = 1; s.owned.unicorn = 1;
  s.problem = { id: 'sibling', normal: 1, bleed: 1, lost: 0 };
  const first = SC.fixTaps(s);
  assert.ok(first >= 25, `well above the old 12 taps (got ${first})`);
  s.problem.id = 'unicorn';
  assert.ok(SC.fixTaps(s) > first, 'top-tier helpers need more taps');
  s.problem.id = 'sibling'; s.problemsFixed = 10;
  assert.ok(SC.fixTaps(s) > first, 'harder after fixing a few');
  s.problem.id = 'unicorn'; s.problemsFixed = 999;
  assert.ok(SC.fixTaps(s) <= 120, 'capped so it stays doable on a phone');
});

test('the goal tracker always points at the next step and the three ways to win', () => {
  const s = SC.newState();
  let g = SC.nextGoal(s);
  assert.equal(g.label, 'The Garage'); assert.equal(g.pct, 0);
  s.earned = 500; assert.equal(SC.nextGoal(s).pct, 0.5);
  s.earned = 2e7; g = SC.nextGoal(s); assert.equal(g.label, 'Move to The Garage', 'a place you can afford is a move waiting to happen');
  assert.ok(g.move);
  s.stage = 3; assert.equal(SC.nextGoal(s).label, 'Buyers notice you');
  assert.ok(SC.winPaths(s).every((w) => !w.ready), 'nothing to claim yet');
  s.earned = 2e9; s.profitStreak = 3; s.stage = 4;
  g = SC.nextGoal(s); assert.equal(g.label, 'Moon Base', 'after you can win, the goal keeps going');
  assert.ok(SC.nextGoal({ earned: 2e15, stage: 7 }).done, 'Galactic HQ is the end of the road');
  const w = Object.fromEntries(SC.winPaths(s).map((x) => [x.id, x]));
  assert.ok(w.ipo.ready, 'IPO ready at $1B');
  assert.ok(!w.profitable.ready && w.profitable.pct > 0.5 && w.profitable.pct < 1, 'empire needs the 10-day streak');
  s.profitStreak = SC.PROFIT_DAYS; assert.ok(SC.winPaths(s).find((x) => x.id === 'profitable').ready);
  // the roadmap matches the real thresholds the game uses
  assert.equal(SC.ROADMAP.find((r) => r.at === SC.ACQ_AT).label, 'Buyers notice you');
  s.stage = 3; assert.ok(!SC.winPaths(s).find((x) => x.id === 'profitable').ready, 'the empire needs the skyscraper itself');
  assert.equal(SC.FEATURES.find((f) => f.id === 'ipo').when({ earned: SC.IPO_AT }), true);
});

test('firing a helper costs severance, refunds nothing, and ends their problem', () => {
  const s = SC.newState();
  assert.equal(SC.fire(s, 'granny', 0), null, 'nobody to fire');
  s.owned.granny = 3; s.cash = 0;
  const sev = SC.severance(s, 'granny');
  assert.ok(sev > 0 && sev < SC.cost('granny', 2, 1), 'severance is a slice of the price');
  assert.equal(SC.fire(s, 'granny', 0), null, 'cannot afford severance');
  s.cash = 1000; s.owned.robot = 2;
  s.problem = { id: 'granny', at: 0, bleed: 5, normal: 10, lost: 0 };
  const cpsBefore = SC.baseCps(s);
  const r = SC.fire(s, 'granny', 100);
  assert.ok(r && r.cancelled && !s.problem, 'problem leaves with them');
  assert.equal(s.owned.granny, 2);
  assert.equal(s.cash, 1000 - sev, 'paid severance, got nothing back');
  assert.ok(SC.baseCps(s) > cpsBefore, 'the rest of the grandmas get back to work');
  assert.ok(SC.cps(s, 110) < SC.baseCps(s), 'awkward office for a bit');
  assert.ok(Math.abs(SC.cps(s, 200) - SC.baseCps(s)) < 1e-9, 'then it passes');
  // firing someone else doesn't touch another helper's problem
  s.problem = { id: 'robot', at: 0, bleed: 1, normal: 1, lost: 0 };
  assert.ok(!SC.fire(s, 'granny', 300).cancelled && s.problem);
  SC.checkAchievements(s); assert.ok(s.achievements.includes('fired'));
});

test('firing several at once adds up each severance and can empty the team', () => {
  const s = SC.newState(); s.owned.intern = 6; s.cash = 1e9;
  const one = SC.severanceFor(s, 'intern', 1), three = SC.severanceFor(s, 'intern', 3), all = SC.severanceFor(s, 'intern', 6);
  assert.equal(one, SC.severance(s, 'intern'));
  assert.ok(three > one * 2 && three < one * 3, 'later ones are cheaper (smaller team, lower price)');
  assert.equal(SC.severanceFor(s, 'intern', 99), all, 'cannot fire more than you have');
  const r = SC.fire(s, 'intern', 0, 3);
  assert.equal(r.count, 3); assert.equal(s.owned.intern, 3); assert.equal(s.fired, 3);
  assert.equal(SC.fire(s, 'intern', 0, 50).count, 3, 'clamped to everyone left');
  assert.equal(s.owned.intern, 0);
  assert.equal(s.buffs.filter((b) => b.label === 'Awkward office').length, 2, 'one awkward spell per decision, not per person');
});

test('the shop shows each hire per day, matching what the bills charge', () => {
  const s = SC.newState(); s.unlocked.bills = true; s.owned.dog = 3; s.owned.granny = 7; s.upgrades.push('dog1');
  const team = ['dog', 'granny'].reduce((t, id) => t + s.owned[id] * SC.hireEcon(s, id).upkeepDay, 0);
  assert.ok(Math.abs(team - SC.costs(s).team) < 1e-6, 'upkeep shown = team cost on the bill');
  const tax = ['dog', 'granny'].reduce((t, id) => t + s.owned[id] * SC.hireEcon(s, id).taxDay, 0);
  assert.ok(Math.abs(tax - SC.costs(s).tax) < 1e-6, 'tax shown = tax on the bill');
  for (const h of SC.HIRES) { const e = SC.hireEcon(s, h.id); assert.ok(e.profitDay > 0, `${h.id} should always be a profitable hire`); }
  const e = SC.hireEcon(s, 'dog');
  assert.equal(e.perDay, e.perSec * SC.DAY);
});

test('hype meter: taps fill it, a full meter starts the Hype Train, then it cools down and fades when idle', () => {
  const s = SC.newState(); s.unlocked.hype = true; s.owned.granny = 10;
  const taps = Math.ceil(1 / SC.HYPE.perTap);
  let t = 100;
  for (let i = 0; i < taps - 1; i++) SC.click(s, t += 0.1);
  assert.equal(s.hype.trains, 0);
  SC.click(s, t += 0.1);
  assert.equal(s.hype.trains, 1, 'full meter starts the train');
  assert.ok(Math.abs(SC.cps(s, t + 1) - SC.baseCps(s) * SC.HYPE.mult) < 1e-6, `everyone ×${SC.HYPE.mult}`);
  SC.click(s, t + 1); assert.equal(s.hype.v, 0, 'no filling during the train or cooldown');
  const after = t + SC.HYPE.secs + SC.HYPE.cooldown + 1;
  for (let i = 0; i < 20; i++) SC.click(s, after + i * 0.1);
  const v = s.hype.v; assert.ok(v > 0);
  SC.tick(s, 5, after + 10); assert.ok(s.hype.v < v, 'hype fades when you stop tapping');
  const locked = SC.newState(); SC.click(locked, 1); assert.ok(!locked.hype, 'nothing before it unlocks');
});

test('late game: Bulby grows into a corporation and taps earn a share of per-second money', () => {
  const s = SC.newState(); s.owned.unicorn = 2;
  const base = SC.clickValue(s, 0);
  s.upgrades.push('corp1'); assert.equal(SC.ideaLevel(s), 5); assert.equal(SC.IDEA_FORMS[5].name, 'Bulby Inc. HQ');
  assert.ok(Math.abs(SC.tapPct(s) - 0.05) < 1e-9);
  assert.ok(SC.clickValue(s, 0) > base * 5 + SC.baseCps(s) * 0.049, 'x5 and 5% of per-second');
  s.upgrades.push('corp3', 'hustle', 'foundermode'); assert.equal(SC.ideaLevel(s), 7);
  assert.ok(Math.abs(SC.tapPct(s) - (0.05 + 0.2 + 0.02 + 0.05)) < 1e-9);
});

test('new places, hires and moves are all complete', () => {
  assert.equal(SC.RENT.length, SC.STAGES.length, 'every place has rent');
  for (const st of SC.STAGES.slice(1)) assert.ok(SC.ROADMAP.some((r) => r.at === st.at), `${st.name} is on the roadmap`);
  for (const h of SC.HIRES) {
    for (const table of ['UPKEEP', 'UPKEEP_WHAT', 'PROBLEMS', 'FIRE_LINES']) assert.ok(SC[table][h.id], `${h.id} missing ${table}`);
    assert.ok(SC.UPGRADES.some((u) => u.target === h.id), `${h.id} has upgrades`);
  }
  for (const m of SC.REAL_MOVES) assert.ok(SC.REAL_ODDS[m[0]], `${m[0]} has odds`);
  const art = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/clicker-art.js'), 'utf8');
  for (const m of SC.REAL_MOVES) assert.ok(art.includes(`${m[0]}: drawn('r-${m[0]}'`), `${m[0]} has a picture`);
  for (const h of SC.HIRES) assert.ok(art.includes(`${h.id}: drawn('${h.id}'`), `${h.id} has a sprite`);
  for (const a of SC.POL_ACTIONS) assert.ok(art.includes(`${a[0]}: drawn('p-${a[0]}'`), `${a[1]} has a picture`);
  assert.ok(SC.REAL_MOVES.every((m, i, a) => !i || a[i - 1][2] <= m[2]), 'moves are listed cheapest first');
  const s = SC.newState(); s.unlocked.bills = true; s.owned.granny = 10;
  const team = SC.costs(s).team; s.upgrades.push('real_cfo');
  assert.ok(Math.abs(SC.costs(s).team - team * 0.85) < 1e-6, 'a real CFO trims team costs by 15%');
  s.earned = 1e13; assert.equal(SC.STAGES[SC.stageIdx(s)].name, 'Your Bedroom', 'you only move when you choose to');
  assert.equal(SC.STAGES[SC.stageReached(s)].name, 'Mars Colony');
});

test('moving office is a choice: it needs the earnings and a deposit, raises rent and makes everyone better', () => {
  const s = SC.newState(); s.owned.granny = 5;
  assert.equal(SC.moveUp(s), null, 'not earned enough yet');
  s.earned = 1500; s.cash = 50; assert.ok(SC.nextMove(s).ready);
  assert.equal(SC.moveUp(s), null, 'cannot afford the deposit');
  s.cash = 1000; const cps = SC.baseCps(s);
  const m = SC.moveUp(s);
  assert.ok(m && SC.stageIdx(s) === 1 && s.cash === 1000 - SC.moveDeposit(1));
  assert.ok(Math.abs(SC.baseCps(s) - cps * SC.MOVE_PERK) < 1e-9, 'more space, more output');
  assert.equal(SC.costs(s).rent, SC.RENT[1]);
  assert.equal(SC.moveUp(s), null, 'one place at a time');
  const old = SC.migrateStage(Object.assign(SC.newState(), { earned: 2e9 }), { earned: 2e9 });
  assert.equal(old.stage, 4, 'older saves keep the office they had reached');
});

test('autoclickers tap for you while they run, then stop', () => {
  const s = SC.newState(); s.owned.granny = 4; s.earned = 1e4; s.cash = 1e5;
  const r = SC.runCampaign(s, 'robotfinger', () => 0);
  assert.ok(r && r.success); assert.equal(SC.autoRate(s), SC.CAMPAIGNS.robotfinger[1]);
  const e0 = s.earned; SC.tick(s, 1, 10);
  assert.ok(Math.abs(s.earned - e0 - (SC.cps(s, 10) + SC.clickValue(s, 10, true) * SC.autoRate(s))) < 1e-6);
  s.upgrades.push('corp1'); assert.ok(SC.clickValue(s, 10, true) < SC.clickValue(s, 10), 'robot taps get a smaller share of per-second money');
  for (let i = 0; i < 70; i++) SC.tick(s, 1, 11 + i);
  assert.equal(SC.autoRate(s), 0, 'it stops after a day');
});

test('boardroom scandal: earnings halve until you win the board back', () => {
  const s = SC.newState(); s.owned.granny = 10; s.cash = 0;
  const full = SC.cps(s, 0), tap = SC.clickValue(s, 0);
  const o = SC.startOuster(s, 0, () => 0);
  assert.ok(o && o.who && o.what && !o.cfo);
  assert.equal(SC.startOuster(s, 0), null, 'one scandal at a time');
  assert.ok(Math.abs(SC.cps(s, 1) - full * SC.OUST.mult) < 1e-9 && Math.abs(SC.clickValue(s, 1) - tap * SC.OUST.mult) < 1e-9);
  assert.equal(SC.reinstate(s, 'pay', 1), null, 'favours cost money');
  assert.ok(SC.letterTaps(s) >= 70);
  assert.ok(SC.reinstate(s, 'letter', 1) && !s.ousted);
  assert.ok(SC.cps(s, 2) > full, 'comeback boost');
  SC.checkAchievements(s); assert.ok(s.achievements.includes('comeback'));
  s.upgrades.push('real_cfo'); SC.startOuster(s, 5); assert.ok(s.ousted.cfo, 'your own CFO steps in');
  assert.ok(SC.letterTaps(s) > 70, 'grovelling gets harder each time');
});

test('politics: elections depend on approval, offices give perks, unpopular politicians get recalled', () => {
  const s = SC.newState(); s.unlocked.bills = true; s.owned.granny = 20; s.stage = 2; s.earned = 2e9; s.cash = 1e10;
  const rent = SC.costs(s).rent, tax = SC.taxRate(s);
  assert.equal(SC.runForOffice(Object.assign(SC.newState(), { earned: 1e7, cash: 1e9 })), null, 'too small to be taken seriously');
  const lose = SC.runForOffice(s, () => 0.99);
  assert.ok(lose && !lose.won && SC.office(s) === 0 && s.pol.approval === 40);
  assert.equal(SC.runForOffice(s, () => 0), null, 'must wait before running again');
  s.gameTime = SC.RERUN_DAYS * SC.DAY; assert.ok(SC.RERUN_DAYS <= 1, 'a quick rematch');
  const win = SC.runForOffice(s, () => 0);
  assert.ok(win.won && SC.office(s) === 1 && SC.costs(s).rent === rent * 0.75, 'councillor: cheaper rent');
  s.pol.office = 3; assert.equal(SC.taxRate(s), tax / 2, 'governor: half tax');
  const g = SC.globalMult(s); s.pol.office = 4; assert.ok(Math.abs(SC.globalMult(s) - g * 1.5) < 1e-9, 'president: everyone ×1.5');
  s.pol.approval = 90; assert.ok(SC.realChance(s, 'pitch') > SC.REAL_ODDS.pitch[0], 'popular founders get better odds');
  s.pol.approval = 10; assert.ok(SC.realChance(s, 'pitch') < SC.REAL_ODDS.pitch[0], 'unpopular ones get worse odds');
  SC.polDay(s); assert.equal(SC.office(s), 3, 'recalled from the top office');
  assert.ok(s.inbox.some((e) => e.type === 'recall'));
  const st = SC.polState(s); st.approval = 50; const a0 = st.approval;
  const r = SC.polAct(s, 'debate', 0, () => 0); assert.ok(r.good && st.approval === a0 + 15);
  assert.equal(SC.polAct(s, 'debate', 0, () => 0), null, 'cooldown');
  const lob = SC.polAct(s, 'lobby', 0, () => 0.9); assert.ok(lob.good && SC.taxRate(s) === 0, 'loophole: no tax for a while');
  const before = SC.campaignCost(s, 'popup'); s.pol.office = 1; assert.ok(SC.campaignCost(s, 'popup') > before, 'mayor perk lost below mayor');
});

test('leaving politics drops the perks, blocks a quick return and brings love-or-hate headlines', () => {
  const s = SC.newState(); s.unlocked.bills = true; s.owned.granny = 20; s.earned = 2e11; s.cash = 1e12; s.stage = 3;
  assert.equal(SC.leavePolitics(s), null, 'not in politics yet');
  const p = SC.polState(s); p.entered = true; p.office = 3;
  const taxIn = SC.taxRate(s), rentIn = SC.costs(s).rent;
  const r = SC.leavePolitics(s);
  assert.equal(r.was.name, 'Governor'); assert.equal(SC.office(s), 0);
  assert.ok(SC.taxRate(s) > taxIn && SC.costs(s).rent > rentIn, 'perks gone');
  assert.equal(SC.approvalOdds(s), 0, 'approval stops counting');
  assert.equal(SC.runForOffice(s, () => 0), null, 'cannot come straight back');
  assert.equal(SC.polAct(s, 'babies', 0, () => 0), null);
  const n = SC.news(s); const mixed = SC.mixedHeadlines(s);
  assert.ok(mixed.every((h) => n.includes(h)), 'the ticker is full of mixed headlines');
  assert.equal(SC.rejoinPolitics(s), null, 'the voters need a break first');
  s.gameTime = (SC.REJOIN_DAYS + 1) * SC.DAY; s.dayIndex = SC.MIXED_DAYS + 1;
  assert.equal(SC.runForOffice(s, () => 0), null, 'you have to choose to rejoin first');
  assert.ok(SC.canRejoin(s)); assert.equal(SC.rejoinPolitics(s).times, 1);
  assert.ok(!SC.polOut(s) && s.pol.entered, 'back in');
  assert.ok(SC.runForOffice(s, () => 0), 'back after the break');
  assert.ok(!SC.news(s).includes(mixed[0]), 'the fuss dies down');
  SC.checkAchievements(s); assert.ok(s.achievements.includes('steppeddown'));
  // and you can leave and come back as often as you like
  assert.ok(SC.leavePolitics(s)); assert.equal(s.pol.resigned, 2);
  s.gameTime += (SC.REJOIN_DAYS + 1) * SC.DAY; assert.equal(SC.rejoinPolitics(s).times, 2);
});

test('Galactic HQ needs a space battle against Elok first, with Grandma and a miracle as helpers', () => {
  const s = SC.newState(); s.earned = 2e15; s.cash = 1e15; s.stage = 6;
  assert.ok(SC.needsDuel(s, SC.nextMove(s)));
  assert.equal(SC.moveUp(s), null, 'no moving in before the battle');
  const play = (tps, d) => { let acc = 0; for (let i = 0; i < 1000 && !d.result; i++) { acc += tps * 0.05; const n = Math.floor(acc); acc -= n; SC.duelStep(d, n, 0.05); } return d.result; };
  const none = () => SC.newDuel(() => 0.99); // no Grandma, no prayer
  assert.equal(play(0, none()), 'lost');
  assert.equal(play(7, none()), 'lost', 'one lazy thumb is not enough: it is meant to be hard');
  assert.equal(play(10, none()), 'won', 'about 10 taps a second (two thumbs) wins');
  // Grandma: shows up part-way in some battles; her bribe works half the time and makes taps count 1.5x
  const g = SC.newDuel(() => 0.1);
  assert.ok(g.grandmaAt >= SC.DUEL_HELP.grandmaFrom && g.grandmaAt <= SC.DUEL_HELP.grandmaTo);
  assert.equal(SC.duelHelp(g, 'grandma'), null, 'not here yet');
  g.left -= g.grandmaAt;
  assert.equal(SC.duelHelp(g, 'grandma', () => 0.9).worked, false, 'Elok can refuse the cookies');
  assert.equal(SC.duelHelp(g, 'grandma', () => 0.1), null, 'she only tries once');
  const g2 = SC.newDuel(() => 0.1); g2.left -= g2.grandmaAt; SC.duelHelp(g2, 'grandma', () => 0.1); assert.equal(g2.mult, 1.5);
  const bribed = SC.newDuel(() => 0.99); bribed.mult = 1.5; assert.equal(play(8, bribed), 'won', 'with the bribe, 8 taps a second wins');
  // Mom: turns up in some battles; her "hug" is a chokehold that stops Elok pushing back for a few seconds
  const m = SC.newDuel(() => 0.1); assert.ok(m.momAt >= SC.DUEL_HELP.momFrom && m.momAt <= SC.DUEL_HELP.momTo);
  assert.equal(SC.duelHelp(m, 'mom'), null, 'not here yet');
  m.left -= m.momAt; const before = m.pos;
  assert.ok(SC.duelHelp(m, 'mom').worked && m.held === SC.DUEL_HELP.momHold);
  SC.duelStep(m, 0, 1); assert.equal(m.pos, before, 'Elok cannot push while held');
  assert.equal(SC.duelHelp(m, 'mom'), null, 'one hug per battle');
  assert.equal(SC.newDuel(() => 0.99).momAt, null, 'she does not come to every battle');
  // Prayer: only in some battles, only when close to losing, and it wins instantly
  const p = SC.newDuel(() => 0.2); assert.ok(p.canPray);
  assert.equal(SC.duelHelp(p, 'god'), null, 'only when you are close to losing');
  for (let i = 0; i < 200 && !SC.prayReady(p); i++) SC.duelStep(p, 0, 0.05);
  assert.ok(SC.prayReady(p));
  assert.ok(SC.duelHelp(p, 'god').worked && p.result === 'won' && p.miracle);
  const anyone = SC.newDuel(() => 0.99); assert.ok(anyone.canPray, 'every player can pray when close to losing');
  const twice = SC.newDuel(); for (let i = 0; i < 200 && !SC.prayReady(twice); i++) SC.duelStep(twice, 0, 0.05);
  SC.duelHelp(twice, 'god'); assert.equal(SC.duelHelp(twice, 'god'), null, 'only once');
  SC.winDuel(s, p); assert.ok(SC.moveUp(s) && SC.STAGES[SC.stageIdx(s)].id === 'galaxy');
  SC.checkAchievements(s); assert.ok(s.achievements.includes('deed') && s.achievements.includes('miracle'));
});

test('the true ending needs your country, a religion and the business', () => {
  const s = SC.newState(); s.earned = 3e15; s.owned.dragon = 5;
  assert.ok(!SC.legendReady(s) && SC.claimLegend(s) === null);
  s.pol = { office: 4, approval: 99, entered: true, cds: {} };
  s.stage = 7; s.upgrades.push('real_church');
  assert.ok(!SC.legendReady(s), 'the country needs 100% approval');
  s.pol.approval = 100; s.upgrades.pop(); assert.ok(!SC.legendReady(s), 'still needs a religion');
  s.upgrades.push('real_church'); assert.ok(SC.legendReady(s), 'founding the Church of Bulby counts');
  const g0 = SC.globalMult(s);
  assert.ok(SC.crownLegend(s) && s.legendCrowned && !s.finished, 'winning everything does not end the game');
  assert.ok(Math.abs(SC.globalMult(s) - g0 * SC.LEGEND_MULT) < 1e-9, 'Legends earn more as they keep playing');
  assert.equal(SC.crownLegend(s), false, 'crowned once');
  s.pol.approval = 70; assert.ok(!SC.legendReady(s), 'approval can slip later...');
  const share = SC.valuation(s) * s.ownership / 100;
  const f = SC.claimLegend(s); assert.ok(f, '...but a crowned Legend can still retire as one');
  assert.equal(f.type, 'legend'); assert.equal(f.payout, share * SC.LEGEND_BONUS);
  assert.ok(f.gain >= 2 && f.gain % 2 === 0, 'double Fame stars');
  SC.checkAchievements(s); assert.ok(s.achievements.includes('legend')); assert.equal(s.legends, 1, 'counted once, not twice');
  const t = SC.newState(); t.pol = { office: 5, approval: 100 }; t.stage = 7; t.miracles = 1; assert.ok(SC.legendReady(t), 'a miracle counts too');
  const church = SC.UPGRADES.find((u) => u.id === 'real_church');
  const early = SC.newState(); early.earned = 1e16; early.stage = 6; assert.ok(!church.req(early), 'the church needs Galactic HQ');
});

test('autoclickers are rentable boosts only', () => {
  assert.ok(!SC.UPGRADES.some((u) => u.kind === 'auto'), 'no permanent autoclickers');
  assert.ok(SC.CAMPAIGNS.robotfinger && SC.CAMPAIGNS.clickfarm, 'both are boosts');
  const s = SC.newState(); s.earned = 1e4; s.cash = 1e5;
  SC.runCampaign(s, 'robotfinger', () => 0); assert.equal(SC.autoRate(s), SC.CAMPAIGNS.robotfinger[1]);
  for (let i = 0; i < 70; i++) SC.tick(s, 1, i); assert.equal(SC.autoRate(s), 0, 'and they wear off');
});

test('Fame stars give a head start without breaking a new startup', () => {
  const s = SC.newState();
  const x = (n) => { s.stars = n; return SC.fameMult(s); };
  assert.equal(x(0), 1); assert.equal(x(10), 1.2); assert.equal(x(50), 2, 'first 50 stars: +2% each');
  assert.ok(x(51) > x(50) && x(1000) > x(500), 'more stars always helps');
  assert.ok(x(29247) > 10 && x(29247) < 20, 'a giant pile of stars is a big boost, not ×586');
  s.stars = 29247; assert.ok(SC.clickValue(s, 0) < 20, 'a brand-new bedroom tap stays small');
});

test('a new startup starts fresh: only Fame, trophies and lifetime records carry over', () => {
  const s = SC.newState('Chesnut'); s.earned = 1e18; s.allTime = 1e18; s.stage = 7; s.stars = 10;
  Object.assign(s.owned, { granny: 50, multiverse: 3 }); s.upgrades.push('real_church');
  s.pol = { approval: 100, office: 5, entered: true, mixedUntil: 99, cds: {} };
  s.legendCrowned = true; s.legends = 1; s.rexBeaten = true; s.miracles = 1; s.duelWins = 1;
  s.ousted = { at: 0 }; s.comebacks = 2; s.hype = 50; s.acqOffer = { price: 1 }; s.achievements.push('legend');
  SC.endRun(s, 'ipo'); SC.newRun(s);
  assert.equal(SC.office(s), 0, 'no inherited office or its ×1.5/×2 perks');
  assert.ok(!s.legendCrowned && !s.rexBeaten && !s.miracles && !s.ousted && !s.comebacks && !s.acqOffer && !s.hype, 'crown, battle and scandal reset');
  assert.ok(!SC.news(s).some((h) => SC.mixedHeadlines(s).includes(h)), 'no old politics headlines');
  assert.equal(SC.claimLegend(s), null, 'no instant Legend retirement on day 1');
  assert.equal(s.cash, 0); assert.equal(SC.totalOwned(s), 0); assert.equal(s.upgrades.length, 0);
  assert.ok(s.stars > 10 && s.allTime === 1e18 && s.legends === 1 && s.duelWins === 1 && s.achievements.includes('legend'), 'lifetime records kept');
  const vis = SC.hireVisibility(s); assert.equal(vis.filter((v) => v === 'shown').length, 0, 'hires are discovered again as this company grows');
  assert.equal(vis[0], 'mystery');
  // an old save that already leaked gets repaired on load
  const old = SC.newState('Leaky'); old.stage = 0; old.earned = 5e4; old.legendCrowned = true; old.rexBeaten = true; old.miracles = 1;
  old.pol = { approval: 100, office: 4, entered: true, mixedUntil: 40, cds: {} };
  SC.migrate(old);
  assert.ok(!old.legendCrowned && !old.rexBeaten && !old.miracles && SC.office(old) === 0);
});

test('politics only opens once this company is a unicorn', () => {
  const s = SC.newState(); s.earned = 5e8; s.cash = 1e9;
  SC.checkUnlocks && SC.checkUnlocks(s);
  assert.ok(!SC.politicsOpen(s)); assert.equal(SC.polAct(s, 'babies', 0, () => 0), null); assert.equal(SC.runForOffice(s, () => 0), null);
  s.earned = 1e9; assert.ok(SC.politicsOpen(s)); assert.ok(SC.polAct(s, 'babies', 0, () => 0));
  assert.ok(SC.OFFICES[1].need >= SC.POLITICS_AT, 'the first office needs a unicorn too');
  // a new startup has to earn it again
  s.unlocked.politics = true; s.unlocked.trophies = true; SC.endRun(s, 'ipo'); SC.newRun(s);
  assert.ok(!s.unlocked.politics && s.unlocked.trophies && !SC.politicsOpen(s));
});

test('political moves come back quickly', () => {
  assert.ok(SC.POL_ACTIONS.every((a) => a[4] <= 3), 'no political move waits more than 3 days');
  const s = SC.newState(); s.earned = 2e9; s.cash = 1e12; s.owned.granny = 50;
  assert.ok(SC.polAct(s, 'babies', 0, () => 0)); assert.equal(SC.polAct(s, 'babies', 0, () => 0), null, 'short wait');
  s.gameTime = SC.DAY; assert.ok(SC.polAct(s, 'babies', 0, () => 0), 'ready again after a day');
});

test('more political moves unlock as you climb the offices, each with a picture', () => {
  assert.ok(SC.POL_ACTIONS.length >= 12);
  for (let o = 0; o < SC.OFFICES.length; o++) assert.ok(SC.movesFor(o).length >= 1, `${SC.OFFICES[o].name} unlocks a move`);
  const s = SC.newState(); s.earned = 1e16; s.cash = 1e20; s.owned.granny = 50;
  const p = SC.polState(s);
  assert.equal(SC.polAct(s, 'treaty', 0, () => 0), null, 'locked until Galactic Chancellor');
  for (const a of SC.POL_ACTIONS) {
    p.office = a[5]; p.cds = {}; p.approval = 50;
    const r = SC.polAct(s, a[0], 0, () => 0);
    assert.ok(r && r.text, `${a[1]} works`);
  }
  assert.ok(SC.POL_ACTIONS.every((a) => a[4] <= 3));
});
