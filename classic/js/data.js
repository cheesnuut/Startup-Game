/* Founder Mode — static game data.
 * Everything here is plain data or small pure functions so the engine can be
 * tested in Node without a browser. All companies, banks, vendors, and
 * investors are fictional. */
(function (SG) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Founder backgrounds — who you were before you jumped.
  // ---------------------------------------------------------------------------
  SG.BACKGROUNDS = {
    engineer: {
      name: 'Engineer', icon: '🧑‍💻',
      blurb: 'You can ship product yourself. Selling it is the scary part.',
      savings: 30000, living: 2600,
      mult: { build: 1.5, sell: 0.7, market: 0.9, pmf: 1.0, pitch: 0.9, admin: 1.0 },
    },
    seller: {
      name: 'Seller', icon: '🤝',
      blurb: 'You can sell ice to penguins. Building it is someone else\'s job.',
      savings: 25000, living: 2600, reputation: 10,
      mult: { build: 0.6, sell: 1.6, market: 1.3, pmf: 1.1, pitch: 1.3, admin: 0.9 },
    },
    designer: {
      name: 'Product designer', icon: '🎨',
      blurb: 'You obsess over the user. Your products feel great to use.',
      savings: 22000, living: 2400,
      mult: { build: 1.0, sell: 0.9, market: 1.1, pmf: 1.3, pitch: 1.0, admin: 0.9, quality: 1.5 },
    },
    insider: {
      name: 'Industry insider', icon: '🏛️',
      blurb: 'Ten years in the industry. You know the pain and you know the buyers.',
      savings: 45000, living: 3400, reputation: 15,
      mult: { build: 0.8, sell: 1.2, market: 1.0, pmf: 1.6, pitch: 1.2, admin: 1.3 },
    },
    student: {
      name: 'Student / first-timer', icon: '🎒',
      blurb: 'Little money, endless energy, nothing to lose. Hard mode.',
      savings: 7000, living: 1300, energyMax: 120,
      mult: { build: 1.1, sell: 0.9, market: 1.2, pmf: 1.0, pitch: 0.8, admin: 0.8 },
    },
  };

  // ---------------------------------------------------------------------------
  // Business archetypes. Your free-text idea is mapped onto one of these, which
  // sets the economics. Prices are monthly revenue per paying user/account.
  // ---------------------------------------------------------------------------
  SG.ARCHETYPES = {
    b2b_saas: {
      market: 4000,
      name: 'B2B SaaS', icon: '🏢',
      blurb: 'Software that businesses pay for monthly. Slow sales, sticky revenue.',
      price: 250, conv: 1.0, effort: 1.0, viral: 0.02, churn: 0.03, cac: 2500,
      brandUsers: 0.08, salesDeal: [1, 4], billing: 'invoice', cogs: 0.15, infraPerUser: 2,
      reg: 0.2, multiple: 8, cogsVendor: 'NimbusCloud',
      keywords: ['b2b', 'saas', 'business', 'team', 'crm', 'workflow', 'enterprise', 'dashboard', 'analytics', 'hr', 'invoice', 'accounting', 'agency', 'restaurant', 'small business', 'smb', 'compliance', 'sales', 'productivity'],
    },
    consumer_app: {
      market: 1500000,
      name: 'Consumer app', icon: '📱',
      blurb: 'An app for everyday people. Viral upside, brutal churn, tiny prices.',
      price: 8, conv: 0.06, effort: 0.8, viral: 0.12, churn: 0.09, cac: 3,
      brandUsers: 8, salesDeal: [60, 250], billing: 'processor', cogs: 0.2, infraPerUser: 0.03,
      reg: 0.15, multiple: 5, tractionUsers: 120000, cogsVendor: 'NimbusCloud',
      keywords: ['app', 'social', 'dating', 'fitness', 'habit', 'game', 'music', 'photo', 'friends', 'consumer', 'mobile', 'travel', 'food', 'recipe', 'pet', 'meditation', 'journal', 'creator'],
    },
    marketplace: {
      market: 400000,
      name: 'Marketplace', icon: '🛒',
      blurb: 'Connect buyers and sellers, take a cut. Solve chicken-and-egg first.',
      price: 30, conv: 0.25, effort: 1.1, viral: 0.06, churn: 0.07, cac: 30,
      brandUsers: 2, salesDeal: [20, 80], billing: 'processor', cogs: 0.25, infraPerUser: 0.05,
      reg: 0.3, multiple: 6, coldStart: 400, tractionUsers: 60000, cogsVendor: 'NimbusCloud',
      keywords: ['marketplace', 'platform', 'connect', 'freelance', 'rental', 'booking', 'gig', 'tutor', 'sellers', 'buyers', 'uber', 'airbnb', 'hire', 'local', 'services'],
    },
    ecommerce: {
      market: 300000,
      name: 'E-commerce / D2C brand', icon: '📦',
      blurb: 'Physical products sold online. Fast revenue, thin margins, inventory risk.',
      price: 45, conv: 0.35, effort: 0.6, viral: 0.03, churn: 0.10, cac: 25,
      brandUsers: 2.5, salesDeal: [15, 60], billing: 'processor', cogs: 0.55, infraPerUser: 0.02,
      reg: 0.2, multiple: 2.5, tractionUsers: 50000, inventory: true, cogsVendor: 'Harbor Supply Co.',
      keywords: ['shop', 'store', 'brand', 'clothing', 'fashion', 'skincare', 'beauty', 'coffee', 'snack', 'drink', 'shoes', 'subscription box', 'ecommerce', 'e-commerce', 'd2c', 'products', 'sell online'],
    },
    fintech: {
      market: 500000,
      name: 'Fintech', icon: '💳',
      blurb: 'Money products. Huge markets, heavy regulation, trust is everything.',
      price: 15, conv: 0.4, effort: 1.4, viral: 0.05, churn: 0.04, cac: 35,
      brandUsers: 3, salesDeal: [20, 90], billing: 'processor', cogs: 0.3, infraPerUser: 0.08,
      reg: 0.85, multiple: 7, requiresLicense: true, tractionUsers: 50000, cogsVendor: 'NimbusCloud',
      keywords: ['fintech', 'bank', 'payment', 'lending', 'loan', 'credit', 'invest', 'crypto', 'wallet', 'insurance', 'money', 'budget', 'savings', 'remittance', 'trading'],
    },
    healthtech: {
      market: 1500,
      name: 'Healthtech', icon: '🩺',
      blurb: 'Software for clinics and patients. Long sales, strict privacy rules, high value.',
      price: 450, conv: 1.0, effort: 1.3, viral: 0.01, churn: 0.02, cac: 6000,
      brandUsers: 0.05, salesDeal: [1, 2], billing: 'invoice', cogs: 0.2, infraPerUser: 4,
      reg: 0.85, multiple: 8, requiresLicense: true, cogsVendor: 'NimbusCloud',
      keywords: ['health', 'clinic', 'doctor', 'patient', 'medical', 'hospital', 'therapy', 'mental health', 'dental', 'pharmacy', 'care', 'wellness', 'nurse', 'telehealth'],
    },
    hardware: {
      market: 150000,
      name: 'Hardware / IoT', icon: '🔧',
      blurb: 'A physical device plus a subscription. Expensive to build, hard to copy.',
      price: 60, conv: 0.5, effort: 1.6, viral: 0.03, churn: 0.03, cac: 120,
      brandUsers: 1.2, salesDeal: [5, 30], billing: 'processor', cogs: 0.5, infraPerUser: 0.1,
      reg: 0.4, multiple: 4, prototypeCost: 12000, tractionUsers: 25000, cogsVendor: 'Harbor Supply Co.',
      keywords: ['hardware', 'device', 'iot', 'sensor', 'robot', 'drone', 'wearable', 'smart home', 'gadget', 'battery', 'ev', 'solar', 'printer', 'camera'],
    },
    ai_tool: {
      market: 500000,
      name: 'AI / developer tool', icon: '🤖',
      blurb: 'An AI-powered product. Fast to build, model costs eat margin, crowded space.',
      price: 40, conv: 0.12, effort: 0.9, viral: 0.08, churn: 0.07, cac: 15,
      brandUsers: 2.5, salesDeal: [15, 60], billing: 'processor', cogs: 0.35, infraPerUser: 0.05,
      reg: 0.2, multiple: 9, tractionUsers: 60000, cogsVendor: 'Inference API (NimbusCloud AI)',
      keywords: ['ai', 'gpt', 'llm', 'agent', 'chatbot', 'developer', 'api', 'code', 'automation', 'copilot', 'machine learning', 'ml', 'model', 'devtool', 'prompt'],
    },
  };

  /** Rough keyword classifier used by the offline advisor at onboarding. */
  SG.classifyIdea = function (text) {
    const t = ' ' + String(text || '').toLowerCase() + ' ';
    let best = 'b2b_saas', bestScore = 0;
    for (const [id, a] of Object.entries(SG.ARCHETYPES)) {
      let score = 0;
      for (const k of a.keywords) if (t.includes(k)) score += k.length > 4 ? 2 : 1;
      if (score > bestScore) { best = id; bestScore = score; }
    }
    return { id: best, confident: bestScore >= 2 };
  };

  // ---------------------------------------------------------------------------
  // Founder actions. Each month you get a few focus points to spend.
  // ---------------------------------------------------------------------------
  SG.ACTIONS = [
    { id: 'interview', name: 'Talk to customers', icon: '🗣️', focus: 1, energy: 6,
      desc: 'Interview potential users about their problem. Raises product-market fit. The cheapest, most underrated move in startups.' },
    { id: 'build', name: 'Build product', icon: '🛠️', focus: 1, energy: 9,
      desc: 'Write code, design flows, ship features. Before launch it moves the MVP forward; after launch it raises quality. Adds some tech debt.' },
    { id: 'refactor', name: 'Fix bugs & tech debt', icon: '🧹', focus: 1, energy: 6,
      desc: 'Pay down tech debt and improve stability. Not glamorous, but it lowers churn and makes building faster later.' },
    { id: 'market', name: 'Content & community', icon: '📣', focus: 1, energy: 6,
      desc: 'Post, write, show up in communities. Builds awareness (and a waitlist before launch).' },
    { id: 'sell', name: 'Sales outreach', icon: '📞', focus: 1, energy: 9,
      desc: 'Cold emails, demos, partnerships. Before launch you get pre-orders and letters of intent; after launch you close deals.' },
    { id: 'pitch', name: 'Pitch investors', icon: '🎤', focus: 1, energy: 11,
      desc: 'Take investor meetings. Most will say no. Needs a registered company and a business bank account.' },
    { id: 'network', name: 'Network', icon: '🌐', focus: 1, energy: 5,
      desc: 'Founder dinners, meetups, intros. Can surface a co-founder, an advisor, or an angel.' },
    { id: 'admin', name: 'Legal & admin hygiene', icon: '🗂️', focus: 1, energy: 4,
      desc: 'Contracts, policies, bookkeeping, licences. Raises compliance, which protects you from legal hurdles and due diligence surprises.' },
    { id: 'gig', name: 'Freelance gig', icon: '💼', focus: 1, energy: 12,
      desc: 'Take a consulting gig to pay your rent. Earns personal cash, costs energy and focus.' },
    { id: 'rest', name: 'Rest & recharge', icon: '🧘', focus: 1, energy: -28,
      desc: 'Sleep, see friends, touch grass. Restores energy. Burnout ends more startups than competitors do.' },
    { id: 'launch', name: 'LAUNCH!', icon: '🚀', focus: 2, energy: 15,
      desc: 'Ship it to the world. Needs a finished MVP and a business bank account to collect money.' },
  ];

  // ---------------------------------------------------------------------------
  // AI agents you can subscribe to. Cheap leverage, but they need oversight.
  // ---------------------------------------------------------------------------
  SG.AGENTS = {
    dev: { name: 'Forge', role: 'Coding agent', icon: '⚙️', cost: 500,
      desc: '+9 MVP progress per month before launch, +4 quality after. Adds tech debt unless a human engineer reviews its work.',
      risk: 'Can ship broken code to production with nobody reviewing it.' },
    growth: { name: 'Spark', role: 'Growth agent', icon: '✨', cost: 400,
      desc: '+5 awareness per month and a bigger organic growth loop.',
      risk: 'Can blast spammy outreach that hurts your reputation.' },
    support: { name: 'Echo', role: 'Support agent', icon: '💬', cost: 250,
      desc: 'Answers customers around the clock. Cuts churn by about a quarter once you have launched.',
      risk: 'Can promise refunds or features you never approved.' },
    sdr: { name: 'Relay', role: 'Sales (SDR) agent', icon: '📨', cost: 350,
      desc: 'Prospects and books demos. Brings in new deals or users every month.',
      risk: 'Can promise features that do not exist to close a deal.' },
    cfo: { name: 'Ledger', role: 'Finance agent', icon: '📒', cost: 200,
      desc: 'Bookkeeping, runway alerts, tax prep, autopay for bills, and fraud checks on payee changes. Keeps your books ready for due diligence.',
      risk: 'Only as good as the data you give it.' },
    legal: { name: 'Clause', role: 'Legal agent', icon: '⚖️', cost: 300,
      desc: 'Drafts founder and IP agreements for free. +5 compliance per month and half the chance of legal hurdles.',
      risk: 'Not a licensed lawyer. Can miss local nuances on high-stakes matters.' },
    research: { name: 'Scout', role: 'Research agent', icon: '🔭', cost: 150,
      desc: 'Synthesises market and competitor research. +3 product-market fit per month, with diminishing returns.',
      risk: 'Desk research is no substitute for talking to customers.' },
    investor: { name: 'Deck', role: 'Fundraising agent', icon: '📈', cost: 250,
      desc: 'Builds pipelines, polishes the deck, drafts investor updates. +30% pitch success, +2 reputation per month.',
      risk: 'Can mass-email investors in a way that feels impersonal.' },
  };

  // ---------------------------------------------------------------------------
  // Humans you can hire. Expensive, but they provide oversight for agents.
  // ---------------------------------------------------------------------------
  SG.HIRES = {
    engineer: { name: 'Software engineer', icon: '👩‍💻', salary: 9000,
      desc: '+10 MVP / +5 quality per month. Reviews coding-agent output, which halves the tech debt it adds.' },
    designer: { name: 'Product designer', icon: '🧑‍🎨', salary: 7500,
      desc: '+4 quality and +2 product-market fit per month.' },
    sales: { name: 'Account executive', icon: '🧑‍💼', salary: 7000,
      desc: 'Closes deals every month after launch (strongest in B2B).' },
    marketer: { name: 'Growth marketer', icon: '📊', salary: 6500,
      desc: '+6 awareness per month and makes ad spend about 25% more efficient.' },
    support: { name: 'Customer success', icon: '🎧', salary: 4500,
      desc: 'Cuts churn by about 20% and catches problems early.' },
    ops: { name: 'Ops & compliance lead', icon: '🧾', salary: 8000,
      desc: '+8 compliance per month. Essential for regulated industries.' },
  };

  // ---------------------------------------------------------------------------
  // Fictional vendors in PlayBank. Real-looking flows, fake companies.
  // ---------------------------------------------------------------------------
  SG.VENDORS = [
    { id: 'v_registry', name: 'Business Registry Office', category: 'Government' },
    { id: 'v_nimbus', name: 'NimbusCloud', category: 'Infrastructure' },
    { id: 'v_stack', name: 'Stacksmith Tools', category: 'Software' },
    { id: 'v_payroll', name: 'Brightline Payroll', category: 'Payroll' },
    { id: 'v_legal', name: 'Hartwell & Ng Legal', category: 'Legal' },
    { id: 'v_cpa', name: 'Abacus & Pine Accountants', category: 'Accounting' },
    { id: 'v_supply', name: 'Harbor Supply Co.', category: 'Inventory' },
    { id: 'v_ads', name: 'Adwave Media', category: 'Marketing' },
    { id: 'v_agents', name: 'AgentWorks', category: 'AI agents' },
    { id: 'v_tax', name: 'National Tax Office', category: 'Tax' },
    { id: 'v_landlord', name: 'Maple Court Apartments', category: 'Personal' },
  ];

  // ---------------------------------------------------------------------------
  // Fundraising tiers (all names fictional).
  // ---------------------------------------------------------------------------
  SG.INVESTOR_TIERS = {
    ff: { name: 'Friends & family', instrument: 'SAFE', amount: [10000, 40000], valuation: [2000000, 4000000],
      investors: ['Aunt Rosa', 'Your college roommate', 'Uncle Dev', 'A former boss'], baseChance: 0.55 },
    angel: { name: 'Angel investors', instrument: 'SAFE', amount: [50000, 150000], valuation: [5000000, 9000000],
      investors: ['Priya Raman (angel)', 'The Thursday Angels', 'Marco Feld (ex-founder)', 'Kestrel Angel Syndicate'], baseChance: 0.25 },
    seed: { name: 'Seed VC', instrument: 'Priced', amount: [750000, 2500000], valuation: [8000000, 16000000],
      investors: ['Bluebird Ventures', 'Copperline Partners', 'Lighthouse Seed Fund', 'Quarry Capital'], baseChance: 0.18,
      pool: 0.10, boardSeat: true },
    seriesA: { name: 'Series A', instrument: 'Priced', amount: [5000000, 12000000], valuation: [30000000, 70000000],
      investors: ['Northwind Growth', 'Ironbark Ventures', 'Summit Ridge Capital'], baseChance: 0.16,
      pool: 0.05, boardSeat: true },
  };

  SG.PASS_REASONS = [
    'Too early for us. Keep us posted.',
    'We\'re not convinced the market is big enough.',
    'We have a conflicting portfolio company.',
    'Love the team, but we want to see more traction.',
    'Not a fit for our thesis right now.',
    'They asked for a follow-up, then went quiet. Classic ghosting.',
    'They worry the incumbents will copy this.',
    'Pricing feels unproven. They want to see retention data.',
  ];

  // ---------------------------------------------------------------------------
  // Founder lessons: unlocked by surviving hurdles. Your codex of hard truths.
  // ---------------------------------------------------------------------------
  SG.LESSONS = {
    separate_finances: { title: 'Separate your money from the company\'s', text: 'Open a business bank account early and move founder capital in with a clear transfer. Mixing personal and company money causes tax headaches and scares investors.' },
    validate_first: { title: 'Talk to customers before you build', text: 'Most startups die from building something nobody wants. Ten honest customer conversations are worth more than a month of coding.' },
    vesting: { title: 'Founder vesting protects everyone', text: 'A typical setup is 4-year vesting with a 1-year cliff. If a co-founder leaves early, unvested shares return to the company and do not sit dead on your cap table.' },
    ip_assignment: { title: 'The company must own its IP', text: 'Every founder, employee, and contractor should sign an IP assignment. Investors check this in due diligence, and missing paperwork can delay or kill a round.' },
    billing_alerts: { title: 'Set budget alerts on usage billing', text: 'Cloud and AI bills scale with usage, including mistakes. Set spending alerts and caps on day one.' },
    cash_vs_revenue: { title: 'Revenue is not cash', text: 'Payment processors pay out with a delay, B2B customers pay invoices 30-60 days late, and reserves can hold your money. Plan cash flow, not just revenue.' },
    bec_fraud: { title: 'Verify bank detail changes out-of-band', text: 'Business email compromise is one of the costliest frauds. When a vendor "changes bank details," call them on a number you already have before paying. Never use contact details from the email itself.' },
    focus_competitors: { title: 'Competitors rarely kill you; distraction does', text: 'A well-funded competitor validates the market. Startups die more often from losing focus than from rivals. Double down on the customers who love you.' },
    burnout: { title: 'Your energy is the company\'s runway too', text: 'Founder burnout is a top reason startups fail. Sustainable pace, sleep, and support systems are strategy, not luxury.' },
    hire_slow: { title: 'Hire slow, fire fast', text: 'A bad hire costs months. Be rigorous before hiring, give clear and fast feedback, and act decisively when it is not working.' },
    agent_oversight: { title: 'AI agents need a human in the loop', text: 'Agents give tiny teams huge leverage, but they make confident mistakes. Review high-impact actions (deploys, outbound messages, refunds, legal) before they ship.' },
    transparency: { title: 'Disclose incidents fast and honestly', text: 'After a security incident, fast and honest disclosure keeps trust. Cover-ups turn incidents into scandals.' },
    runway: { title: 'Default alive vs default dead', text: 'Know if you reach profitability before the money runs out. Start fundraising with at least 6 months of runway, because rounds take 3-6 months.' },
    term_sheets: { title: 'A term sheet is not money in the bank', text: 'Deals fall through in diligence or market shifts. Keep other options warm until the wire clears.' },
    dilution: { title: 'Understand dilution and option pools', text: 'Each round sells part of the company. VCs often require an option pool created before their money comes in, which dilutes founders, not investors.' },
    pricing: { title: 'You are probably undercharging', text: 'Early founders underprice. Test higher prices; churn and conversion tell you if you went too far.' },
    unit_economics: { title: 'Know your unit economics', text: 'Customer acquisition cost (CAC) should be recovered within about 12 months of gross margin. Otherwise growth just burns cash faster.' },
    compliance: { title: 'Regulation is a moat and a minefield', text: 'In regulated spaces (money, health, data), compliance is part of the product. Budget time and money for it from day one.' },
    collections: { title: 'Chase receivables politely and promptly', text: 'Late-paying customers are normal. Clear payment terms, automatic reminders, and a friendly call go a long way. Large unpaid invoices can sink a small company.' },
    kyc: { title: 'Banks will ask where money comes from', text: 'Large or unusual transfers trigger compliance reviews (KYC/AML). Keep your incorporation documents, investor agreements, and ID ready to avoid frozen funds.' },
    platform_risk: { title: 'Platform risk is real', text: 'If you depend on one app store, API, or supplier, their changes are your emergencies. Diversify where you can.' },
    pivot: { title: 'Pivots follow the data, not the panic', text: 'Good pivots come from what customers actually do, like an unexpected feature they love, not from a scary headline.' },
    taxes: { title: 'Tax deadlines do not care about your launch', text: 'Companies owe filings and fees even with no revenue. Calendar them and keep books monthly.' },
    cofounder: { title: 'Choose co-founders like a marriage', text: 'Complementary skills, shared values, and clear roles matter more than speed. Agree on equity, vesting, and decision rights up front.' },
    supply_chain: { title: 'Physical products have physical delays', text: 'Manufacturing and shipping slip. Buffer inventory and timelines, and keep a backup supplier.' },
    exits: { title: 'An exit is a decision, not a prize', text: 'Acquisition offers are judged by price, terms, earn-outs, and what happens to your team and mission. Get advice and alternatives before you sign.' },
  };

  // ---------------------------------------------------------------------------
  // Achievements (badges)
  // ---------------------------------------------------------------------------
  SG.ACHIEVEMENTS = {
    first_step: { name: 'First Step', icon: '👣', desc: 'Talked to your first customers.' },
    legit: { name: 'Legit', icon: '📜', desc: 'Registered your company.' },
    banked: { name: 'Banked', icon: '🏦', desc: 'Opened a business bank account.' },
    clean_cap: { name: 'Clean Cap Table', icon: '🧼', desc: 'Signed founder vesting and IP assignment.' },
    shipped: { name: 'Shipped It', icon: '🚀', desc: 'Launched your product.' },
    first_dollar: { name: 'First Dollar', icon: '💵', desc: 'Earned your first revenue.' },
    ramen: { name: 'Ramen Profitable', icon: '🍜', desc: 'Monthly revenue covered company costs.' },
    ten_k: { name: '$10k MRR', icon: '🔟', desc: 'Reached $10,000 in monthly recurring revenue.' },
    hundred_k: { name: '$100k MRR', icon: '💯', desc: 'Reached $100,000 in monthly recurring revenue.' },
    scam_spotter: { name: 'Scam Spotter', icon: '🕵️', desc: 'Caught a payment fraud attempt.' },
    orchestrator: { name: 'Agent Orchestrator', icon: '🎛️', desc: 'Ran 4+ AI agents with proper oversight.' },
    term_sheet: { name: 'Term Sheet', icon: '✍️', desc: 'Closed your first funding round.' },
    valley: { name: 'Valley of Death', icon: '🏜️', desc: 'Got below one month of runway and survived.' },
    zen: { name: 'Zen Founder', icon: '☯️', desc: 'Rested when you needed it, and never burned out.' },
    team_player: { name: 'Team Player', icon: '🫂', desc: 'Hired your first human teammate.' },
    hurdler: { name: 'Hurdler', icon: '🏃', desc: 'Overcame 10 hurdles.' },
    scholar: { name: 'Scholar', icon: '🎓', desc: 'Collected 12 founder lessons.' },
  };

  SG.LEVELS = ['Dreamer', 'Tinkerer', 'Builder', 'Founder', 'Operator', 'CEO', 'Serial Founder', 'Visionary', 'Legend'];

  // ---------------------------------------------------------------------------
  // Stages (the quest line)
  // ---------------------------------------------------------------------------
  SG.STAGES = [
    { id: 'spark', name: 'Spark', icon: '💡', goal: 'Validate the problem: reach 25 product-market fit by talking to customers.' },
    { id: 'paperwork', name: 'Paperwork', icon: '📋', goal: 'Register the company, open a business bank account, and fund it.' },
    { id: 'build', name: 'Build', icon: '🛠️', goal: 'Finish your MVP (100%) and launch it.' },
    { id: 'launch', name: 'Launch', icon: '🚀', goal: 'Get your first paying customers.' },
    { id: 'traction', name: 'Traction', icon: '📈', goal: 'Grow to $10k MRR.' },
    { id: 'scale', name: 'Scale', icon: '🏙️', goal: 'Reach Series A traction, sustainable profit, or a great exit.' },
  ];

  // ---------------------------------------------------------------------------
  // HURDLES — the event deck. `when` gates eligibility, `weight` biases draws,
  // each choice's `run(g, ctx)` applies effects through the engine helper `g`
  // and returns a result message.
  // ---------------------------------------------------------------------------
  const E = [];
  SG.EVENTS = E;

  E.push({
    id: 'cofounder_candidate', icon: '🤝', title: 'A potential co-founder appears', triggered: true, lesson: 'cofounder',
    text: (s, c) => `At a founder dinner you meet ${c.name}, a ${c.bgName.toLowerCase()} who loves your idea. They want to join full time as co-founder for ${c.ask}% equity.`,
    advice: 'Co-founders double your capacity and halve the loneliness, but a bad match is very costly. If you say yes, use vesting so that equity is earned over time.',
    choices: [
      { label: (s, c) => `Accept at ${c.ask}% with 4-year vesting`, run: (g, c) => { g.addCofounder(c, c.ask, true); return `${c.name} is in. Their equity vests over 4 years with a 1-year cliff. You get +1 focus every month.`; } },
      { label: (s, c) => `Counter at ${Math.round(c.ask / 2)}%`, run: (g, c) => {
        if (g.chance(0.5)) { g.addCofounder(c, Math.round(c.ask / 2), true); return `${c.name} accepts ${Math.round(c.ask / 2)}% with vesting. Win-win.`; }
        return `${c.name} feels low-balled and walks away. Equity talks are emotional.`; } },
      { label: 'Stay solo for now', run: () => 'You keep 100% of a smaller pie, and carry the whole load yourself.' },
    ],
  });

  E.push({
    id: 'cofounder_conflict', icon: '💥', title: 'Co-founder conflict', lesson: 'vesting', cooldown: 99,
    when: (s) => s.company.cofounder && s.company.cofounder.active && s.month - s.company.cofounder.joined >= 3,
    weight: () => 1,
    text: (s) => `${s.company.cofounder.name} says they're burnt out and disagree with the direction. They're thinking about leaving.`,
    advice: 'Have the hard conversation early. If they leave, vesting decides how much equity they take with them. That is why you set it up on day one.',
    choices: [
      { label: 'Offsite to realign (costs energy)', run: (g) => {
        g.energy(-12);
        if (g.chance(0.6)) { g.metric('pmf', 3); return 'A tough weekend, but you leave with clear roles and renewed commitment.'; }
        return g.cofounderLeaves('The offsite made it clear: they need to go.'); } },
      { label: 'Let them go amicably', run: (g) => g.cofounderLeaves('You part ways respectfully.') },
    ],
  });

  E.push({
    id: 'cloud_spike', icon: '🔥', title: 'Your cloud bill exploded', lesson: 'billing_alerts', cooldown: 8,
    when: (s) => s.company.launched || s.agents.length >= 2,
    weight: (s) => s.flags.billingAlerts ? 0.3 : 1.2,
    text: (s, c) => `A misconfigured autoscaling rule (or a runaway agent loop) left servers running all month. NimbusCloud charged your card ${g$(c.amount)}.`,
    setup: (g) => ({ amount: g.round(g.randInt(1800, 6000), 100) }),
    advice: 'Providers often grant a one-time credit if you ask politely and fix the cause. Either way, set budget alerts so it never happens again.',
    choices: [
      { label: 'Pay it and set up budget alerts', run: (g, c) => { g.payCompany(c.amount, 'Unexpected usage charges', 'NimbusCloud', 'Infrastructure', true); g.flag('billingAlerts', true); return `Paid ${g$(c.amount)} and set up billing alerts. That one won't happen twice.`; } },
      { label: 'Ask support for a credit', run: (g, c) => {
        g.energy(-4);
        if (g.chance(0.55)) { const p = Math.round(c.amount * 0.25); g.payCompany(p, 'Usage charges (after credit)', 'NimbusCloud', 'Infrastructure', true); g.flag('billingAlerts', true); return `Support credited 75%. You paid ${g$(p)} and set up alerts.`; }
        g.payCompany(c.amount, 'Unexpected usage charges', 'NimbusCloud', 'Infrastructure', true); return 'Credit denied. You paid the full bill. Set up alerts next time.'; } },
    ],
  });

  E.push({
    id: 'big_churn', icon: '📉', title: 'Your biggest customer is leaving', lesson: 'focus_competitors', cooldown: 7,
    when: (s) => s.company.launched && s.metrics.users >= 8,
    weight: () => 1,
    text: () => 'Your largest account says your product "isn\'t a must-have anymore" and is cancelling at the end of the month.',
    advice: 'An exit interview is free product research. Big discounts teach customers that your price is negotiable.',
    choices: [
      { label: 'Do an exit interview and learn', run: (g) => { g.lostUsers(0.08); g.metric('pmf', 6); return 'They leave, but you learn exactly which workflow you failed. Product-market fit +6.'; } },
      { label: 'Offer 40% off to keep them', run: (g) => { g.metric('pmf', -2); g.discountMonths(0.12, 3); return 'They stay at a steep discount. Revenue is down for a few months, and other customers might hear about it.'; } },
      { label: 'Let them go', run: (g) => { g.lostUsers(0.1); return 'They churn. It stings.'; } },
    ],
  });

  E.push({
    id: 'competitor', icon: '🦈', title: 'A competitor raised $20M', lesson: 'focus_competitors', cooldown: 10,
    when: (s) => s.month >= 5,
    weight: (s) => s.agents.includes('research') ? 0.7 : 1,
    text: () => 'TechPulse headline: "Rival startup raises $20M to dominate your exact market." Your inbox fills with "did you see this??"',
    advice: 'Capital is not product-market fit. Focus on the niche where your customers love you; panic-pivoting is how you actually lose.',
    choices: [
      { label: 'Double down on your niche', run: (g) => { g.metric('pmf', 5); g.metric('awareness', -3); g.metric('reputation', 2); return 'You sharpen positioning around the customers who love you most. Product-market fit +5.'; } },
      { label: 'Start a price war', run: (g) => { g.changePrice(0.75); g.metric('awareness', 4); return 'You cut prices by 25%. You gain a few users, lose margin, and train customers to wait for deals.'; } },
      { label: 'Panic and rebuild features', run: (g) => { g.metric('pmf', -6); g.energy(-10); g.metric('techDebt', 8); return 'A frantic month copying their roadmap. Your users are confused and you\'re exhausted.'; } },
    ],
  });

  E.push({
    id: 'processor_hold', icon: '🧊', title: 'Payment processor froze your payout', lesson: 'cash_vs_revenue', cooldown: 10,
    when: (s) => s.company.launched && SG.ARCHETYPES[s.company.archetype].billing === 'processor' && s.bank.pending.some((p) => p.kind === 'payout' && p.status === 'pending'),
    weight: () => 1,
    text: () => 'PayFlow flagged a sudden spike in volume and placed your next payout on hold pending a risk review. They want business documentation.',
    advice: 'Processors freeze funds when volume jumps unexpectedly. Respond fast with documents; switching providers mid-review rarely helps.',
    choices: [
      { label: 'Send documents promptly', run: (g) => { g.holdPayouts(1, 'Processor risk review'); g.metric('compliance', 3); return 'Documents sent. Funds will be released next month. Cash is tight this month.'; } },
      { label: 'Argue and escalate on social media', run: (g) => { g.holdPayouts(2, 'Processor risk review (escalated)'); g.metric('reputation', -3); return 'The public pressure annoys their risk team. The review drags on for two months.'; } },
    ],
  });

  E.push({
    id: 'security_leak', icon: '🔓', title: 'API keys leaked in a public repo', lesson: 'transparency', cooldown: 14,
    when: (s) => s.company.launched,
    weight: (s) => (s.metrics.techDebt > 40 ? 1.4 : 0.7) * (s.hires.some((h) => h.role === 'engineer') ? 0.6 : 1),
    text: () => 'A researcher emails you: production credentials were committed to a public repository. Some customer data may have been exposed.',
    advice: 'Rotate secrets immediately and disclose honestly. Regulators and customers forgive mistakes more readily than cover-ups.',
    choices: [
      { label: 'Rotate keys, disclose, and hire an auditor', run: (g) => { g.bill('Hartwell & Ng Legal', 2500, 'Incident response & notification counsel', 1); g.metric('reputation', -4); g.metric('compliance', 12); g.metric('techDebt', -6); return 'Painful but clean. Customers appreciate the honesty. Compliance +12.'; } },
      { label: 'Quietly rotate keys and hope', run: (g) => {
        if (g.chance(0.55)) { g.metric('techDebt', -3); return 'Nobody noticed. You got lucky this time.'; }
        g.metric('reputation', -20); g.lostUsers(0.15); g.bill('Hartwell & Ng Legal', 6000, 'Regulatory inquiry response', 1); return 'A journalist found it. "Startup hid breach" is now a headline. Reputation −20, users −15%.'; } },
    ],
  });

  E.push({
    id: 'trademark', icon: '™️', title: 'Cease & desist over your name', lesson: 'compliance', cooldown: 99,
    when: (s) => s.company.incorporated && s.month >= 4,
    weight: (s) => (s.agents.includes('legal') ? 0.4 : 1) * (s.metrics.compliance > 60 ? 0.5 : 1),
    text: (s) => `A larger company claims "${s.company.name}" infringes their trademark and demands you stop using it within 30 days.`,
    advice: 'Many trademark disputes settle with a coexistence agreement. Rebranding early is cheaper than rebranding late. Fighting is expensive and slow.',
    choices: [
      { label: 'Negotiate a coexistence agreement', run: (g) => { g.bill('Hartwell & Ng Legal', 1800, 'Trademark coexistence negotiation', 1); return 'After some back-and-forth, they agree to coexist if you avoid their product category.'; } },
      { label: 'Rebrand now', run: (g) => { g.payCompany(1500, 'Rebrand: domain & design', 'Stacksmith Tools', 'Marketing', true); g.metric('awareness', -12); g.flag('rebranded', true); return 'New name, new domain. You lose some awareness, but the risk is gone.'; } },
      { label: 'Fight it in court', run: (g) => { g.bill('Hartwell & Ng Legal', 9000, 'Trademark litigation retainer', 1); g.energy(-10); if (g.chance(0.5)) return 'You win. Expensive, but the name is yours.'; g.metric('awareness', -15); return 'You lose and must rebrand anyway, after paying legal fees.'; } },
    ],
  });

  E.push({
    id: 'burnout', icon: '🥵', title: 'You\'re running on fumes', lesson: 'burnout', triggered: true,
    text: () => 'You haven\'t slept properly in weeks. You snapped at a customer, forgot an investor call, and stare at your screen for hours.',
    advice: 'Rest is part of the job. A short break costs much less than a breakdown.',
    choices: [
      { label: 'Take a real week off', run: (g) => { g.energy(40); g.loseFocusNextMonth(1); g.flag('restedOnce', true); return 'You come back clearer. Next month you have one less focus point, but you\'re human again.'; } },
      { label: 'Get a coach / therapist (personal $400)', run: (g) => { g.payPersonal(400, 'Founder coaching session', 'Coaching'); g.energy(25); g.flag('restedOnce', true); return 'Talking it through helps a lot. Energy +25.'; } },
      { label: 'Push through', run: (g) => { g.energy(-5); g.metric('quality', -3); g.flag('pushedThrough', (g.s.flags.pushedThrough || 0) + 1); return 'You grind on. Mistakes creep in. This is not sustainable.'; } },
    ],
  });

  E.push({
    id: 'bad_hire', icon: '😬', title: 'A hire isn\'t working out', lesson: 'hire_slow', cooldown: 8,
    when: (s) => s.hires.some((h) => s.month - h.start >= 2),
    weight: () => 0.9,
    setup: (g) => { const c = g.s.hires.filter((h) => g.s.month - h.start >= 2); const h = c[g.randInt(0, c.length - 1)]; return { hireId: h.id, name: h.name, role: SG.HIRES[h.role].name, salary: h.salary }; },
    text: (s, c) => `${c.name} (${c.role}) keeps missing deadlines, and the team is frustrated. Two months in, it's clear something is off.`,
    advice: 'Give direct feedback with a clear timeline. If it is not fixed, part ways quickly and generously. Dragging it out hurts everyone.',
    choices: [
      { label: 'Direct feedback + 30-day plan', run: (g, c) => { g.energy(-6); if (g.chance(0.5)) return `${c.name} turns it around. Clear expectations were missing.`; g.fireHire(c.hireId, true); return `It doesn't improve. ${c.name} leaves with one month of severance.`; } },
      { label: 'Part ways now (1 month severance)', run: (g, c) => { g.fireHire(c.hireId, true); return `You let ${c.name} go respectfully, with severance. The team is relieved.`; } },
      { label: 'Ignore it', run: (g) => { g.metric('quality', -5); g.energy(-5); return 'The problem festers. Team morale and quality drop.'; } },
    ],
  });

  E.push({
    id: 'poached', icon: '🎣', title: 'BigCo is poaching your best person', lesson: 'hire_slow', cooldown: 10,
    when: (s) => s.hires.some((h) => s.month - h.start >= 4),
    weight: () => 0.7,
    setup: (g) => { const c = g.s.hires.filter((h) => g.s.month - h.start >= 4); const h = c[g.randInt(0, c.length - 1)]; return { hireId: h.id, name: h.name, salary: h.salary }; },
    text: (s, c) => `${c.name} got an offer from a big tech company at 40% more pay.`,
    advice: 'Counter-offers work best when the person wants to stay for the mission. Equity and growth can matter more than cash.',
    choices: [
      { label: (s, c) => `Counter with +20% (${g$(Math.round(c.salary * 0.2))}/mo)`, run: (g, c) => { g.raiseHire(c.hireId, 1.2); return `${c.name} stays. Payroll goes up.`; } },
      { label: 'Offer more equity and ownership instead', run: (g, c) => { if (g.chance(0.6)) { g.metric('quality', 2); return `${c.name} stays for the mission and a bigger role.`; } g.fireHire(c.hireId, false); return `${c.name} takes the BigCo offer. You wish them well.`; } },
      { label: 'Let them go', run: (g, c) => { g.fireHire(c.hireId, false); return `${c.name} leaves. Time to recruit.`; } },
    ],
  });

  E.push({
    id: 'api_price', icon: '📈', title: 'Your key provider raised prices 40%', lesson: 'platform_risk', cooldown: 12,
    when: (s) => s.company.launched && (s.company.archetype === 'ai_tool' || s.agents.length >= 3 || s.month >= 10),
    weight: (s) => s.company.archetype === 'ai_tool' ? 1.5 : 0.6,
    text: (s) => `${SG.ARCHETYPES[s.company.archetype].cogsVendor} announced a 40% price increase. Your gross margin takes a hit starting now.`,
    advice: 'Diversify critical suppliers, build abstraction layers, and price with margin buffers. Platform changes are your emergencies.',
    choices: [
      { label: 'Pass it on: raise prices 15%', run: (g) => { g.changePrice(1.15); g.cogsShock(1.15); return 'Prices are up. Some customers grumble, and churn may tick up.'; } },
      { label: 'Engineer around it (lose 1 focus next month)', run: (g) => { g.loseFocusNextMonth(1); g.cogsShock(1.05); g.metric('techDebt', -3); return 'You optimise usage and add a second provider. The cost hit is mostly absorbed.'; } },
      { label: 'Eat the cost', run: (g) => { g.cogsShock(1.4); return 'Margins shrink. You hope it\'s temporary.'; } },
    ],
  });

  E.push({
    id: 'late_invoice', icon: '⏰', title: 'A customer is 60 days late', lesson: 'collections', cooldown: 6,
    when: (s) => s.bank.invoices.some((i) => i.status === 'overdue'),
    weight: () => 1.4,
    setup: (g) => { const inv = g.s.bank.invoices.find((i) => i.status === 'overdue'); return { invId: inv.id, amount: inv.amount, customer: inv.customer }; },
    text: (s, c) => `${c.customer} still hasn't paid invoice ${c.invId} for ${g$(c.amount)}. Their accounts team stopped replying.`,
    advice: 'Escalate politely: a call to your champion often beats ten emails. Pausing service is leverage, so use it carefully.',
    choices: [
      { label: 'Call your champion there', run: (g, c) => { g.energy(-3); if (g.chance(0.75)) { g.collectInvoice(c.invId, 1); return 'Your champion walks it through accounts payable. Paid in full.'; } return 'They promise "next week." Keep chasing from the Invoices tab.'; } },
      { label: 'Pause their service until paid', run: (g, c) => { if (g.chance(0.6)) { g.collectInvoice(c.invId, 1); return 'Payment arrives within days. Leverage works.'; } g.lostUsers(0.03); g.writeOffInvoice(c.invId); return 'They cancel and never pay. You write it off.'; } },
      { label: 'Send it to a collections agency (they keep 30%)', run: (g, c) => { g.collectInvoice(c.invId, 0.7); g.metric('reputation', -1); return `You recover 70%. The relationship is over.`; } },
    ],
  });

  E.push({
    id: 'viral', icon: '🌋', title: 'You went viral!', lesson: 'billing_alerts', cooldown: 12,
    when: (s) => s.company.launched && s.metrics.awareness >= 15,
    weight: (s) => 0.5 + s.metrics.awareness / 100,
    text: () => 'A creator with millions of followers posted about your product. Traffic is up 30x and climbing.',
    advice: 'Viral spikes are great if you can handle them. Scale infrastructure first, then capture emails so the spike becomes a lasting audience.',
    choices: [
      { label: 'Scale servers now (~$2,500)', run: (g) => { g.payCompany(2500, 'Emergency capacity', 'NimbusCloud', 'Infrastructure', true); g.metric('awareness', 22); g.growUsers(0.35); return 'The site holds. Thousands of new users, and awareness +22.'; } },
      { label: 'Ride it as-is', run: (g) => {
        if (g.s.metrics.quality >= 55) { g.metric('awareness', 20); g.growUsers(0.25); return 'Your stack held up. Huge win.'; }
        g.metric('awareness', 10); g.metric('reputation', -4); g.growUsers(0.08); return 'The site crashes for 6 hours. "Hug of death." You still gain users, just far fewer.'; } },
    ],
  });

  E.push({
    id: 'regulation', icon: '📜', title: 'New data-privacy regulation', lesson: 'compliance', cooldown: 14,
    when: (s) => s.company.launched && s.month >= 6,
    weight: (s) => 0.4 + SG.ARCHETYPES[s.company.archetype].reg,
    text: () => 'A new privacy law takes effect in 60 days. It requires consent flows, data maps, and a breach-response plan.',
    advice: 'Getting compliant early is cheaper than fines and makes enterprise deals easier.',
    choices: [
      { label: 'Get compliant now ($3,000 counsel)', run: (g) => { g.bill('Hartwell & Ng Legal', 3000, 'Privacy compliance program', 1); g.metric('compliance', 15); return 'Done right. Compliance +15. Enterprise buyers will like this.'; } },
      { label: 'DIY it (1 focus next month)', run: (g) => { g.loseFocusNextMonth(1); g.metric('compliance', 8); return 'You work through the checklist yourself. It\'s decent, not perfect.'; } },
      { label: 'Ignore it', run: (g) => { g.flag('privacyRisk', true); g.metric('compliance', -10); return 'You hope regulators have bigger fish to fry. Compliance −10.'; } },
    ],
  });

  E.push({
    id: 'bec_fraud', icon: '🎣', title: '"Updated bank details" email', lesson: 'bec_fraud', cooldown: 10,
    when: (s) => s.bank.accounts.operating.status === 'open' && s.bank.accounts.operating.balance > 4000,
    weight: () => 1.1,
    setup: (g) => ({ vendor: g.pick(['NimbusCloud', 'Hartwell & Ng Legal', 'Harbor Supply Co.', 'Stacksmith Tools']), amount: g.round(g.randInt(2500, 7500), 50) }),
    text: (s, c) => `An email that looks exactly like ${c.vendor}'s says: "Our bank has changed. Please pay invoice #88213 (${g$(c.amount)}) to our NEW account today to avoid service suspension." The sender domain has one letter different.${s.agents.includes('cfo') ? ' Ledger (your finance agent) flags: ⚠️ payee details changed and the sender domain does not match.' : ''}`,
    advice: 'This is business email compromise. Never pay new bank details from an email; call the vendor on a number you already have.',
    choices: [
      { label: 'Pay the new account. Can\'t risk suspension.', run: (g, c) => { g.payCompany(c.amount, `Invoice #88213 (NEW details)`, `${c.vendor} (unverified account)`, 'Fraud loss', true); g.metric('reputation', -2); return `The money's gone. ${c.vendor} never sent that email. Your bank opens a fraud claim, but recovery is unlikely. Lesson learned the hard way.`; } },
      { label: 'Call the vendor on their known number', run: (g, c) => { g.achieve('scam_spotter'); g.xp(40); return `${c.vendor} confirms they never changed banks. It was a scam. You report it to PlayBank's fraud team. 🕵️ Scam Spotter!`; } },
      { label: 'Forward it to the bank\'s fraud team', run: (g) => { g.achieve('scam_spotter'); g.xp(30); return 'PlayBank confirms it\'s a known phishing campaign and blocks the account. Nice catch.'; } },
    ],
  });

  E.push({
    id: 'agent_incident', icon: '🤖', title: 'An AI agent went rogue', lesson: 'agent_oversight', cooldown: 6,
    when: (s) => s.agents.length > 0,
    weight: (s) => { const cap = SG.oversightCapacity(s); return s.agents.length > cap ? 2.2 : 0.45; },
    setup: (g) => ({ agent: g.pick(g.s.agents) }),
    text: (s, c) => {
      const a = SG.AGENTS[c.agent];
      const what = {
        dev: 'pushed a "small refactor" straight to production at 3am. Checkout is broken.',
        growth: 'sent 8,000 cold emails with the wrong first names, and some went to journalists.',
        support: 'promised a frustrated customer a full year refund and a feature that doesn\'t exist.',
        sdr: 'closed a deal by promising an integration that isn\'t on your roadmap.',
        cfo: 'categorised a month of expenses wrong, and your runway report was off.',
        legal: 'used a contract template that doesn\'t fit your jurisdiction.',
        research: 'built a market-size estimate on a misread source. It was 10x too big.',
        investor: 'sent the same generic email to 200 investors, including one you\'d already met.',
      }[c.agent];
      return `${a.name} (${a.role}) ${what}`;
    },
    advice: 'Agents scale both output and mistakes. Put approval gates on high-impact actions and keep enough human oversight for the number of agents you run.',
    choices: [
      { label: 'Roll back + add human approval gates', run: (g, c) => { g.loseFocusNextMonth(1); g.flag('approvalGates', (g.s.flags.approvalGates || 0) + 1); g.agentIncidentDamage(c.agent, 0.4); return 'You clean up and add review checkpoints. Oversight capacity +1 from now on.'; } },
      { label: 'Apologise, fix it, move on', run: (g, c) => { g.agentIncidentDamage(c.agent, 1); return 'You patch it up. Without process changes, it may happen again.'; } },
      { label: (s, c) => `Fire ${SG.AGENTS[c.agent].name}`, run: (g, c) => { g.agentIncidentDamage(c.agent, 0.7); g.removeAgent(c.agent); return `${SG.AGENTS[c.agent].name} is unsubscribed. You lose the leverage, and the risk goes with it.`; } },
    ],
  });

  E.push({
    id: 'downturn', icon: '🌧️', title: 'Funding winter arrives', lesson: 'runway', cooldown: 99,
    when: (s) => s.month >= 9,
    weight: () => 0.6,
    text: () => 'Interest rates jump and public tech stocks crash. VCs tell founders to "plan for 24 months of runway." Rounds take twice as long.',
    advice: 'In downturns, extend runway and focus on efficient growth. Investors reward companies that can survive without them.',
    choices: [
      { label: 'Cut burn: halve the ad budget', run: (g) => { g.s.settings.adBudget = Math.round(g.s.settings.adBudget / 2 / 100) * 100; g.flag('winter', g.s.month + 6); g.metric('reputation', 3); return 'Leaner and meaner. Investors notice the discipline.'; } },
      { label: 'Stay the course', run: (g) => { g.flag('winter', g.s.month + 6); return 'You hold steady. Fundraising will be harder for about 6 months.'; } },
    ],
  });

  E.push({
    id: 'platform_reject', icon: '🚫', title: 'App store rejected your update', lesson: 'platform_risk', cooldown: 10,
    when: (s) => s.company.launched && ['consumer_app', 'marketplace', 'fintech', 'ai_tool'].includes(s.company.archetype),
    weight: () => 0.8,
    text: () => 'Your big release was rejected for "guideline 4.2: minimum functionality." Your launch campaign is already scheduled.',
    advice: 'Read the guideline carefully, fix it, and resubmit with clear notes. Appeals work sometimes, but they cost time.',
    choices: [
      { label: 'Fix and resubmit (1 focus next month)', run: (g) => { g.loseFocusNextMonth(1); g.metric('quality', 3); return 'Approved on resubmission. The campaign slips a bit.'; } },
      { label: 'Appeal the decision', run: (g) => { if (g.chance(0.4)) return 'The appeal works. Approved!'; g.metric('awareness', -6); g.energy(-6); return 'The appeal is denied after two weeks. Your campaign misfired.'; } },
    ],
  });

  E.push({
    id: 'supply_delay', icon: '🚢', title: 'Your shipment is stuck at port', lesson: 'supply_chain', cooldown: 8,
    when: (s) => s.company.launched && ['ecommerce', 'hardware'].includes(s.company.archetype),
    weight: () => 1.3,
    text: () => 'Harbor Supply Co. says your inventory is stuck in customs for 3-5 weeks. Pre-orders are piling up.',
    advice: 'Communicate proactively with customers. Air freight saves time but crushes margin. Diversify suppliers for next time.',
    choices: [
      { label: 'Pay for air freight ($3,500)', run: (g) => { g.bill('Harbor Supply Co.', 3500, 'Expedited air freight', 0); return 'Inventory arrives on time. Customers are happy, and your margin isn\'t.'; } },
      { label: 'Email customers honestly + offer a discount', run: (g) => { g.discountMonths(0.08, 1); g.metric('reputation', 2); return 'Most customers wait, and appreciate the honesty.'; } },
      { label: 'Say nothing', run: (g) => { g.lostUsers(0.1); g.metric('reputation', -5); return 'Angry reviews and chargebacks follow.'; } },
    ],
  });

  E.push({
    id: 'chargebacks', icon: '💳', title: 'Wave of fraudulent orders', lesson: 'cash_vs_revenue', cooldown: 10,
    when: (s) => s.company.launched && SG.ARCHETYPES[s.company.archetype].billing === 'processor' && s.metrics.mrr > 1500,
    weight: (s) => s.flags.fraudScreening ? 0.2 : 1,
    setup: (g) => ({ amount: g.round(Math.min(8000, 400 + g.s.metrics.mrr * 0.25), 10) }),
    text: (s, c) => `Stolen cards were used to place orders. Chargebacks are rolling in: ${g$(c.amount)} plus $15 fees each. Too many and PayFlow could drop you.`,
    advice: 'Fraud screening tools cost a little every month but protect your processor relationship. Losing your processor would be existential.',
    choices: [
      { label: 'Add fraud screening ($150/mo)', run: (g, c) => { g.payCompany(c.amount, 'Chargebacks & fees', 'PayFlow', 'Chargebacks', true); g.flag('fraudScreening', true); g.addSubscription('Fraud screening', 150); return 'Chargebacks paid. The new screening blocks the next wave.'; } },
      { label: 'Eat the loss', run: (g, c) => { g.payCompany(c.amount, 'Chargebacks & fees', 'PayFlow', 'Chargebacks', true); return 'Paid. Fingers crossed it doesn\'t repeat.'; } },
    ],
  });

  E.push({
    id: 'pivot_signal', icon: '🧭', title: 'Users love a side feature', lesson: 'pivot', cooldown: 99,
    when: (s) => s.company.launched && s.month - s.company.launchMonth >= 4 && s.metrics.pmf < 50,
    weight: () => 1.2,
    text: () => 'Your analytics show 70% of active users only use one small side feature, and they\'re asking for more of it. Your core product is lukewarm.',
    advice: 'This is the kind of signal that real pivots come from. Pivoting toward observed behaviour keeps your learnings; starting over throws them away.',
    choices: [
      { label: 'Pivot toward the feature they love', run: (g) => { g.metric('pmf', 25); g.metric('quality', -10); g.lostUsers(0.2); g.metric('techDebt', 10); return 'You refocus the product. You lose some users, and the ones who stay love it. Product-market fit +25.'; } },
      { label: 'Stay the course', run: (g) => { g.metric('pmf', 2); return 'You stick with the vision. Maybe they\'ll come around.'; } },
    ],
  });

  E.push({
    id: 'personal_expense', icon: '🏥', title: 'Unexpected personal expense', lesson: 'runway', cooldown: 12,
    when: (s) => s.month >= 3,
    weight: () => 0.6,
    setup: (g) => ({ amount: g.round(g.randInt(1200, 3500), 50), what: g.pick(['A dental emergency', 'Your laptop died', 'A family member needs help', 'The car broke down']) }),
    text: (s, c) => `${c.what}. It'll cost ${g$(c.amount)} from your personal account.`,
    advice: 'Founders need a personal safety buffer too. Paying yourself a modest salary once funded is normal and responsible.',
    choices: [
      { label: 'Pay it from personal savings', run: (g, c) => { g.payPersonal(c.amount, c.what, 'Personal'); return 'Handled. Your personal buffer is thinner now.'; } },
      { label: 'Put it on a credit card (18% APR)', run: (g, c) => { g.addPersonalDebt(c.amount); g.energy(-4); return 'Deferred, with interest. Debt stress is real.'; } },
    ],
  });

  E.push({
    id: 'press', icon: '📰', title: 'A journalist wants a story', lesson: 'transparency', cooldown: 12,
    when: (s) => s.month >= 4 && s.metrics.awareness >= 10,
    weight: () => 0.8,
    text: () => 'A reporter at TechPulse wants to feature you in "10 startups to watch," but wants an exclusive on your revenue numbers.',
    advice: 'Press is nice, not necessary. Share what you are comfortable seeing in print forever, and never inflate numbers.',
    choices: [
      { label: 'Do it, with honest numbers', run: (g) => { g.metric('awareness', 12); g.metric('reputation', 4); return 'Great piece! Awareness +12, reputation +4.'; } },
      { label: 'Do it and round the numbers up a lot', run: (g) => { g.metric('awareness', 15); if (g.chance(0.4)) { g.metric('reputation', -15); return 'An investor in diligence noticed the gap between press and reality. Reputation −15.'; } return 'It worked... this time. Awareness +15.'; } },
      { label: 'Decline politely', run: () => 'You stay heads-down. No harm done.' },
    ],
  });

  E.push({
    id: 'grant', icon: '🎁', title: 'Innovation grant opportunity', lesson: 'compliance', cooldown: 99,
    when: (s) => s.company.incorporated && s.month >= 3,
    weight: () => 0.6,
    text: () => 'A government innovation fund offers non-dilutive grants of $25,000. The application is 30 pages of paperwork.',
    advice: 'Non-dilutive money is great, but weigh the time cost. Good compliance and admin hygiene raise your odds.',
    choices: [
      { label: 'Apply (1 focus next month)', run: (g) => { g.loseFocusNextMonth(1); const p = 0.3 + g.s.metrics.compliance / 200; if (g.chance(p)) { g.receive('operating', 25000, 'Innovation grant disbursement', 'National Innovation Fund', 'Grant', 1); return 'Approved! $25,000 non-dilutive arrives next month.'; } return 'Rejected this round. Better admin hygiene would have helped.'; } },
      { label: 'Skip it, focus on customers', run: (g) => { g.metric('pmf', 2); return 'You put the time into customers instead.'; } },
    ],
  });

  E.push({
    id: 'license_review', icon: '🏛️', title: 'Regulator review of your licence', lesson: 'compliance', cooldown: 99,
    when: (s) => SG.ARCHETYPES[s.company.archetype].requiresLicense && s.company.incorporated && s.metrics.product >= 40 && !s.flags.licenseReviewed,
    weight: () => 3,
    text: (s) => `Before you can launch in ${SG.ARCHETYPES[s.company.archetype].name.toLowerCase()}, the regulator wants a compliance review: policies, data handling, and a named responsible officer.`,
    advice: 'Regulated launches need real compliance work. Hire counsel or an ops lead, or invest admin time. Skipping it is not an option.',
    choices: [
      { label: 'Hire regulatory counsel ($6,000)', run: (g) => { g.bill('Hartwell & Ng Legal', 6000, 'Regulatory licence application', 1); g.metric('compliance', 30); g.flag('licenseReviewed', true); return 'Application filed professionally. Compliance +30.'; } },
      { label: 'Do it yourself (2 focus next month)', run: (g) => { g.loseFocusNextMonth(2); g.metric('compliance', 18); g.flag('licenseReviewed', true); return 'Weeks of policy writing. Compliance +18.'; } },
    ],
  });

  E.push({
    id: 'acquisition_offer', icon: '🏰', title: 'Acquisition offer!', lesson: 'exits', triggered: true,
    text: (s, c) => `MegaCorp's corporate development team wants to acquire ${s.company.name} for ${g$(c.price)}: 60% in cash, 40% in a two-year earn-out. Your stake would be worth about ${g$(Math.round(c.price * s.capTable.founder / 100))}.`,
    advice: 'Compare the offer against your growth trajectory, the earn-out risk, and your mission. Negotiating is expected, and having alternatives is leverage.',
    choices: [
      { label: 'Accept the offer', run: (g, c) => { g.endGame('acquired', { price: c.price }); return 'You sign. Champagne, and a lot of paperwork.'; } },
      { label: 'Negotiate for 25% more', run: (g, c) => { if (g.chance(0.45)) { const p = Math.round(c.price * 1.25); g.endGame('acquired', { price: p }); return `They agree at ${g$(p)}. Deal signed!`; } g.flag('acqDeclined', g.s.month); return 'They walk away. "Maybe in a year." Back to building.'; } },
      { label: 'Decline, we\'re just getting started', run: (g) => { g.flag('acqDeclined', g.s.month); g.metric('reputation', 4); return 'You decline. Word gets out that you\'re in demand. Reputation +4.'; } },
    ],
  });

  E.push({
    id: 'cash_crisis', icon: '🚨', title: 'You can\'t make payroll', lesson: 'runway', triggered: true,
    text: (s) => `Your company account is overdrawn at ${g$(s.bank.accounts.operating.balance)}. PlayBank charged an overdraft fee and will start declining payments. If this isn't fixed by next month, the company is insolvent.`,
    advice: 'In a crisis: cut costs hard, ask existing investors for a bridge, or put in founder money only if you can afford to lose it. Being honest with your team matters.',
    choices: [
      { label: 'Founder loan from personal savings', run: (g) => { const need = Math.max(0, -g.s.bank.accounts.operating.balance) + 2000; const amt = Math.min(need, Math.max(0, g.s.bank.accounts.personal.balance)); if (amt <= 0) return 'Your personal account is empty too. Pick another option next time.'; g.internalTransfer('personal', 'operating', amt, 'Founder loan to company'); g.flag('founderLoan', (g.s.flags.founderLoan || 0) + amt); return `You moved ${g$(amt)} of your own money in, recorded as a founder loan.`; } },
      { label: 'Cut costs: lay off staff, cancel agents and ads', run: (g) => { g.austerity(); g.energy(-10); return 'A brutal day. Payroll, agents, and ads are cut to zero. You\'re alone again, but alive.'; } },
      { label: 'Bridge from existing investors', run: (g) => { const has = g.s.rounds.length > 0; if (has && g.chance(0.6)) { const amt = g.round(Math.max(30000, -g.s.bank.accounts.operating.balance * 3), 1000); g.bridgeNote(amt); return `Your investors put in a ${g$(amt)} bridge note. It should arrive next month.`; } return has ? 'Your investors decline: "We need to see a path to the next round first."' : 'You have no investors to ask.'; } },
    ],
  });

  E.push({
    id: 'personal_crisis', icon: '🪫', title: 'Your personal account is empty', lesson: 'runway', triggered: true,
    text: (s) => `You can't pay rent. Your personal balance is ${g$(s.bank.accounts.personal.balance)}. Founders have to eat, too.`,
    advice: 'Options: pay yourself a salary (if the company can afford it), take gig work, or borrow carefully. Don\'t raid company funds without recording it.',
    choices: [
      { label: 'Start paying yourself $3,000/mo', run: (g) => { g.s.settings.founderSalary = Math.max(g.s.settings.founderSalary, 3000); return 'Salary set. This raises company burn, but you can pay rent.'; } },
      { label: 'Borrow $4,000 from family', run: (g) => { g.receive('personal', 4000, 'Loan from family', 'Family', 'Personal loan', 0); g.energy(-6); return 'They help, and you feel the weight of it.'; } },
      { label: 'Credit card for now (18% APR)', run: (g) => { g.addPersonalDebt(Math.max(1000, -g.s.bank.accounts.personal.balance + 2500)); g.energy(-8); return 'Deferred, with interest. Not a strategy.'; } },
    ],
  });

  E.push({
    id: 'dd_findings', icon: '🔎', title: 'Due diligence found problems', lesson: 'ip_assignment', triggered: true,
    text: (s, c) => `${c.investor}'s lawyers reviewed your data room and flagged: ${c.issues.join('; ')}. They won't wire funds until it's fixed.`,
    advice: 'This is why IP assignments, vesting, clean books, and compliance matter before you fundraise. Fix fast and stay transparent.',
    choices: [
      { label: 'Fix everything with lawyers ($3,500)', run: (g, c) => { g.bill('Hartwell & Ng Legal', 3500, 'Diligence clean-up', 0); g.fixDiligence(); g.closeRound(c.offerId, 1); return 'Clean-up done. The round closes, and the wire arrives next month.'; } },
      { label: 'Ask them to close anyway', run: (g, c) => { if (g.chance(0.35)) { g.closeRound(c.offerId, 1); return 'They grudgingly close, with an extra protective clause.'; } g.dropOffer(c.offerId); g.metric('reputation', -6); return 'They walk. "Come back when your house is in order."'; } },
    ],
  });

  E.push({
    id: 'offer_pulled', icon: '🫥', title: 'Term sheet pulled', lesson: 'term_sheets', triggered: true,
    text: (s, c) => `${c.investor} emails: "After partner discussion we've decided not to move forward." The ${g$(c.amount)} you were counting on is gone.`,
    advice: 'Keep other investor conversations warm until money is in the bank. Never stop the pipeline on a verbal yes.',
    choices: [{ label: 'Regroup and keep pitching', run: (g) => { g.energy(-8); return 'Gut punch. Back to the pipeline.'; } }],
  });

  E.push({
    id: 'launch_outage', icon: '🔥', title: 'Launch-day meltdown', lesson: 'agent_oversight', triggered: true,
    text: () => 'Launch traffic overwhelms your MVP. The signup page is throwing errors, and your launch post is climbing the charts.',
    advice: 'Communicate in public, fix fast, and offer early users something special. Most people forgive launch hiccups.',
    choices: [
      { label: 'All-nighter to fix it', run: (g) => { g.energy(-18); g.metric('quality', 6); return 'You fix it by 4am. Users notice the hustle.'; } },
      { label: 'Status page + apology + perk', run: (g) => { g.lostUsers(0.1); g.metric('reputation', 3); return 'You lose a few signups, and gain goodwill.'; } },
    ],
  });

  E.push({
    id: 'tax_season', icon: '🧾', title: 'Annual filings are due', lesson: 'taxes', triggered: true,
    text: (s, c) => `It's year-end. Your company owes ${g$(c.amount)} in annual filing fees, accounting, and taxes.${s.agents.includes('cfo') ? ' Ledger has the books ready, which saves you accountant hours.' : ' Your books are a shoebox of receipts.'}`,
    advice: 'Monthly bookkeeping turns tax season from a crisis into a chore.',
    choices: [{ label: 'Understood. Add the bill.', run: (g, c) => { g.bill('National Tax Office', c.amount, 'Annual filings, fees & taxes', 1); return 'The bill is in PlayBank. Pay it before the due date to avoid penalties.'; } }],
  });

  E.push({
    id: 'accelerator', icon: '🎓', title: 'LaunchPad Accelerator invitation', lesson: 'dilution', triggered: true,
    text: () => 'LaunchPad Accelerator (fictional) loved your application. They offer $125,000 for 7% equity, plus a 3-month program, mentors, and a demo day.',
    advice: 'Good accelerators trade equity for network, credibility, and pace. 7% is meaningful, so judge whether the program speeds you up.',
    choices: [
      { label: 'Join LaunchPad', run: (g) => { g.joinAccelerator(); return 'Welcome to the batch! $125k is on its way. Awareness and reputation are up.'; } },
      { label: 'Decline', run: () => 'You keep the equity and go your own way.' },
    ],
  });

  // tiny helper used inside text templates (engine also exports SG.fmtMoney)
  function g$(n) { return SG.fmtMoney(n); }
  SG.fmtMoney = function (n) {
    const v = Math.round(Number(n) || 0);
    const sign = v < 0 ? '−' : '';
    return sign + '$' + Math.abs(v).toLocaleString('en-US');
  };
})(globalThis.SG = globalThis.SG || {});
