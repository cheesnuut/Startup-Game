// Run with: node --test tests/
// Plays thousands of simulated months with scripted "bot founders" and checks
// that the economy stays internally consistent (ledger == balances, no NaN, etc.).
const test = require('node:test');
const assert = require('node:assert');
require('../js/data.js');
require('../js/bank.js');
require('../js/engine.js');
require('../js/advisor.js');
const SG = globalThis.SG;

function ledgerOk(s) {
  for (const id of ['personal', 'operating']) {
    const sum = s.bank.transactions.filter((t) => t.accountId === id && t.status !== 'declined').reduce((a, t) => a + t.amount, 0);
    const bal = s.bank.accounts[id].balance;
    if (Math.abs(sum - bal) > 0.05) return `${id}: ledger ${sum} != balance ${bal}`;
  }
  return null;
}
function noNaN(obj, path = 's') {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'number' && !Number.isFinite(v) && v !== Infinity) return `${path}.${k} = ${v}`;
    if (v && typeof v === 'object') { const r = noNaN(v, `${path}.${k}`); if (r) return r; }
  }
  return null;
}
function capTableTotal(s) {
  const c = s.capTable;
  return c.founder + c.cofounder + c.pool + c.investors.reduce((t, i) => t + i.pct, 0);
}

/** A reasonably sensible founder bot. */
function playSmart(s, rngPick) {
  const B = SG.Bank;
  let guard = 0;
  while (!s.gameOver && guard++ < 200) {
    // resolve events
    while (s.eventQueue.length && !s.gameOver) {
      const ev = SG.currentEvent(s);
      SG.resolveEvent(s, rngPick(ev.choices.length));
    }
    if (s.gameOver) break;
    // paperwork
    if (s.metrics.pmf >= 15 && !s.company.incorporated) SG.doFormation(s, 'incorporate');
    if (s.company.incorporated && s.bank.accounts.operating.status === 'none') B.applyForAccount(s);
    if (s.bank.accounts.operating.status === 'info') B.provideAccountInfo(s);
    if (B.isOpen(s, 'operating')) {
      if (!s.company.vesting) SG.doFormation(s, 'vesting');
      if (!s.company.ipAssigned) SG.doFormation(s, 'ip');
      if (!s.flags.bookkeeping && s.month > 6) SG.doFormation(s, 'books');
      // fund the company once
      if (!s.flags.founderCapital && s.bank.accounts.personal.balance > 8000) {
        const amt = Math.floor(s.bank.accounts.personal.balance * 0.6);
        const r = B.executeTransfer(s, { from: 'personal', toType: 'own', to: 'operating', amount: amt });
        assert.ok(r.ok, r.msg);
      }
      // pay bills
      for (const b of B.openBills(s)) {
        const from = s.bank.accounts.operating.balance >= b.amount ? 'operating' : 'personal';
        B.executeTransfer(s, { from, toType: 'payee', to: b.payeeId, amount: b.amount, speed: 'standard', billId: b.id });
      }
      for (const p of s.bank.pending) if (p.requiresDocs) B.provideDocs(s, p.id);
      for (const inv of B.receivables(s)) if (inv.status === 'overdue') B.chaseInvoice(s, inv.id);
      // agents
      if (!s.agents.includes('dev') && !s.company.launched) SG.hireAgent(s, 'dev');
      if (s.company.launched && !s.agents.includes('support')) SG.hireAgent(s, 'support');
      if (s.rounds.length && !s.agents.includes('cfo')) { SG.hireAgent(s, 'cfo'); s.settings.autopay = true; }
      if (s.company.launched && s.rounds.length && s.hires.length < 2 && s.bank.accounts.operating.balance > 150000) SG.hireHuman(s, s.hires.length ? 'sales' : 'engineer');
      // offers
      for (const o of [...s.offers]) SG.acceptOffer(s, o.id);
      if (s.company.launched) s.settings.adBudget = s.bank.accounts.operating.balance > 60000 ? 2500 : s.bank.accounts.operating.balance > 15000 ? 500 : 0;
    }
    // spend focus
    let tries = 0;
    while (SG.focusLeft(s) > 0 && tries++ < 8 && !s.eventQueue.length) {
      let choice;
      if (s.founder.energy < 35) choice = 'rest';
      else if (s.bank.accounts.personal.balance < 2000 && !s.settings.founderSalary) choice = 'gig';
      else if (s.metrics.pmf < 30) choice = 'interview';
      else if (SG.actionStatus(s, 'launch').ok) choice = 'launch';
      else if (!s.company.launched) choice = s.metrics.product < 100 ? 'build' : (SG.arch(s).requiresLicense ? 'admin' : 'market');
      else if (SG.actionStatus(s, 'pitch').ok && SG.runway(s) < 8 && !s.offers.length) choice = 'pitch';
      else choice = ['sell', 'market', 'build', 'interview', 'refactor'][s.month % 5];
      const r = SG.doAction(s, choice);
      if (!r.ok) { const r2 = SG.doAction(s, 'rest'); if (!r2.ok) break; }
    }
    while (s.eventQueue.length && !s.gameOver) SG.resolveEvent(s, rngPick(SG.currentEvent(s).choices.length));
    if (s.gameOver) break;
    const res = SG.endMonth(s);
    assert.ok(res.ok, res.msg);
    const l = ledgerOk(s); assert.equal(l, null, l);
    const bad = s.bank.transactions.find((t) => !Number.isFinite(t.amount));
    assert.equal(bad, undefined, bad && JSON.stringify(bad));
    assert.ok(s.history.every((h) => Number.isFinite(h.burn)), 'burn must be finite');
    const n = noNaN(s.metrics, 'metrics') || noNaN(s.capTable, 'capTable'); assert.equal(n, null, n);
    assert.ok(Math.abs(capTableTotal(s) - 100) < 0.01, 'cap table sums to ' + capTableTotal(s));
    assert.ok(s.founder.energy >= 0 && s.founder.energy <= s.founder.energyMax);
    assert.ok(s.metrics.users >= 0);
  }
  return s;
}

test('every archetype × background plays to an ending without breaking invariants', () => {
  const endings = {};
  let games = 0;
  for (const arch of Object.keys(SG.ARCHETYPES)) {
    for (const bg of Object.keys(SG.BACKGROUNDS)) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = SG.newGame({ founderName: 'Bot', background: bg, archetype: arch, companyName: 'BotCo', idea: 'test', seed: seed * 7919 + arch.length });
        let k = seed;
        playSmart(s, (n) => (k = (k * 1103515245 + 12345) & 0x7fffffff) % n);
        assert.ok(s.gameOver, `game did not end: ${arch}/${bg}/${seed} at month ${s.month}`);
        endings[s.gameOver.type] = (endings[s.gameOver.type] || 0) + 1;
        games++;
        // advisor never throws on any state
        assert.ok(Array.isArray(SG.Advisor.tips(s)));
        assert.ok(typeof SG.Advisor.reply(s, 'what should I do next?') === 'string');
      }
    }
  }
  console.log(`  ${games} games; endings:`, endings);
  const wins = (endings.seriesA || 0) + (endings.profitable || 0) + (endings.acquired || 0);
  assert.ok(wins > games * 0.05, 'a sensible strategy should win sometimes');
  assert.ok(wins < games * 0.95, 'the game should not be trivially easy');
});

test('saves round-trip through JSON', () => {
  const s = SG.newGame({ background: 'seller', archetype: 'consumer_app', seed: 42 });
  SG.doAction(s, 'interview'); SG.endMonth(s);
  const copy = JSON.parse(JSON.stringify(s));
  assert.deepStrictEqual(copy, s);
});

test('PlayBank: transfers, OTP, holds and bills behave like a bank', () => {
  const s = SG.newGame({ background: 'engineer', archetype: 'b2b_saas', seed: 7 });
  const B = SG.Bank;
  assert.equal(B.reviewTransfer(s, { from: 'operating', toType: 'own', to: 'personal', amount: 10 }).ok, false, 'closed account cannot send');
  assert.equal(B.applyForAccount(s).ok, false, 'needs incorporation first');
  SG.doFormation(s, 'incorporate');
  assert.equal(s.bank.accounts.personal.balance, 30000 - 500);
  assert.ok(B.applyForAccount(s).ok);
  // force approval
  s.bank.accounts.operating.infoProvided = true;
  SG.endMonth(s);
  while (s.eventQueue.length) SG.resolveEvent(s, 0);
  assert.equal(s.bank.accounts.operating.status, 'open');
  // insufficient funds
  const big = B.reviewTransfer(s, { from: 'personal', toType: 'own', to: 'operating', amount: 999999 });
  assert.equal(big.ok, false);
  // internal transfer
  const before = s.bank.accounts.personal.balance;
  assert.ok(B.executeTransfer(s, { from: 'personal', toType: 'own', to: 'operating', amount: 5000 }).ok);
  assert.equal(s.bank.accounts.personal.balance, before - 5000);
  assert.equal(s.bank.accounts.operating.balance, 5000);
  // OTP
  const code = B.requestOtp(s);
  assert.equal(B.checkOtp(s, '000000') && code !== '000000', false);
  B.requestOtp(s); assert.equal(B.checkOtp(s, s.bank.otp.code), true);
  // wire costs a fee
  const legal = B.payeeByName(s, 'Hartwell & Ng Legal');
  assert.ok(B.executeTransfer(s, { from: 'operating', toType: 'payee', to: legal.id, amount: 100, speed: 'wire' }).ok);
  assert.equal(s.bank.accounts.operating.balance, 5000 - 125);
  // bill paid by standard transfer settles at month-end
  const bill = B.addBill(s, 'Hartwell & Ng Legal', 800, 'Test', 1, 'Legal');
  assert.ok(B.executeTransfer(s, { from: 'operating', toType: 'payee', to: bill.payeeId, amount: 800, billId: bill.id }).ok);
  assert.equal(bill.status, 'processing');
  SG.endMonth(s);
  assert.equal(bill.status, 'paid');
  // large incoming wire is held for KYC until documents are provided
  B.receive(s, 'operating', 150000, 'SAFE investment', 'Test VC', 'Investment', 1, { wire: true });
  while (s.eventQueue.length) SG.resolveEvent(s, 0);
  const bal = s.bank.accounts.operating.balance;
  SG.endMonth(s);
  const held = s.bank.pending.find((p) => p.requiresDocs);
  assert.ok(held, 'wire should be held');
  assert.ok(B.provideDocs(s, held.id).ok);
  assert.ok(s.bank.accounts.operating.balance > bal + 100000);
  assert.equal(ledgerOk(s), null);
});

test('classifier maps ideas to archetypes', () => {
  assert.equal(SG.classifyIdea('A dating app for dog owners').id, 'consumer_app');
  assert.equal(SG.classifyIdea('Payments and lending for gig workers').id, 'fintech');
  assert.equal(SG.classifyIdea('Scheduling software for dental clinics and patient reminders').id, 'healthtech');
  assert.equal(SG.classifyIdea('An AI agent that writes code reviews').id, 'ai_tool');
});

test('vesting returns unvested equity when a co-founder leaves early', () => {
  const s = SG.newGame({ background: 'engineer', archetype: 'b2b_saas', seed: 3 });
  const g = SG._makeG(s);
  g.addCofounder({ name: 'Test', bg: 'seller' }, 30, true);
  s.month += 6;
  g.cofounderLeaves('x');
  assert.equal(s.capTable.cofounder, 0);
  assert.ok(Math.abs(s.capTable.pool - 30) < 1e-9, 'all unvested equity back to company');
  const s2 = SG.newGame({ background: 'engineer', archetype: 'b2b_saas', seed: 3 });
  const g2 = SG._makeG(s2);
  g2.addCofounder({ name: 'Test', bg: 'seller' }, 30, false);
  s2.company.vesting = false; s2.company.cofounder.vesting = false;
  g2.cofounderLeaves('x');
  assert.ok(s2.flags.deadEquity);
});
