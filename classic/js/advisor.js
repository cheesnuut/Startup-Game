/* Your AI co-founder: a rules engine that reads the game state and gives
 * prioritised, situation-specific advice. It runs entirely in the browser, with no network or key. */
(function (SG) {
  'use strict';
  const A = SG.Advisor = {};
  const $ = (n) => SG.fmtMoney(n);

  // ------------------------------------------------------------------ Tips
  A.tips = function (s) {
    const t = [];
    const add = (level, text, tab) => t.push({ level, text, tab });
    const m = s.metrics, B = SG.Bank, arch = SG.arch(s);
    const op = s.bank.accounts.operating, pers = s.bank.accounts.personal;
    const runway = SG.runway(s);
    if (s.gameOver) return [{ level: 'tip', text: 'Game over. Review your lessons in the Codex and try a new idea!' }];
    if (s.eventQueue.length) add('urgent', 'A decision is waiting. Resolve the event card first.');

    if (op.status === 'open' && op.balance < 0) add('urgent', `Company account is overdrawn (${$(op.balance)}). Move money in, cut costs, or raise a bridge before month-end, or the company becomes insolvent.`, 'bank');
    if (pers.balance < SG.bg(s).living) add('urgent', `You can't cover next month's rent (${$(SG.bg(s).living)}). Take a gig, set a founder salary, or reduce spend.`, 'hq');
    if (op.status === 'open' && runway < 3 && runway !== Infinity) add('urgent', `Runway is ${runway.toFixed(1)} months. Rounds take 3-6 months, so start pitching now and trim burn.`, 'fundraise');
    else if (op.status === 'open' && runway < 6 && runway !== Infinity && s.company.launched) add('warn', `Runway is ${runway.toFixed(1)} months. Good founders fundraise with 6+ months left.`, 'fundraise');

    const overdueBills = B.openBills(s).filter((b) => b.dueMonth <= s.month);
    if (overdueBills.length) add('urgent', `${overdueBills.length} bill${overdueBills.length > 1 ? 's are' : ' is'} due this month (${$(overdueBills.reduce((a, b) => a + b.amount, 0))}). Unpaid bills get late fees, then go to collections.`, 'bank');
    else if (B.openBills(s).length) add('warn', `You have ${B.openBills(s).length} open bill(s). Pay them from the Bank tab before their due date.`, 'bank');
    const held = s.bank.pending.filter((p) => p.status === 'held' && p.requiresDocs);
    if (held.length) add('urgent', `${$(held[0].amount)} is frozen in a compliance review. Click “Provide documents” in the Bank tab.`, 'bank');
    if (op.status === 'info') add('urgent', 'The bank needs more information to open your business account. Provide documents in the Bank tab.', 'bank');
    const overdueInv = s.bank.invoices.filter((i) => i.status === 'overdue');
    if (overdueInv.length) add('warn', `${overdueInv.length} customer invoice(s) overdue. Chase them in the Bank tab; a reminder raises the chance of payment.`, 'bank');
    if (s.offers.length) add('warn', `You have ${s.offers.length} open investor offer(s). They expire, so decide in the Fundraise tab.`, 'fundraise');

    if (s.founder.energy < 30) add('urgent', `Energy is ${Math.round(s.founder.energy)}. Rest this month, because burnout ends games.`, 'hq');
    else if (s.founder.energy < 45) add('warn', 'Energy is getting low. Plan a Rest action soon.', 'hq');

    if (s.agents.length > SG.oversightCapacity(s)) add('warn', `You run ${s.agents.length} agents but can only oversee ${SG.oversightCapacity(s)}. Incidents become much more likely. Hire humans or add approval gates.`, 'team');

    // Stage coaching
    const st = SG.STAGES[s.company.stageIdx].id;
    if (st === 'spark') {
      if (s.flags.buildTrap) add('warn', 'You\'re building before validating. Spend focus on “Talk to customers” until product-market fit reaches 25.', 'hq');
      else add('tip', `Stage 1: talk to customers. Product-market fit is ${Math.round(m.pmf)}/25. Interviews are cheap and they derisk everything after.`, 'hq');
    }
    if (!s.company.incorporated && m.pmf >= 15) add('tip', 'Register the company ($500). You can\'t open a business account, sign contracts, or raise money without it.', 'hq');
    if (s.company.incorporated && op.status === 'none') add('tip', 'Apply for a business bank account in the Bank tab. KYC review takes until month-end.', 'bank');
    if (op.status === 'open' && !s.flags.founderCapital && !s.rounds.length) add('tip', 'Fund the company: transfer founder capital from personal to business. Pay company costs from the company account.', 'bank');
    if (s.company.incorporated && (!s.company.vesting || !s.company.ipAssigned)) add('tip', 'Sign founder vesting and IP assignment now. Investors check both in due diligence.', 'hq');
    if (st === 'build' && !s.company.launched) {
      add('tip', `MVP is ${Math.floor(m.product)}%. Combine “Build product” with a coding agent or an engineer. Build a waitlist with Content & community at the same time.`, 'hq');
      if (arch.requiresLicense && !s.flags.licenseReviewed) add('warn', `${arch.name} is regulated: expect a licence review before launch. Raise compliance with Legal & admin.`, 'hq');
    }
    if (s.company.launched) {
      const costs = SG.monthlyCosts(s);
      if (m.mrr > 0 && s.settings.price <= arch.price && m.pmf > 55) add('tip', `With product-market fit at ${Math.round(m.pmf)}, test a higher price. Most founders undercharge.`, 'hq');
      if (m.techDebt > 45) add('warn', `Tech debt is ${Math.round(m.techDebt)}. It's raising churn and slowing building. Schedule a bug-fix sprint.`, 'hq');
      if (s.lastReport && s.lastReport.churnRate > 0.08) add('warn', `Monthly churn is ${(s.lastReport.churnRate * 100).toFixed(1)}%. Improve quality and product-market fit, or add support (Echo agent / customer success).`, 'team');
      if (s.settings.adBudget > 0 && s.lastReport && s.lastReport.newUsers > 0) {
        const cac = arch.cac / SG.appeal(s);
        const ltv = s.settings.price * arch.conv * (1 - arch.cogs) / Math.max(0.01, s.lastReport.churnRate || arch.churn);
        if (ltv < cac * 1.5) add('warn', `Unit economics look weak: LTV ≈ ${$(ltv)} vs CAC ≈ ${$(cac)} per user. Ads may be burning cash. Improve retention or pricing first.`, 'hq');
      }
      if (m.mrr > costs.total * 0.9 && m.mrr > 0) add('good', 'Revenue covers costs. You\'re default alive! Keep growth efficient.');
      const ser = SG.tierEligible(s, 'seriesA');
      if (s.rounds.some((r) => r.tier === 'seed') && !ser.ok) add('tip', `Series A bar: ${ser.why}.`, 'fundraise');
    }
    if (SG.focusLeft(s) > 0 && !s.eventQueue.length) add('tip', `You still have ${SG.focusLeft(s)} focus this month. Spend it before ending the month.`, 'hq');
    if (!t.length) add('good', 'Things look steady. Keep talking to customers and shipping.');
    const order = { urgent: 0, warn: 1, tip: 2, good: 3 };
    return t.sort((a, b) => order[a.level] - order[b.level]).slice(0, 6);
  };

  // ------------------------------------------------------------------ Offline chat
  const TOPICS = [
    [/runway|burn|cash|money|broke|afford/, (s) => `Company cash is ${$(s.bank.accounts.operating.balance)}, burning about ${$(Math.max(0, SG.burn(s)))}/mo, so runway is ${fmtRunway(SG.runway(s))}. To extend it: cut ad spend and agents with no measurable impact, pause hiring, push revenue (sales outreach, higher price), and fundraise with 6+ months left. Founder loans are a last resort.`],
    [/raise|fundrais|investor|vc|angel|seed|series|pitch|valuation|safe/, (s) => {
      const tiers = ['ff', 'angel', 'seed', 'seriesA'].map((t) => `${SG.INVESTOR_TIERS[t].name}: ${SG.tierEligible(s, t).ok ? '✅ eligible' : '❌ ' + SG.tierEligible(s, t).why}`).join('\n• ');
      return `Where you stand:\n• ${tiers}\n\nTips: register the company and open a business account first, network for warm intros (+50% pitch odds), and fix IP and vesting before diligence. Expect many no's. Each pitch builds momentum.`;
    }],
    [/price|pricing|charge/, (s) => `You charge ${$(s.settings.price)}/mo (typical for ${SG.arch(s).name}: ${$(SG.arch(s).price)}). Higher prices lower conversion and slightly raise churn, but they improve unit economics. If product-market fit is above 50 and churn is healthy, try +20% and watch the next month's report.`],
    [/hire|team|employee|staff|human/, () => 'Hire for the bottleneck. If building is slow, an engineer (who also reviews agent code). If B2B growth is slow, an account executive. Keep 2+ months of salary in the bank before every hire. Humans also add oversight capacity for AI agents.'],
    [/agent|ai|automat/, (s) => `Agents are cheap leverage: ${s.agents.length ? 'you run ' + s.agents.map((a) => SG.AGENTS[a].name).join(', ') : 'you run none yet'}. Oversight capacity is ${SG.oversightCapacity(s)}. Over that, incidents (bad deploys, spam, rogue promises) spike. Good early agents: Forge (coding) before launch, Echo (support) after launch, Ledger (finance) once money is real.`],
    [/pmf|product.market|customer|interview|validat|fit/, (s) => `Product-market fit is ${Math.round(s.metrics.pmf)}/100. Interviews have diminishing returns but never stop mattering. Signals of fit: low churn, organic growth, customers upset if you shut down. Below 40 after launch, watch for pivot signals in what users actually do.`],
    [/launch|mvp|ship|build/, (s) => s.company.launched ? 'You\'ve launched. Now build for retention: quality and tech debt drive churn.' : `MVP is ${Math.floor(s.metrics.product)}%. Launching needs 100% plus a business bank account${SG.arch(s).requiresLicense ? ', plus a licence review and 50 compliance (regulated industry)' : ''}. Build a waitlist first: those people become day-one users.`],
    [/bank|transfer|payee|wire|kyc|otp|bill|invoice|card/, () => 'PlayBank basics: personal and business accounts are separate (move founder capital with an internal transfer). Standard transfers are free and settle at month-end; wires cost $25 and arrive today. Every external payment needs a one-time code. Large wires can trigger a compliance hold, so keep documents ready. Never pay “new bank details” from an email without calling the vendor.'],
    [/legal|vesting|ip|trademark|complian|licen/, () => 'Legal hygiene that pays off: register the company, sign founder vesting (4 years, 1-year cliff), IP assignments for everyone, and keep compliance above about 40. The Clause agent drafts the basics for free, but use a real lawyer for high-stakes matters.'],
    [/market|growth|users|ads|viral|awareness/, (s) => `Awareness is ${Math.round(s.metrics.awareness)} and fades about 7% a month without effort. Organic growth scales with product-market fit and quality; paid growth scales with ad budget ÷ CAC. Fix retention before pouring money into ads, or you're filling a leaky bucket.`],
    [/tired|burn ?out|energy|stress|rest/, (s) => `Energy is ${Math.round(s.founder.energy)}/${s.founder.energyMax}. Under 25 you lose a focus point; three burnouts end the game. Resting is a strategic move, not a weakness.`],
    [/cofounder|co-founder|partner/, () => 'Networking can surface a co-founder. They add +1 focus per month and complementary skills. Always use vesting: if they leave early, unvested equity comes back to the company.'],
  ];
  function fmtRunway(r) { return r === Infinity ? 'infinite (you\'re profitable or have no burn)' : `${r.toFixed(1)} months`; }

  A.reply = function (s, q) {
    const text = String(q || '').toLowerCase();
    for (const [re, fn] of TOPICS) if (re.test(text)) return fn(s);
    const tips = A.tips(s).slice(0, 3).map((t) => '• ' + t.text).join('\n');
    return `Here's what I'd focus on right now:\n${tips}\n\n`;
  };

  A.ideaReview = function (idea, archId) {
    const a = SG.ARCHETYPES[archId];
    const risks = {
      b2b_saas: 'Long sales cycles and buyers who need ROI proof.', consumer_app: 'High churn and expensive attention. You need retention or virality.',
      marketplace: 'The cold-start problem: you need supply and demand at once. Start hyper-local or niche.', ecommerce: 'Thin margins, inventory risk, and rising ad costs.',
      fintech: 'Regulation, licensing, fraud, and trust.', healthtech: 'Privacy rules, long procurement, and clinical validation.',
      hardware: 'Expensive prototypes, manufacturing delays, and returns.', ai_tool: 'Model costs, fast-moving competition, and platform dependency.',
    }[archId];
    return `**Archetype:** ${a.icon} ${a.name}. ${a.blurb}\n\n**Lean canvas (draft)**\n• **Problem:** What painful, frequent problem does “${idea.slice(0, 80)}” solve? Validate it with 10+ interviews.\n• **Customer:** Who feels it most, and who pays?\n• **Revenue:** ~${$(a.price)}/mo per paying ${a.billing === 'invoice' ? 'account (invoiced)' : 'user (card payments)'}.\n• **Channels:** ${a.billing === 'invoice' ? 'Founder-led sales, demos, partnerships' : 'Content, community, referrals, ads'}.\n• **Key risk:** ${risks}\n\n**First 3 moves:** talk to customers → register and open a business account → build an MVP with AI agents.`;
  };

})(globalThis.SG = globalThis.SG || {});
