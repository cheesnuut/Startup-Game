/* Founder Mode — game engine. Pure state transitions, no DOM.
 * State is a plain JSON object, so it can be saved to localStorage and tested in Node. */
(function (SG) {
  'use strict';

  const NAMES = ['Ava Chen', 'Mateo Silva', 'Zara Okafor', 'Liam Novak', 'Noor Haddad', 'Kenji Ito', 'Sofia Rossi', 'Diego Ramos', 'Amara Diallo', 'Elias Berg', 'Maya Patel', 'Jonas Weber', 'Lina Kim', 'Omar Farouk', 'Iris Morgan', 'Theo Laurent', 'Priya Nair', 'Sam Okoro', 'Hana Sato', 'Leo Marchetti'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  SG.MAX_MONTHS = 48;

  // ------------------------------------------------------------------ RNG
  SG.rand = function (s) { // mulberry32, state kept in s.rng so saves are deterministic
    let t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const randInt = (s, a, b) => a + Math.floor(SG.rand(s) * (b - a + 1));
  const randRange = (s, a, b) => a + SG.rand(s) * (b - a);
  const pick = (s, arr) => arr[Math.floor(SG.rand(s) * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const roundTo = (n, step) => Math.round(n / (step || 1)) * (step || 1);
  SG.clamp = clamp;

  SG.monthLabel = (m) => `${MONTHS[(m - 1) % 12]} · Year ${Math.floor((m - 1) / 12) + 1}`;
  SG.arch = (s) => SG.ARCHETYPES[s.company.archetype];
  SG.bg = (s) => SG.BACKGROUNDS[s.founder.background];

  // ------------------------------------------------------------------ New game
  SG.newGame = function (opts) {
    const bg = SG.BACKGROUNDS[opts.background] || SG.BACKGROUNDS.engineer;
    const archId = SG.ARCHETYPES[opts.archetype] ? opts.archetype : 'b2b_saas';
    const A = SG.ARCHETYPES[archId];
    const seed = (opts.seed != null ? opts.seed : Math.floor(Math.random() * 2 ** 31)) | 0;
    const s = {
      version: 1, seed, rng: seed, month: 1,
      founder: { name: opts.founderName || 'Founder', background: opts.background in SG.BACKGROUNDS ? opts.background : 'engineer', energy: bg.energyMax || 100, energyMax: bg.energyMax || 100, xp: 0 },
      company: { name: opts.companyName || 'Untitled Startup', idea: opts.idea || '', archetype: archId, incorporated: false, vesting: false, ipAssigned: false, launched: false, launchMonth: null, cofounder: null, stageIdx: 0, waitlist: 0 },
      metrics: { product: 0, quality: 20, pmf: 5, awareness: 2, users: 0, paying: 0, mrr: 0, techDebt: 0, compliance: 10, reputation: 20 + (bg.reputation || 0) },
      settings: { price: A.price, adBudget: 0, founderSalary: 0, autopay: false },
      focus: { used: 0, penalty: 0 },
      agents: [], hires: [], subs: [],
      capTable: { founder: 100, cofounder: 0, pool: 0, investors: [] },
      rounds: [], offers: [],
      personalDebt: 0,
      flags: {}, mods: { discounts: [], cogsMult: 1 },
      momentum: 0,
      history: [], eventQueue: [], cooldowns: {}, lessons: [], achievements: [], log: [],
      monthState: { salesDeals: 0, actions: {} },
      stats: { hurdles: 0, profitStreak: 0, peakMrr: 0 },
      lastReport: null, gameOver: null,
    };
    SG.Bank.init(s, bg.savings);
    SG.log(s, `🌱 ${s.founder.name} quits their job to build ${s.company.name}: “${s.company.idea || 'a big idea'}”.`, 'story');
    s.history.push(snapshot(s));
    return s;
  };

  function snapshot(s) {
    return { month: s.month, cash: Math.round(s.bank.accounts.operating.balance), personal: Math.round(s.bank.accounts.personal.balance), mrr: Math.round(s.metrics.mrr), users: s.metrics.users, burn: 0 };
  }

  // ------------------------------------------------------------------ Small helpers
  SG.log = function (s, text, type) {
    s.log.unshift({ month: s.month, text, type: type || 'info' });
    if (s.log.length > 300) s.log.length = 300;
  };
  SG.metric = function (s, key, delta) {
    // The last points of fit and quality are the hardest to earn.
    if (delta > 0 && (key === 'pmf' || key === 'quality')) delta *= Math.max(0.05, 1 - (s.metrics[key] || 0) / 115);
    const caps = { product: 100, quality: 100, pmf: 100, awareness: 100, techDebt: 100, compliance: 100, reputation: 100 };
    const v = (s.metrics[key] || 0) + delta;
    s.metrics[key] = caps[key] ? clamp(v, 0, caps[key]) : Math.max(0, v);
  };
  SG.energy = function (s, d) { s.founder.energy = clamp(s.founder.energy + d, 0, s.founder.energyMax); };
  SG.xp = function (s, n) { s.founder.xp += n; };
  SG.level = function (s) {
    const lvl = Math.floor((Math.sqrt(1 + (8 * s.founder.xp) / 100) - 1) / 2);
    const base = 100 * lvl * (lvl + 1) / 2, next = 100 * (lvl + 1) * (lvl + 2) / 2;
    return { level: lvl + 1, title: SG.LEVELS[Math.min(lvl, SG.LEVELS.length - 1)], progress: (s.founder.xp - base) / (next - base), next: next - s.founder.xp };
  };
  SG.learn = function (s, id) {
    if (!SG.LESSONS[id] || s.lessons.includes(id)) return false;
    s.lessons.push(id); SG.xp(s, 15);
    SG.log(s, `📘 Founder lesson unlocked: ${SG.LESSONS[id].title}`, 'lesson');
    if (s.lessons.length >= 12) SG.achieve(s, 'scholar');
    return true;
  };
  SG.achieve = function (s, id) {
    if (!SG.ACHIEVEMENTS[id] || s.achievements.includes(id)) return false;
    s.achievements.push(id); SG.xp(s, 50);
    SG.log(s, `🏅 Achievement: ${SG.ACHIEVEMENTS[id].name}. ${SG.ACHIEVEMENTS[id].desc}`, 'achievement');
    return true;
  };
  function pickName(s) {
    const used = new Set([...(s.hires || []).map((h) => h.name), s.company.cofounder && s.company.cofounder.name]);
    const free = NAMES.filter((n) => !used.has(n));
    return pick(s, free.length ? free : NAMES);
  }

  // ------------------------------------------------------------------ Derived numbers
  SG.focusMax = function (s) {
    let f = 3;
    if (s.company.cofounder && s.company.cofounder.active) f += 1;
    if (s.founder.energy < 25) f -= 1;
    return Math.max(1, f - (s.focus.penalty || 0));
  };
  SG.focusLeft = (s) => SG.focusMax(s) - s.focus.used;

  SG.mult = function (s, kind) {
    const fm = (SG.bg(s).mult[kind] != null ? SG.bg(s).mult[kind] : 1);
    const cf = s.company.cofounder && s.company.cofounder.active ? SG.BACKGROUNDS[s.company.cofounder.bg] : null;
    const cm = cf && cf.mult[kind] != null ? cf.mult[kind] * 0.9 : 0;
    const tired = s.founder.energy < 30 ? 0.75 : 1;
    return Math.max(fm, cm) * tired;
  };

  SG.oversightCapacity = function (s) {
    return 2 + (s.company.cofounder && s.company.cofounder.active ? 2 : 0) + s.hires.length + (s.flags.approvalGates || 0);
  };

  SG.priceFactor = function (s) { const A = SG.arch(s); return Math.pow(A.price / s.settings.price, 0.55); };
  SG.appeal = function (s) {
    const m = s.metrics;
    return clamp(0.25 + (m.pmf / 100) * 0.9 + (m.quality / 100) * 0.35 - m.techDebt / 250, 0.1, 1.6);
  };

  SG.monthlyCosts = function (s) {
    const A = SG.arch(s);
    const payroll = s.hires.reduce((t, h) => t + h.salary, 0) * 1.1;
    const founder = s.settings.founderSalary * (1 + (s.company.cofounder && s.company.cofounder.active ? 1 : 0));
    const agents = s.agents.reduce((t, id) => t + SG.AGENTS[id].cost, 0);
    const tools = s.company.incorporated ? 120 : 0;
    const subs = s.subs.reduce((t, x) => t + x.cost, 0);
    const infra = s.company.launched ? Math.round(s.metrics.mrr * A.cogs * s.mods.cogsMult + 30 + s.metrics.users * A.infraPerUser) : 0;
    const ads = s.settings.adBudget;
    return { payroll: Math.round(payroll), founder, agents, tools, subs, infra, ads, total: Math.round(payroll + founder + agents + tools + subs + infra + ads) };
  };

  SG.burn = function (s) {
    // average operating net burn over the last 3 completed months (positive = losing money)
    const h = s.history.slice(-3).filter((x) => x.month > 0);
    const projected = SG.monthlyCosts(s).total - s.metrics.mrr * 0.97;
    if (!h.length) return projected;
    const avg = h.reduce((t, x) => t + x.burn, 0) / h.length;
    return Math.max(avg, projected * 0.5 + avg * 0.5);
  };
  SG.runway = function (s) {
    const cash = s.bank.accounts.operating.balance;
    const b = SG.burn(s);
    if (b <= 0) return Infinity;
    return Math.max(0, cash / b);
  };
  SG.valuation = function (s) {
    const A = SG.arch(s);
    const last = s.rounds.length ? s.rounds[s.rounds.length - 1].postMoney : 0;
    const arrVal = s.metrics.mrr * 12 * A.multiple * (0.5 + s.metrics.pmf / 100);
    return Math.round(Math.max(last, arrVal));
  };
  SG.founderStakeValue = (s) => Math.round(SG.valuation(s) * s.capTable.founder / 100);

  // ------------------------------------------------------------------ Stages
  SG.stageGoals = function (s) {
    return [
      s.metrics.pmf >= 25,
      s.company.incorporated && SG.Bank.isOpen(s, 'operating') && s.bank.accounts.operating.balance > 0,
      s.company.launched,
      s.metrics.paying > 0 && s.metrics.mrr > 0,
      s.metrics.mrr >= 10000,
      false,
    ];
  };
  function updateStage(s, report) {
    const goals = SG.stageGoals(s);
    let idx = s.company.stageIdx;
    while (idx < SG.STAGES.length - 1 && goals[idx]) {
      idx++;
      SG.xp(s, 60);
      const st = SG.STAGES[idx];
      SG.log(s, `🗺️ New stage: ${st.icon} ${st.name}. ${st.goal}`, 'stage');
      if (report) report.highlights.push(`🗺️ You reached the ${st.name} stage!`);
    }
    s.company.stageIdx = idx;
  }
  SG.updateStage = updateStage;

  // ------------------------------------------------------------------ Formation checklist
  SG.formation = function (s) {
    return [
      { id: 'incorporate', name: 'Register the company', done: s.company.incorporated, cost: '$500 registry fee (personal account)', desc: 'Creates a legal entity that can sign contracts, own IP, and take investment.' },
      { id: 'bank', name: 'Open a business bank account', done: SG.Bank.isOpen(s, 'operating'), cost: 'Free. Needs registration documents and a KYC review', desc: 'Keeps company money separate from yours. Go to the Bank tab.' },
      { id: 'fund', name: 'Fund the company', done: !!s.flags.founderCapital || s.rounds.length > 0, cost: 'Transfer from personal → business', desc: 'Move founder capital into the business account so the company can pay its bills.' },
      { id: 'vesting', name: 'Founder agreement with vesting', done: s.company.vesting, cost: s.agents.includes('legal') ? 'Free (Clause drafts it)' : '$1,200 legal bill', desc: '4-year vesting with a 1-year cliff for every founder.' },
      { id: 'ip', name: 'IP assignment agreements', done: s.company.ipAssigned, cost: s.agents.includes('legal') ? 'Free (Clause drafts it)' : '$800 legal bill', desc: 'Makes sure the company owns the code, brand, and designs.' },
      { id: 'books', name: 'Set up bookkeeping', done: !!s.flags.bookkeeping || s.agents.includes('cfo'), cost: '$100/mo accountant, or the Ledger agent', desc: 'Clean monthly books make tax time and due diligence painless.' },
    ];
  };

  SG.doFormation = function (s, id) {
    if (s.gameOver) return { ok: false, msg: 'Game over.' };
    const legal = s.agents.includes('legal');
    switch (id) {
      case 'incorporate':
        if (s.company.incorporated) return { ok: false, msg: 'Already registered.' };
        if (s.bank.accounts.personal.balance < 500) return { ok: false, msg: 'You need $500 in your personal account.' };
        SG.Bank.post(s, 'personal', -500, 'Company registration fee', 'Business Registry Office', 'Government');
        s.company.incorporated = true; SG.metric(s, 'compliance', 10); SG.xp(s, 30);
        SG.achieve(s, 'legit');
        SG.log(s, `📜 ${s.company.name} is officially registered.`, 'story');
        return { ok: true, msg: `${s.company.name} is registered! Next, open a business bank account in the Bank tab.` };
      case 'vesting':
        if (!s.company.incorporated) return { ok: false, msg: 'Register the company first.' };
        if (s.company.vesting) return { ok: false, msg: 'Already signed.' };
        if (!legal) SG.Bank.addBill(s, 'Hartwell & Ng Legal', 1200, 'Founder agreement & vesting', 1, 'Legal');
        s.company.vesting = true; SG.metric(s, 'compliance', 6); SG.learn(s, 'vesting'); SG.xp(s, 20);
        if (s.company.cofounder) s.company.cofounder.vesting = true;
        checkCleanCap(s);
        return { ok: true, msg: legal ? 'Clause drafted your founder agreement with 4-year vesting. Signed!' : 'Signed. Hartwell & Ng sent a $1,200 bill. Pay it in the Bank tab.' };
      case 'ip':
        if (!s.company.incorporated) return { ok: false, msg: 'Register the company first.' };
        if (s.company.ipAssigned) return { ok: false, msg: 'Already signed.' };
        if (!legal) SG.Bank.addBill(s, 'Hartwell & Ng Legal', 800, 'IP assignment agreements', 1, 'Legal');
        s.company.ipAssigned = true; SG.metric(s, 'compliance', 6); SG.learn(s, 'ip_assignment'); SG.xp(s, 20);
        checkCleanCap(s);
        return { ok: true, msg: legal ? 'Clause drafted the IP assignments. Signed!' : 'Signed. A $800 legal bill is in PlayBank.' };
      case 'books':
        if (!s.company.incorporated) return { ok: false, msg: 'Register the company first.' };
        if (s.flags.bookkeeping) return { ok: false, msg: 'Already set up.' };
        s.flags.bookkeeping = true; s.subs.push({ id: 'books', name: 'Bookkeeping (Abacus & Pine)', vendor: 'Abacus & Pine Accountants', cost: 100 });
        SG.metric(s, 'compliance', 5);
        return { ok: true, msg: 'Abacus & Pine will keep your books for $100/month.' };
      default: return { ok: false, msg: 'Use the Bank tab for that.' };
    }
  };
  function checkCleanCap(s) { if (s.company.vesting && s.company.ipAssigned) SG.achieve(s, 'clean_cap'); }

  // ------------------------------------------------------------------ Actions
  SG.actionStatus = function (s, id) {
    const a = SG.ACTIONS.find((x) => x.id === id);
    if (s.gameOver) return { ok: false, why: 'Game over' };
    if (s.eventQueue.length) return { ok: false, why: 'Resolve the current event first' };
    if (SG.focusLeft(s) < a.focus) return { ok: false, why: 'Not enough focus this month' };
    if (a.energy > 0 && s.founder.energy < a.energy) return { ok: false, why: 'Too exhausted. Rest first.' };
    const A = SG.arch(s);
    switch (id) {
      case 'refactor': if (s.metrics.product <= 0) return { ok: false, why: 'Nothing built yet' }; break;
      case 'pitch':
        if (!s.company.incorporated) return { ok: false, why: 'Register the company first' };
        if (!SG.Bank.isOpen(s, 'operating')) return { ok: false, why: 'Needs a business bank account' };
        break;
      case 'launch':
        if (s.company.launched) return { ok: false, why: 'Already launched' };
        if (s.metrics.product < 100) return { ok: false, why: `MVP is ${Math.floor(s.metrics.product)}% done` };
        if (!SG.Bank.isOpen(s, 'operating')) return { ok: false, why: 'You need a business account to collect revenue' };
        if (A.requiresLicense && !(s.flags.licenseReviewed && s.metrics.compliance >= 50)) return { ok: false, why: 'Regulated: licence review + 50 compliance needed' };
        break;
    }
    return { ok: true };
  };

  SG.doAction = function (s, id) {
    const st = SG.actionStatus(s, id);
    if (!st.ok) return { ok: false, msg: st.why };
    const a = SG.ACTIONS.find((x) => x.id === id);
    const A = SG.arch(s);
    const m = s.metrics;
    s.focus.used += a.focus;
    SG.energy(s, -a.energy);
    s.monthState.actions[id] = (s.monthState.actions[id] || 0) + 1;
    let msg = '';
    switch (id) {
      case 'interview': {
        const gain = 9 * SG.mult(s, 'pmf') * (1 - m.pmf / 110) * randRange(s, 0.8, 1.2);
        SG.metric(s, 'pmf', gain);
        if (!s.company.launched) s.company.waitlist += Math.round(A.brandUsers * 3 + 1);
        SG.xp(s, 10); SG.achieve(s, 'first_step');
        if (m.pmf >= 20) SG.learn(s, 'validate_first');
        const quotes = ['“I would pay for this yesterday.”', '“Honestly, it\'s a nice-to-have.”', '“We hack this together with spreadsheets today.”', '“If it saved me an hour a week, I\'m in.”', '“The current tools are awful.”', '“I don\'t really have this problem.”'];
        msg = `You talked to ${randInt(s, 4, 9)} people. Best quote: ${pick(s, quotes)} Product-market fit +${gain.toFixed(1)}.`;
        break;
      }
      case 'build': {
        if (!s.company.launched) {
          const gain = 13 * SG.mult(s, 'build') * (1 - m.techDebt / 200) / A.effort * randRange(s, 0.85, 1.15);
          SG.metric(s, 'product', gain); SG.metric(s, 'techDebt', 4);
          SG.metric(s, 'quality', 1.5 * (SG.mult(s, 'quality') || 1));
          if (m.pmf < 20) s.flags.buildTrap = (s.flags.buildTrap || 0) + 1;
          msg = `You ship features. MVP +${gain.toFixed(1)}% (now ${Math.floor(m.product)}%).` + (m.pmf < 20 ? ' ⚠️ You haven\'t validated demand much yet.' : '');
        } else {
          const gain = 6 * Math.max(SG.mult(s, 'build'), 0.7) * (SG.mult(s, 'quality') || 1) * (1 - m.techDebt / 220);
          SG.metric(s, 'quality', gain); SG.metric(s, 'techDebt', 3); SG.metric(s, 'pmf', 1);
          msg = `New features shipped. Quality +${gain.toFixed(1)}.`;
        }
        SG.xp(s, 10);
        break;
      }
      case 'refactor': {
        const d = Math.min(m.techDebt, 15);
        SG.metric(s, 'techDebt', -15); SG.metric(s, 'quality', 2); SG.xp(s, 8);
        msg = `Tech debt −${d.toFixed(0)}. Things feel faster and stabler.`;
        break;
      }
      case 'market': {
        const gain = 6 * SG.mult(s, 'market');
        SG.metric(s, 'awareness', gain);
        let w = 0;
        if (!s.company.launched) { w = Math.round(A.brandUsers * 20 * SG.mult(s, 'market') * randRange(s, 0.7, 1.3) + 2); s.company.waitlist += w; }
        SG.xp(s, 8);
        msg = `Awareness +${gain.toFixed(1)}.` + (w ? ` ${w} people joined the waitlist (${s.company.waitlist} total).` : '');
        break;
      }
      case 'sell': {
        const [lo, hi] = A.salesDeal;
        if (!s.company.launched) {
          SG.metric(s, 'pmf', 3 * SG.mult(s, 'sell'));
          const w = Math.round(randRange(s, lo, hi) * 0.6 * SG.mult(s, 'sell')) + 1;
          s.company.waitlist += w;
          msg = A.billing === 'invoice' ? `${w} companies signed letters of intent. Proof of demand, and a pipeline for launch.` : `${w} pre-orders and sign-ups from partners and outreach.`;
        } else {
          const deals = Math.max(0, Math.round(randRange(s, lo, hi + 0.99) * SG.mult(s, 'sell') * SG.appeal(s) * SG.priceFactor(s)));
          s.monthState.salesDeals += deals;
          msg = A.billing === 'invoice' ? `Demos booked, and ${deals} new account${deals === 1 ? '' : 's'} closed! They go live at month-end.` : `Partnerships and outreach bring ${deals} new users at month-end.`;
        }
        SG.xp(s, 10);
        break;
      }
      case 'pitch': msg = pitch(s); SG.xp(s, 12); break;
      case 'network': {
        const r = SG.rand(s);
        if (!s.company.cofounder && !s.flags.cofounderOffered && r < 0.45) {
          s.flags.cofounderOffered = s.month;
          const bgs = Object.keys(SG.BACKGROUNDS).filter((b) => b !== s.founder.background && b !== 'student');
          const bgId = pick(s, bgs);
          queueEvent(s, 'cofounder_candidate', { name: pickName(s), bg: bgId, bgName: SG.BACKGROUNDS[bgId].name, ask: randInt(s, 20, 40) });
          msg = 'You met someone interesting...';
        } else if (r < 0.7) {
          s.flags.warmIntro = true; SG.metric(s, 'reputation', 2);
          msg = 'A fellow founder offers a warm intro to an investor. Your next pitch is much more likely to land.';
        } else {
          SG.metric(s, 'reputation', 3); SG.metric(s, 'awareness', 2); SG.metric(s, 'pmf', 1.5);
          msg = 'Good conversations, a few useful contacts, and one brutal piece of feedback. Reputation +3.';
        }
        if (s.flags.cofounderOffered && s.month - s.flags.cofounderOffered > 6) s.flags.cofounderOffered = 0;
        SG.xp(s, 8);
        break;
      }
      case 'admin': {
        const gain = 12 * SG.mult(s, 'admin');
        SG.metric(s, 'compliance', gain); SG.xp(s, 8);
        msg = `Policies written, contracts filed, receipts reconciled. Compliance +${gain.toFixed(0)}.`;
        break;
      }
      case 'gig': {
        const pay = roundTo(randRange(s, 2500, 4000), 50);
        SG.Bank.post(s, 'personal', pay, 'Consulting invoice paid', 'Freelance client', 'Income');
        SG.xp(s, 5);
        msg = `A consulting gig pays ${SG.fmtMoney(pay)} into your personal account. Rent is covered.`;
        break;
      }
      case 'rest': {
        s.flags.restCount = (s.flags.restCount || 0) + 1;
        if (s.flags.restCount >= 3 && !s.flags.burnedOut) SG.achieve(s, 'zen');
        SG.learn(s, 'burnout');
        msg = 'You slept 9 hours, went for a hike, and saw friends. Energy restored.';
        break;
      }
      case 'launch': {
        s.company.launched = true; s.company.launchMonth = s.month;
        const users = Math.round(s.company.waitlist * 0.6 + m.awareness * A.brandUsers * 2) + 1;
        m.users = users; m.paying = Math.round(users * A.conv);
        SG.metric(s, 'awareness', 10); SG.xp(s, 100); SG.achieve(s, 'shipped');
        if (m.quality < 45 && SG.rand(s) < 0.55) queueEvent(s, 'launch_outage', {});
        SG.log(s, `🚀 ${s.company.name} launched to ${users} ${A.billing === 'invoice' ? 'accounts' : 'users'}!`, 'story');
        msg = `🚀 Launched! ${users} ${A.billing === 'invoice' ? 'accounts' : 'users'} on day one. Revenue starts flowing at month-end.`;
        updateStage(s, null);
        break;
      }
    }
    SG.log(s, `${a.icon} ${a.name}: ${msg}`, 'action');
    return { ok: true, msg };
  };

  // ------------------------------------------------------------------ Settings
  SG.setPrice = function (s, price) {
    const A = SG.arch(s);
    const p = clamp(Math.round(Number(price) * 100) / 100, A.price * 0.3, A.price * 4);
    const old = s.settings.price; s.settings.price = p;
    if (p > old * 1.15) SG.learn(s, 'pricing');
    return p;
  };
  SG.AD_BUDGETS = [0, 500, 1000, 2500, 5000, 10000, 25000, 50000];
  SG.SALARIES = [0, 2000, 3000, 4500, 6000, 8000];

  // ------------------------------------------------------------------ Team
  SG.hireAgent = function (s, id) {
    if (s.agents.includes(id)) return { ok: false, msg: 'Already on your team.' };
    s.agents.push(id);
    SG.log(s, `🤖 Subscribed to ${SG.AGENTS[id].name} (${SG.AGENTS[id].role}) for ${SG.fmtMoney(SG.AGENTS[id].cost)}/mo.`, 'team');
    if (!SG.Bank.isOpen(s, 'operating')) SG.learn(s, 'separate_finances');
    if (s.agents.length >= 4 && s.agents.length <= SG.oversightCapacity(s)) SG.achieve(s, 'orchestrator');
    if (s.agents.length > SG.oversightCapacity(s)) SG.learn(s, 'agent_oversight');
    if (id === 'legal') { /* legal agent makes paperwork free going forward */ }
    return { ok: true, msg: `${SG.AGENTS[id].name} is online. Billed monthly to ${SG.Bank.isOpen(s, 'operating') ? 'your company card' : 'your personal card (no business account yet!)'}.` };
  };
  SG.removeAgent = function (s, id) {
    s.agents = s.agents.filter((x) => x !== id);
    if (id === 'cfo') s.settings.autopay = false;
    return { ok: true, msg: `${SG.AGENTS[id].name} unsubscribed.` };
  };
  SG.hireHuman = function (s, role) {
    const H = SG.HIRES[role];
    if (!SG.Bank.isOpen(s, 'operating')) return { ok: false, msg: 'You need a business bank account to run payroll.' };
    if (s.bank.accounts.operating.balance < H.salary * 2) return { ok: false, msg: `Keep at least 2 months of salary (${SG.fmtMoney(H.salary * 2)}) in the bank before hiring.` };
    const name = pickName(s);
    s.hires.push({ id: 'H' + s.bank.seq++, role, name, salary: H.salary, start: s.month + 1 });
    SG.Bank.cardCharge(s, 600, 'Job posting & recruiting tools', 'Stacksmith Tools', 'Recruiting');
    SG.achieve(s, 'team_player');
    SG.log(s, `🫂 ${name} accepted your offer as ${H.name}. They start next month.`, 'team');
    return { ok: true, msg: `${name} accepted! They start next month at ${SG.fmtMoney(H.salary)}/mo.` };
  };
  SG.fireHuman = function (s, hireId, severance) {
    const h = s.hires.find((x) => x.id === hireId);
    if (!h) return { ok: false, msg: 'Not found.' };
    s.hires = s.hires.filter((x) => x.id !== hireId);
    if (severance && SG.Bank.isOpen(s, 'operating')) SG.Bank.post(s, 'operating', -h.salary, `Severance: ${h.name}`, 'Brightline Payroll', 'Payroll');
    SG.log(s, `👋 ${h.name} left the team.`, 'team');
    return { ok: true, msg: `${h.name} has left${severance ? ' with one month of severance' : ''}.` };
  };

  // ------------------------------------------------------------------ Fundraising
  SG.tierEligible = function (s, tierId) {
    const m = s.metrics, A = SG.arch(s);
    const raised = (t) => s.rounds.some((r) => r.tier === t);
    switch (tierId) {
      case 'ff': return !raised('ff') ? { ok: true } : { ok: false, why: 'Already raised from friends & family' };
      case 'angel': return raised('angel') ? { ok: false, why: 'Angel round done' } : (m.pmf >= 30 || s.company.launched) ? { ok: true } : { ok: false, why: 'Needs 30 product-market fit or a launched product' };
      case 'seed': {
        if (raised('seed')) return { ok: false, why: 'Seed round done' };
        if (!s.company.launched) return { ok: false, why: 'Needs a launched product' };
        const okT = m.mrr >= 4000 || (A.tractionUsers && m.users >= A.tractionUsers * 0.06) || m.pmf >= 65;
        return okT ? { ok: true } : { ok: false, why: 'Needs ~$4k MRR, strong user growth, or 65+ product-market fit' };
      }
      case 'seriesA': {
        if (raised('seriesA')) return { ok: false, why: 'Done' };
        const g = growthRate(s);
        const okT = (m.mrr >= 50000 || (A.tractionUsers && m.users >= A.tractionUsers)) && g >= 0.05;
        return okT ? { ok: true } : { ok: false, why: `Needs ~$50k MRR${A.tractionUsers ? ` (or ${A.tractionUsers.toLocaleString()} users)` : ''} and 5%+ monthly growth (now ${(g * 100).toFixed(1)}%)` };
      }
    }
    return { ok: false, why: '?' };
  };
  function growthRate(s) {
    const h = s.history.filter((x) => x.mrr > 0).slice(-4);
    if (h.length < 2) return 0;
    const a = h[0].mrr, b = h[h.length - 1].mrr;
    return Math.pow(b / Math.max(1, a), 1 / (h.length - 1)) - 1;
  }
  SG.growthRate = growthRate;

  function pitch(s) {
    const order = ['seriesA', 'seed', 'angel', 'ff'];
    const tierId = order.find((t) => SG.tierEligible(s, t).ok);
    if (!tierId) return 'No investor tier fits your stage right now. Build traction first.';
    if (s.offers.some((o) => o.tier === tierId)) return 'You already have an open offer at this stage. Decide on it in the Fundraise tab.';
    const T = SG.INVESTOR_TIERS[tierId], m = s.metrics;
    let p = T.baseChance * (0.6 + m.pmf / 100) * (1 + (m.reputation - 30) / 120) * SG.mult(s, 'pitch');
    if (s.agents.includes('investor')) p *= 1.3;
    if (s.flags.warmIntro) { p *= 1.5; s.flags.warmIntro = false; }
    if (s.flags.winter && s.flags.winter >= s.month && tierId !== 'ff') p *= 0.55;
    p += s.momentum;
    p = clamp(p, 0.03, 0.9);
    const investor = pick(s, T.investors);
    if (SG.rand(s) < p) {
      s.momentum = 0;
      const traction = clamp(0.5 + m.pmf / 200 + (m.mrr / 50000) * 0.3, 0.5, 1.2);
      let amount = roundTo(randRange(s, T.amount[0], T.amount[1]) * traction, tierId === 'ff' ? 1000 : 5000);
      let val = roundTo(randRange(s, T.valuation[0], T.valuation[1]) * traction, 100000);
      if (tierId === 'seriesA' || tierId === 'seed') val = Math.max(val, roundTo(m.mrr * 12 * SG.arch(s).multiple * (tierId === 'seed' ? 0.8 : 1), 100000));
      const offer = { id: 'OF' + s.bank.seq++, tier: tierId, investor, amount, valuation: val, instrument: T.instrument, pool: T.pool || 0, boardSeat: !!T.boardSeat, month: s.month, expires: s.month + 2, negotiated: false };
      s.offers.push(offer);
      SG.log(s, `✍️ ${investor} offered ${SG.fmtMoney(amount)} at a ${SG.fmtMoney(val)} ${T.instrument === 'SAFE' ? 'valuation cap' : 'pre-money valuation'}.`, 'fundraise');
      return `🎉 ${investor} wants in: ${SG.fmtMoney(amount)} at a ${SG.fmtMoney(val)} ${T.instrument === 'SAFE' ? 'cap (SAFE)' : 'pre-money valuation'}. Review it in the Fundraise tab.`;
    }
    s.momentum = Math.min(0.25, s.momentum + 0.05);
    return `${investor} passed: “${pick(s, SG.PASS_REASONS)}” (Each pitch builds your pipeline and momentum.)`;
  }

  SG.offerTerms = function (s, o) {
    const post = o.instrument === 'SAFE' ? o.valuation : o.valuation + o.amount;
    const dil = o.amount / post;
    return { postMoney: post, dilution: dil, poolTopUp: Math.max(0, (o.pool || 0) * 100 - s.capTable.pool * (1 - dil)) };
  };

  SG.acceptOffer = function (s, offerId) {
    const o = s.offers.find((x) => x.id === offerId);
    if (!o) return { ok: false, msg: 'Offer not found.' };
    if (!SG.Bank.isOpen(s, 'operating')) return { ok: false, msg: 'Investors wire to a business account. Open one first.' };
    o.accepted = true;
    const pullChance = (o.tier === 'seed' || o.tier === 'seriesA') ? (s.flags.winter >= s.month ? 0.22 : 0.1) : 0.03;
    if (SG.rand(s) < pullChance) {
      s.offers = s.offers.filter((x) => x.id !== o.id);
      queueEvent(s, 'offer_pulled', { investor: o.investor, amount: o.amount });
      return { ok: true, msg: 'Lawyers are drafting documents...' };
    }
    const issues = [];
    if (o.tier !== 'ff') {
      if (!s.company.ipAssigned) issues.push('no IP assignment agreements');
      if (!s.company.vesting && (o.tier === 'seed' || o.tier === 'seriesA' || s.company.cofounder)) issues.push('no founder vesting');
      if ((o.tier === 'seed' || o.tier === 'seriesA') && !(s.flags.bookkeeping || s.agents.includes('cfo'))) issues.push('unreconciled books');
      if ((o.tier === 'seed' || o.tier === 'seriesA') && s.metrics.compliance < 35) issues.push('weak compliance records');
      if (s.flags.deadEquity) issues.push('a departed co-founder holding unvested equity');
    }
    if (issues.length && !(o.tier === 'angel' && SG.rand(s) < 0.5)) {
      queueEvent(s, 'dd_findings', { offerId: o.id, issues, investor: o.investor });
      return { ok: true, msg: 'Due diligence has started...' };
    }
    closeRound(s, o.id, 1);
    return { ok: true, msg: `Signed! ${SG.fmtMoney(o.amount)} from ${o.investor} will be wired to your business account by month-end.` };
  };

  SG.negotiateOffer = function (s, offerId) {
    const o = s.offers.find((x) => x.id === offerId);
    if (!o || o.negotiated) return { ok: false, msg: 'You already negotiated this one.' };
    o.negotiated = true;
    const r = SG.rand(s);
    if (r < 0.5) { o.valuation = roundTo(o.valuation * 1.2, 100000); return { ok: true, msg: `${o.investor} agrees to a ${SG.fmtMoney(o.valuation)} valuation. Nice negotiating.` }; }
    if (r < 0.8) return { ok: true, msg: `${o.investor} holds firm: “This is our best offer.”` };
    s.offers = s.offers.filter((x) => x.id !== o.id); SG.learn(s, 'term_sheets');
    return { ok: true, msg: `${o.investor} withdrew the offer. They felt you were overplaying your hand.` };
  };
  SG.declineOffer = function (s, offerId) {
    const o = s.offers.find((x) => x.id === offerId);
    s.offers = s.offers.filter((x) => x.id !== offerId);
    return { ok: true, msg: o ? `You passed on ${o.investor}'s offer.` : 'Declined.' };
  };

  function applyDilution(s, investorName, pct, poolTarget) {
    const c = s.capTable, k = 1 - pct;
    c.founder *= k; c.cofounder *= k; c.pool *= k;
    c.investors.forEach((i) => { i.pct *= k; });
    if (poolTarget && c.pool < poolTarget * 100) {
      const need = poolTarget * 100 - c.pool;
      const others = c.founder + c.cofounder + c.investors.reduce((t, i) => t + i.pct, 0);
      const f = need / others;
      c.founder -= c.founder * f; c.cofounder -= c.cofounder * f;
      c.investors.forEach((i) => { i.pct -= i.pct * f; });
      c.pool += need;
    }
    c.investors.push({ name: investorName, pct: pct * 100 });
  }

  SG.tierName = (t) => (SG.INVESTOR_TIERS[t] ? SG.INVESTOR_TIERS[t].name : t === 'bridge' ? 'Bridge note' : t === 'accelerator' ? 'Accelerator' : t);
  function closeRound(s, offerId, settleIn) {
    const o = s.offers.find((x) => x.id === offerId);
    if (!o) return;
    const t = SG.offerTerms(s, o);
    applyDilution(s, o.investor, t.dilution, o.pool);
    s.rounds.push({ tier: o.tier, investor: o.investor, amount: o.amount, valuation: o.valuation, postMoney: t.postMoney, instrument: o.instrument, month: s.month, dilution: t.dilution });
    s.offers = s.offers.filter((x) => x.id !== offerId);
    SG.Bank.receive(s, 'operating', o.amount, `${o.instrument} investment: ${o.investor}`, o.investor, 'Investment', settleIn == null ? 1 : settleIn, { wire: true });
    SG.metric(s, 'reputation', 5);
    SG.achieve(s, 'term_sheet'); SG.learn(s, 'dilution'); SG.xp(s, 80);
    SG.log(s, `🤝 Closed ${SG.tierName(o.tier)}: ${SG.fmtMoney(o.amount)} from ${o.investor} (${(t.dilution * 100).toFixed(1)}% dilution).`, 'fundraise');
    if (o.tier === 'seriesA') s.flags.seriesAClosed = s.month;
  }
  SG.closeRound = closeRound;

  // ------------------------------------------------------------------ Event system
  function queueEvent(s, id, ctx) { s.eventQueue.push({ id, ctx: ctx || {} }); }
  SG.queueEvent = queueEvent;
  SG.eventDef = (id) => SG.EVENTS.find((e) => e.id === id);

  SG.currentEvent = function (s) {
    const q = s.eventQueue[0];
    if (!q) return null;
    const def = SG.eventDef(q.id);
    return {
      id: q.id, icon: def.icon, title: def.title, text: def.text(s, q.ctx), advice: def.advice, lesson: def.lesson,
      choices: def.choices.map((c, i) => ({ i, label: typeof c.label === 'function' ? c.label(s, q.ctx) : c.label })),
      ctx: q.ctx,
    };
  };

  SG.resolveEvent = function (s, choiceIdx) {
    const q = s.eventQueue[0];
    if (!q) return null;
    const def = SG.eventDef(q.id);
    const choice = def.choices[choiceIdx];
    if (!choice) return null;
    s.eventQueue.shift();
    const g = makeG(s);
    const result = choice.run(g, q.ctx) || '';
    const newLesson = def.lesson ? SG.learn(s, def.lesson) : false;
    if (!['cofounder_candidate', 'accelerator', 'acquisition_offer', 'grant', 'press'].includes(def.id)) {
      s.stats.hurdles++; SG.xp(s, 25);
      if (s.stats.hurdles >= 10) SG.achieve(s, 'hurdler');
    }
    s.cooldowns[def.id] = s.month;
    SG.log(s, `${def.icon} ${def.title}: ${result}`, 'event');
    updateStage(s, null);
    checkEndings(s);
    return { title: def.title, icon: def.icon, result, lesson: newLesson ? SG.LESSONS[def.lesson] : null };
  };

  function drawRandomEvent(s) {
    const eligible = SG.EVENTS.filter((e) => !e.triggered && e.when && (() => { try { return e.when(s); } catch (err) { return false; } })() &&
      (s.cooldowns[e.id] == null || s.month - s.cooldowns[e.id] >= (e.cooldown || 6)));
    if (!eligible.length) return null;
    const weights = eligible.map((e) => Math.max(0, e.weight ? e.weight(s) : 1));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) return null;
    let r = SG.rand(s) * total;
    for (let i = 0; i < eligible.length; i++) { r -= weights[i]; if (r <= 0) return eligible[i]; }
    return eligible[eligible.length - 1];
  }

  /** The helper API exposed to event choices in data.js. */
  function makeG(s) {
    const B = SG.Bank;
    const g = {
      s,
      rand: () => SG.rand(s), chance: (p) => SG.rand(s) < p, randInt: (a, b) => randInt(s, a, b), pick: (arr) => pick(s, arr), round: roundTo,
      metric: (k, d) => SG.metric(s, k, d), energy: (d) => SG.energy(s, d), xp: (n) => SG.xp(s, n),
      flag: (k, v) => { s.flags[k] = v; }, lesson: (id) => SG.learn(s, id), achieve: (id) => SG.achieve(s, id), log: (t) => SG.log(s, t),
      payCompany: (amount, desc, cp, cat) => {
        if (B.isOpen(s, 'operating')) B.post(s, 'operating', -amount, desc, cp, cat); else B.post(s, 'personal', -amount, desc + ' (paid personally)', cp, cat);
      },
      payPersonal: (amount, desc, cat) => B.post(s, 'personal', -amount, desc, 'Various', cat || 'Personal'),
      receive: (acct, amount, desc, cp, cat, settleIn) => B.receive(s, acct, amount, desc, cp, cat, settleIn),
      bill: (payee, amount, desc, dueIn) => B.addBill(s, payee, amount, desc, dueIn),
      internalTransfer: (from, to, amt, desc) => {
        if (!B.isOpen(s, to) || !B.isOpen(s, from)) return;
        B.post(s, from, -amt, desc, 'Internal', to === 'operating' ? 'Founder loan' : 'Transfer');
        B.post(s, to, amt, desc, 'Internal', to === 'operating' ? 'Founder loan' : 'Transfer');
      },
      addCofounder: (c, pct, vest) => {
        s.company.cofounder = { name: c.name, bg: c.bg, joined: s.month, vesting: vest || s.company.vesting, active: true, pct };
        if (vest) s.company.vesting = true;
        s.capTable.founder -= pct; s.capTable.cofounder += pct;
        SG.log(s, `🤝 ${c.name} joined as co-founder (${pct}%).`, 'team');
      },
      cofounderLeaves: (why) => {
        const cf = s.company.cofounder; if (!cf) return why;
        const months = s.month - cf.joined;
        const vestedFrac = cf.vesting ? (months < 12 ? 0 : Math.min(1, months / 48)) : 1;
        const keep = s.capTable.cofounder * vestedFrac;
        const back = s.capTable.cofounder - keep;
        s.capTable.cofounder = 0; s.capTable.pool += back;
        if (keep > 0) s.capTable.investors.push({ name: `${cf.name} (former co-founder)`, pct: keep });
        cf.active = false; s.company.cofounder = null;
        if (!cf.vesting) { s.flags.deadEquity = true; SG.metric(s, 'reputation', -10); }
        return `${why} ${cf.name} leaves with ${keep.toFixed(1)}% of the company.` + (cf.vesting ? ` Thanks to vesting, ${back.toFixed(1)}% returns to the company.` : ' With no vesting, all of their equity is now dead weight on your cap table, and investors will notice.');
      },
      lostUsers: (frac) => { s.metrics.users = Math.round(s.metrics.users * (1 - frac)); s.metrics.paying = Math.round(s.metrics.paying * (1 - frac)); recalcMrr(s); },
      growUsers: (frac) => { s.metrics.users = Math.round(s.metrics.users * (1 + frac) + 10); s.metrics.paying = Math.round(s.metrics.users * SG.arch(s).conv); recalcMrr(s); },
      discountMonths: (frac, months) => { s.mods.discounts.push({ frac, until: s.month + months }); recalcMrr(s); },
      changePrice: (mult) => SG.setPrice(s, s.settings.price * mult),
      cogsShock: (mult) => { s.mods.cogsMult = Math.min(3, s.mods.cogsMult * mult); },
      holdPayouts: (months, reason) => {
        s.flags.payoutHoldUntil = s.month + months - 1;
        for (const p of s.bank.pending) if (p.kind === 'payout' && p.status === 'pending') { p.status = 'held'; p.holdReason = reason; p.releaseMonth = s.month + months; }
      },
      loseFocusNextMonth: (n) => { s.focus.penalty = (s.focus.penalty || 0) + n; },
      fireHire: (id, sev) => SG.fireHuman(s, id, sev),
      raiseHire: (id, mult) => { const h = s.hires.find((x) => x.id === id); if (h) h.salary = Math.round(h.salary * mult); },
      removeAgent: (id) => SG.removeAgent(s, id),
      agentIncidentDamage: (agent, sev) => {
        switch (agent) {
          case 'dev': SG.metric(s, 'quality', -12 * sev); g.lostUsers(0.06 * sev); SG.metric(s, 'techDebt', 6 * sev); break;
          case 'growth': SG.metric(s, 'reputation', -10 * sev); break;
          case 'support': g.payCompany(Math.round(s.metrics.mrr * 0.08 * sev + 300 * sev), 'Refunds promised by support agent', 'Customers', 'Refunds'); break;
          case 'sdr': SG.metric(s, 'pmf', -4 * sev); SG.metric(s, 'techDebt', 8 * sev); break;
          case 'cfo': SG.metric(s, 'compliance', -6 * sev); break;
          case 'legal': B.addBill(s, 'Hartwell & Ng Legal', Math.round(1500 * sev), 'Contract review & fix', 1); break;
          case 'research': SG.metric(s, 'pmf', -4 * sev); break;
          case 'investor': SG.metric(s, 'reputation', -6 * sev); break;
        }
      },
      addSubscription: (name, cost) => { s.subs.push({ id: 'sub' + s.bank.seq++, name, vendor: 'Stacksmith Tools', cost }); },
      addPersonalDebt: (amt) => { s.personalDebt += amt; B.post(s, 'personal', amt, 'Credit card advance', 'Credit card', 'Personal loan'); },
      collectInvoice: (id, frac) => B.collectInvoice(s, id, frac),
      writeOffInvoice: (id) => { const i = s.bank.invoices.find((x) => x.id === id); if (i) i.status = 'written_off'; },
      endGame: (type, data) => endGame(s, type, data),
      austerity: () => {
        for (const h of [...s.hires]) SG.fireHuman(s, h.id, false);
        s.agents = []; s.settings.adBudget = 0; s.settings.founderSalary = 0; s.subs = s.subs.filter((x) => x.id === 'books');
      },
      bridgeNote: (amt) => {
        const last = s.rounds[s.rounds.length - 1];
        const val = last ? last.postMoney : 3000000;
        s.offers.push({ id: 'OF' + s.bank.seq++, tier: 'bridge', investor: (last && last.investor) || 'Existing investors', amount: amt, valuation: val, instrument: 'SAFE', pool: 0, month: s.month, expires: s.month + 1 });
        closeRound(s, s.offers[s.offers.length - 1].id, 1);
      },
      fixDiligence: () => {
        s.company.ipAssigned = true; s.company.vesting = true; s.flags.bookkeeping = true; s.flags.deadEquity = false;
        if (!s.subs.some((x) => x.id === 'books')) s.subs.push({ id: 'books', name: 'Bookkeeping (Abacus & Pine)', vendor: 'Abacus & Pine Accountants', cost: 100 });
        SG.metric(s, 'compliance', Math.max(0, 40 - s.metrics.compliance));
      },
      closeRound: (offerId, settleIn) => closeRound(s, offerId, settleIn),
      dropOffer: (offerId) => { s.offers = s.offers.filter((x) => x.id !== offerId); },
      joinAccelerator: () => {
        s.flags.accelerator = s.month;
        s.offers.push({ id: 'OF' + s.bank.seq++, tier: 'accelerator', investor: 'LaunchPad Accelerator', amount: 125000, valuation: Math.round(125000 / 0.07), instrument: 'SAFE', pool: 0, month: s.month, expires: s.month + 1 });
        closeRound(s, s.offers[s.offers.length - 1].id, 1);
        SG.metric(s, 'awareness', 10); SG.metric(s, 'reputation', 10); SG.metric(s, 'pmf', 5);
      },
    };
    return g;
  }
  SG._makeG = makeG;

  function recalcMrr(s) {
    const disc = s.mods.discounts.filter((d) => d.until >= s.month).reduce((t, d) => t + d.frac, 0);
    s.metrics.mrr = Math.round(s.metrics.paying * s.settings.price * Math.max(0.3, 1 - disc));
  }
  SG.recalcMrr = recalcMrr;

  // ------------------------------------------------------------------ Month simulation
  SG.endMonth = function (s) {
    if (s.gameOver) return { ok: false, msg: 'Game over.' };
    if (s.eventQueue.length) return { ok: false, msg: 'Resolve the pending event first.' };
    const A = SG.arch(s), m = s.metrics, B = SG.Bank;
    const month = s.month;
    const report = { month, highlights: [], warnings: [], newUsers: 0, churned: 0, revenue: 0 };
    const usersBefore = m.users, mrrBefore = m.mrr;

    // 1. Money that was in flight lands (or gets held)
    B.settle(s, report);
    B.processKyc(s, report);

    // 2. New hires start
    for (const h of s.hires) if (h.start === month) report.highlights.push(`👋 ${h.name} started as ${SG.HIRES[h.role].name}.`);
    const active = s.hires.filter((h) => h.start <= month);
    const has = (role) => active.filter((h) => h.role === role).length;
    const cardOk = !s.bank.card.frozen || !B.isOpen(s, 'operating');
    const paused = s.flags.pausedAgents || [];
    const agentOn = (id) => s.agents.includes(id) && cardOk && !paused.includes(id);

    // 3. Team & agent effects
    const eng = has('engineer');
    if (agentOn('dev')) {
      if (!s.company.launched) SG.metric(s, 'product', 9 / A.effort); else SG.metric(s, 'quality', 4);
      SG.metric(s, 'techDebt', eng ? 2.5 : 5);
    }
    if (eng) { if (!s.company.launched) SG.metric(s, 'product', 10 * eng / A.effort); else SG.metric(s, 'quality', 5 * eng); SG.metric(s, 'techDebt', -3 * eng); }
    if (has('designer')) { SG.metric(s, 'quality', 4 * has('designer')); SG.metric(s, 'pmf', 2 * has('designer')); }
    if (has('marketer')) SG.metric(s, 'awareness', 6 * has('marketer'));
    if (has('ops')) SG.metric(s, 'compliance', 8 * has('ops'));
    if (agentOn('growth')) SG.metric(s, 'awareness', 5);
    if (agentOn('legal')) SG.metric(s, 'compliance', 5);
    if (agentOn('cfo')) SG.metric(s, 'compliance', 2);
    if (agentOn('research')) SG.metric(s, 'pmf', 3 * (1 - m.pmf / 100));
    if (agentOn('investor')) SG.metric(s, 'reputation', 2);
    if (!s.company.launched && (agentOn('growth') || has('marketer'))) s.company.waitlist += Math.round(A.brandUsers * 10 * ((agentOn('growth') ? 1 : 0) + has('marketer')));
    if (A.prototypeCost && m.product >= 50 && !s.flags.prototypeBilled) {
      s.flags.prototypeBilled = true;
      B.addBill(s, 'Harbor Supply Co.', A.prototypeCost, 'Prototype tooling & first production run', 1, 'Inventory');
      report.warnings.push(`Hardware is hard: a ${SG.fmtMoney(A.prototypeCost)} prototype tooling bill arrived.`);
    }
    m.quality = clamp(m.quality - m.techDebt / 45, 0, 100);
    if (m.product >= 100 && !s.company.launched && !s.flags.mvpDone) { s.flags.mvpDone = true; report.highlights.push('✅ MVP is complete. You can launch!'); }

    // 4. Growth & revenue
    if (s.company.launched) {
      const appeal = SG.appeal(s), pf = SG.priceFactor(s);
      const viral = A.viral * (agentOn('growth') ? 1.3 : 1);
      let organic = m.users * viral * appeal * (0.5 + m.awareness / 100);
      let brand = m.awareness * A.brandUsers * appeal;
      let paid = (s.settings.adBudget / A.cac) * appeal * (has('marketer') ? 1.25 : 1);
      let sales = s.monthState.salesDeals;
      const [lo, hi] = A.salesDeal;
      sales += has('sales') * randRange(s, lo, hi + 0.99) * 1.2 * appeal;
      if (agentOn('sdr')) sales += randRange(s, lo, hi + 0.99) * 0.7 * appeal;
      const saturation = 1 / (1 + m.users / (A.market * 0.1)); // harder to grow as you capture the market
      report.saturation = saturation;
      let fresh = (organic + brand + paid) * pf * saturation;
      if (A.coldStart && m.users < A.coldStart) fresh *= 0.5;
      const noise = randRange(s, 0.85, 1.15);
      const newUsers = Math.max(0, Math.round((fresh + sales) * noise));
      const k = pf * saturation * noise * (A.coldStart && m.users < A.coldStart ? 0.5 : 1);
      report.sources = { organic: Math.round(organic * k), brand: Math.round(brand * k), paid: Math.round(paid * k), sales: Math.round(sales * noise) };
      let churn = A.churn * (1.5 - (m.pmf / 100) * 0.5 - (m.quality / 100) * 0.4) + m.techDebt / 800;
      if (agentOn('support')) churn *= 0.75;
      if (has('support')) churn *= Math.pow(0.8, has('support'));
      if (s.settings.price > A.price * 1.5) churn *= 1 + (s.settings.price / A.price - 1.5) * 0.15;
      churn = clamp(churn, 0.005, 0.45);
      const churned = Math.round(m.users * churn);
      m.users = Math.max(0, m.users + newUsers - churned);
      const conv = clamp(A.conv * (0.85 + m.quality / 400 + m.pmf / 400) * Math.min(1.2, pf), 0, 1);
      m.paying = Math.round(m.users * conv);
      recalcMrr(s);
      report.newUsers = newUsers; report.churned = churned; report.churnRate = churn;
      const revenue = m.mrr;
      report.revenue = revenue;
      if (revenue > 0) {
        SG.achieve(s, 'first_dollar');
        if (A.billing === 'processor') {
          const fees = Math.round(revenue * 0.029 + m.paying * 0.3 * Math.min(1, 10 / A.price));
          const net = revenue - fees;
          report.fees = fees;
          const onHold = s.flags.payoutHoldUntil && s.flags.payoutHoldUntil >= month;
          // ~75% of the month's payouts land before month-end; the last week is still in transit.
          B.receive(s, 'operating', Math.round(net * 0.75), `PayFlow payouts (${SG.monthLabel(month)})`, 'PayFlow', 'Revenue', onHold ? 1 : 0, { kind: 'payout' });
          B.receive(s, 'operating', Math.round(net * 0.25), `PayFlow payout in transit (${SG.monthLabel(month)})`, 'PayFlow', 'Revenue', 2, { kind: 'payout' });
          if (onHold) report.warnings.push('PayFlow is holding your payouts during its risk review.');
          SG.learn(s, 'cash_vs_revenue');
        } else {
          const segments = m.paying >= 30 ? [['Enterprise accounts', 0.45], ['Mid-market accounts', 0.35], ['SMB accounts', 0.2]] : [['Customer accounts', 1]];
          for (const [name, f] of segments) B.issueInvoice(s, `${name} (${m.paying >= 30 ? Math.round(m.paying * f) : m.paying})`, revenue * f);
        }
      }
    }
    B.processInvoices(s, report);

    // 5. Expenses
    const costs = SG.monthlyCosts(s);
    const op = B.isOpen(s, 'operating');
    if (op) {
      const payroll = active.reduce((t, h) => t + h.salary, 0) * 1.1;
      if (payroll > 0) B.post(s, 'operating', -Math.round(payroll), `Payroll: ${active.length} employee${active.length > 1 ? 's' : ''} (incl. employer taxes)`, 'Brightline Payroll', 'Payroll');
      if (s.settings.founderSalary > 0) {
        B.post(s, 'operating', -s.settings.founderSalary, 'Founder salary (net of payroll)', 'Brightline Payroll', 'Payroll');
        B.post(s, 'personal', s.settings.founderSalary, `Salary from ${s.company.name}`, s.company.name, 'Income');
        if (s.company.cofounder && s.company.cofounder.active) B.post(s, 'operating', -s.settings.founderSalary, `Co-founder salary: ${s.company.cofounder.name}`, 'Brightline Payroll', 'Payroll');
      }
    }
    let declined = 0;
    const charge = (amt, desc, cp, cat) => { const ok = B.cardCharge(s, amt, desc, cp, cat); if (!ok) declined++; return ok; };
    s.flags.pausedAgents = [];
    for (const id of s.agents) if (!charge(SG.AGENTS[id].cost, `AgentWorks: ${SG.AGENTS[id].name} (${SG.AGENTS[id].role})`, 'AgentWorks', 'AI agents')) s.flags.pausedAgents.push(id);
    if (s.company.incorporated) charge(120, 'Software stack (email, docs, hosting basics)', 'Stacksmith Tools', 'Software');
    for (const x of s.subs) charge(x.cost, x.name, x.vendor, x.id === 'books' ? 'Accounting' : 'Software');
    if (s.company.launched && costs.infra > 0 && !charge(costs.infra, A.inventory || A.prototypeCost ? 'Inventory, fulfilment & hosting' : 'Hosting & infrastructure (usage)', A.cogsVendor, 'Infrastructure')) {
      // the infrastructure provider will not be ignored: it becomes a bill
      B.addBill(s, A.cogsVendor, costs.infra, 'Failed card payment: infrastructure', 0, 'Infrastructure');
    }
    if (s.settings.adBudget > 0) {
      const charged = charge(s.settings.adBudget, s.company.launched ? 'Ad campaigns' : 'Pre-launch waitlist ads', 'Adwave Media', 'Marketing');
      if (charged && !s.company.launched) s.company.waitlist += Math.round(s.settings.adBudget / A.cac * 0.3);
    }

    if (declined) report.warnings.push(`${declined} card payment${declined > 1 ? 's were' : ' was'} declined (${s.bank.card.frozen ? 'card frozen' : 'insufficient funds'}).${s.flags.pausedAgents.length ? ' Paused agents next month: ' + s.flags.pausedAgents.map((x) => SG.AGENTS[x].name).join(', ') + '.' : ''} Fund your business account.`);

    // 6. Bills, personal life, debt
    B.processBills(s, report);
    B.post(s, 'personal', -SG.bg(s).living, 'Rent & living costs', 'Maple Court Apartments', 'Living');
    if (s.personalDebt > 0) {
      const interest = Math.round(s.personalDebt * 0.015);
      s.personalDebt += interest;
      report.warnings.push(`Credit card balance ${SG.fmtMoney(s.personalDebt)} (+${SG.fmtMoney(interest)} interest).`);
    }

    // 7. Natural drift
    m.awareness = Math.max(0, m.awareness * 0.93);
    if (s.company.incorporated) SG.metric(s, 'compliance', -1);
    m.reputation += (30 - m.reputation) * 0.03;
    const recover = 14 + (s.company.cofounder && s.company.cofounder.active ? 4 : 0) - (active.length > 3 ? 3 : 0) - (s.focus.used >= SG.focusMax(s) ? 2 : 0);
    SG.energy(s, recover);

    // 8. Books for the month
    const flows = B.monthFlows(s, month, 'operating');
    const burn = Math.round(flows.opsOut - flows.opsIn);
    const snap = snapshot(s); snap.burn = burn;
    s.history.push(snap);
    report.flows = flows; report.burn = burn; report.costs = costs;
    report.cash = s.bank.accounts.operating.balance; report.personal = s.bank.accounts.personal.balance;
    report.mrr = m.mrr; report.users = m.users; report.mrrDelta = m.mrr - mrrBefore; report.usersDelta = m.users - usersBefore;
    s.stats.peakMrr = Math.max(s.stats.peakMrr, m.mrr);

    // 9. Milestones
    if (m.mrr > 0 && m.mrr * 0.95 >= costs.total && s.company.launched) { if (SG.achieve(s, 'ramen')) report.highlights.push('🍜 Ramen profitable! Revenue covers costs.'); }
    if (m.mrr >= 10000) SG.achieve(s, 'ten_k');
    if (m.mrr >= 100000) SG.achieve(s, 'hundred_k');
    s.stats.profitStreak = (s.company.launched && burn < 0) ? s.stats.profitStreak + 1 : 0;
    updateStage(s, report);
    const runway = SG.runway(s);
    report.runway = runway === Infinity ? null : runway; // null = no burn (JSON-safe)
    if (op && runway < 1 && s.bank.accounts.operating.balance > 0 && s.company.launched) s.flags.valley = true;
    if (s.flags.valley && runway >= 6) SG.achieve(s, 'valley');
    if (op && runway < 4 && runway !== Infinity) { report.warnings.push(`Runway is ${runway.toFixed(1)} months. Fundraise or cut burn now.`); SG.learn(s, 'runway'); }

    // 10. Advance the clock
    s.month++;
    s.focus.used = 0;
    s.focus.penalty = s.focus.nextPenalty || 0; s.focus.nextPenalty = 0;
    s.monthState = { salesDeals: 0, actions: {} };
    s.offers = s.offers.filter((o) => {
      if (o.expires < s.month) { report.warnings.push(`${o.investor}'s offer expired.`); return false; }
      return true;
    });
    s.mods.discounts = s.mods.discounts.filter((d) => d.until >= s.month);

    // 11. Crises & triggered events (in the new month)
    const opBal = s.bank.accounts.operating.balance;
    if (op && opBal < 0) {
      if (s.flags.crisisSeen) {
        // still overdrawn a full month after the warning: insolvent
        endGame(s, 'bankrupt');
      } else {
        B.post(s, 'operating', -35, 'Overdraft fee', 'PlayBank', 'Bank fees');
        s.flags.crisisMonth = s.month; s.flags.crisisSeen = true;
        queueEvent(s, 'cash_crisis', {});
      }
    } else if (s.flags.crisisSeen && opBal >= 0) {
      s.flags.crisisSeen = false;
    }
    if (s.bank.accounts.personal.balance < 0 && (!s.flags.personalCrisis || s.month - s.flags.personalCrisis >= 2)) { s.flags.personalCrisis = s.month; queueEvent(s, 'personal_crisis', {}); }
    if (s.founder.energy <= 12) {
      s.flags.burnouts = (s.flags.burnouts || 0) + 1; s.flags.burnedOut = true;
      if (s.flags.burnouts >= 3) endGame(s, 'burnout'); else queueEvent(s, 'burnout', {});
    }
    if ((s.month - 1) % 12 === 0 && s.month > 1 && s.company.incorporated) {
      const amount = roundTo(800 + (s.agents.includes('cfo') ? 0 : 1200) + Math.max(0, (s.history.slice(-12).reduce((t, h) => t - h.burn, 0)) * 0.2), 50);
      queueEvent(s, 'tax_season', { amount });
    }
    if (!s.flags.accelInvited && s.company.incorporated && s.month >= 3 && (m.pmf >= 30 || m.product >= 50) && SG.rand(s) < 0.3) { s.flags.accelInvited = true; queueEvent(s, 'accelerator', {}); }
    if (m.mrr >= 30000 && (!s.flags.acqDeclined || s.month - s.flags.acqDeclined >= 10) && SG.rand(s) < 0.06) {
      queueEvent(s, 'acquisition_offer', { price: roundTo(m.mrr * 12 * A.multiple * randRange(s, 0.8, 1.3), 100000) });
    }
    // random hurdle
    if (s.month >= 3 && !s.gameOver && s.eventQueue.length < 2 && SG.rand(s) < 0.7) {
      const def = drawRandomEvent(s);
      if (def) {
        const ctx = def.setup ? def.setup(makeG(s)) : {};
        queueEvent(s, def.id, ctx);
        s.cooldowns[def.id] = s.month;
      }
    }
    checkEndings(s);
    if (!s.gameOver && s.month > SG.MAX_MONTHS) endGame(s, 'timeout');
    s.lastReport = report;
    return { ok: true, report };
  };

  // Note: events are resolved at the start of the new month, so loseFocusNextMonth()
  // (which writes focus.penalty) reduces the month the player is about to play.

  // ------------------------------------------------------------------ Endings
  function checkEndings(s) {
    if (s.gameOver) return;
    if (s.flags.seriesAClosed) endGame(s, 'seriesA');
    else if (s.stats.profitStreak >= 6 && s.metrics.mrr >= 40000) endGame(s, 'profitable');
  }
  SG.checkEndings = checkEndings;

  SG.ENDINGS = {
    seriesA: { win: true, icon: '🦄', title: 'Series A closed!', text: 'You turned an idea into a venture-backed company with real traction. The next chapter (hiring 50 people, building a board, scaling) starts now.' },
    profitable: { win: true, icon: '🌳', title: 'Default alive: profitable and independent', text: 'Six straight months of profit. You own your destiny, and you never have to fundraise again unless you want to.' },
    acquired: { win: true, icon: '🏰', title: 'Acquired!', text: 'You built something valuable enough that a bigger company bought it. Time for a long vacation, or the next startup.' },
    bankrupt: { win: false, icon: '🪦', title: 'Out of money', text: 'The company ran out of cash. Most startups end this way. The lessons you gained are real, and most great founders failed at least once.' },
    burnout: { win: false, icon: '🕯️', title: 'Burned out', text: 'You pushed past your limits one too many times. The company may survive without you, but you need to recover. Next time, pace yourself.' },
    timeout: { win: false, icon: '⏳', title: 'Four years later...', text: 'Four years in, the company is still alive but hasn\'t broken out. Many founders face this "zombie" phase. Do you push on, pivot, or move on?' },
    shutdown: { win: false, icon: '🚪', title: 'You shut it down', text: 'You chose to wind the company down responsibly. Knowing when to stop is a founder skill too.' },
  };

  function endGame(s, type, data) {
    if (s.gameOver) return;
    const E = SG.ENDINGS[type];
    let stakeValue = SG.founderStakeValue(s);
    if (type === 'acquired') stakeValue = Math.round((data.price || 0) * s.capTable.founder / 100);
    if (type === 'bankrupt' || type === 'shutdown') stakeValue = 0;
    const score = Math.round(stakeValue / 1000 + s.lessons.length * 40 + s.achievements.length * 60 + s.stats.hurdles * 15 + s.metrics.mrr / 100 + (E.win ? 1500 : 0));
    s.gameOver = { type, win: E.win, title: E.title, icon: E.icon, text: E.text, month: s.month, stakeValue, score, data: data || {} };
    SG.log(s, `${E.icon} ${E.title}`, 'story');
  }
  SG.endGame = endGame;
})(globalThis.SG = globalThis.SG || {});
