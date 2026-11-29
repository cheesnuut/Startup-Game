/* Founder Mode — UI layer (vanilla DOM). All game rules live in engine.js / bank.js. */
(function (SG) {
  'use strict';
  const UI = SG.UI = {};
  const KEY_SAVE = 'founder-mode-save-v1';
  const KEY_CHAT = 'founder-mode-chat-v1';
  let S = null;
  let tab = 'hq';
  let chat = [];
  let bankFilter = 'all';
  let busy = false;

  const $ = (n) => SG.fmtMoney(n);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*]\s+/gm, '• ');
  const el = (id) => document.getElementById(id);
  const pct = (v) => `${Math.round(v)}`;
  const compact = (n) => Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : Math.abs(n) >= 1e4 ? '$' + Math.round(n / 1000) + 'k' : $(n);
  // An older version could store a player's own AI service key here. Clear any that are left behind.
  try { Object.keys(localStorage).filter((k) => /^founder-mode-.+-key$/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* private mode */ }

  // ------------------------------------------------------------------ persistence
  function save() {
    try { localStorage.setItem(KEY_SAVE, JSON.stringify(S)); localStorage.setItem(KEY_CHAT, JSON.stringify(chat.slice(-30))); } catch (e) { /* storage full or disabled */ }
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY_SAVE);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || s.version !== 1) return null;
      chat = JSON.parse(localStorage.getItem(KEY_CHAT) || '[]');
      return s;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ toasts / modal / phone
  function toast(text, kind) {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.setAttribute('role', 'status');
    t.innerHTML = md(text);
    const box = el('toasts');
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove(); // keep it calm: newest 3 only
    setTimeout(() => t.remove(), kind === 'bad' ? 6000 : 4200);
  }
  let modalOnClose = null;
  function openModal(html, opts) {
    opts = opts || {};
    const root = el('modal-root');
    root.innerHTML = `<div class="modal-backdrop" data-backdrop="${opts.dismissable === false ? '0' : '1'}"><div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${opts.dismissable === false ? '' : '<button class="btn ghost sm x" data-act="modal-close" aria-label="Close">✕</button>'}${html}</div></div>`;
    modalOnClose = opts.onClose || null;
    const first = root.querySelector('input, textarea, select, .choices .btn, .btn.primary');
    if (first) setTimeout(() => first.focus(), 30);
    if (opts.onMount) opts.onMount(root.querySelector('.modal'));
  }
  function closeModal() {
    el('modal-root').innerHTML = '';
    const cb = modalOnClose; modalOnClose = null;
    if (cb) cb();
  }
  const modalOpen = () => !!el('modal-root').innerHTML;
  function phone(text, code) {
    const p = el('phone');
    p.innerHTML = `<div class="app"><span>💬 Messages · PlayBank</span><span>now</span></div><div>${esc(text)}</div>${code ? `<div class="code">${code}</div>` : ''}<div class="tiny" style="color:#666;margin-top:4px">PlayBank will never call you to ask for this code.</div>`;
    p.hidden = false;
    clearTimeout(phone._t); phone._t = setTimeout(() => { p.hidden = true; }, 20000);
  }

  // ------------------------------------------------------------------ main render
  function render() {
    if (!S) return;
    renderTop(); renderTabs(); renderMain(); renderAdvisor(); renderEnd();
    save();
  }
  UI.render = render;

  function renderTop() {
    const A = SG.arch(S), lv = SG.level(S), st = SG.STAGES[S.company.stageIdx];
    const fmax = SG.focusMax(S), fl = SG.focusLeft(S);
    const e = S.founder.energy / S.founder.energyMax;
    el('topbar').innerHTML = `
      <div class="brand">🚀 Founder Mode<small>startup simulator</small></div>
      <div class="co"><b>${esc(S.company.name)}</b><span>${A.icon} ${A.name} · ${esc(S.founder.name)}</span></div>
      <span class="chip accent" title="Current stage">${st.icon} ${st.name}</span>
      <span class="chip" title="Month ${S.month} of ${SG.MAX_MONTHS}">🗓️ Month ${Math.min(S.month, SG.MAX_MONTHS)}/${SG.MAX_MONTHS} · ${SG.monthLabel(Math.min(S.month, SG.MAX_MONTHS))}</span>
      <div class="hud">
        <div class="hud-item" title="Level up by taking actions, overcoming hurdles, and unlocking lessons"><div class="lbl"><span>Lv ${lv.level} ${lv.title}</span><span>${S.founder.xp} XP</span></div><div class="bar"><i style="width:${Math.round(lv.progress * 100)}%"></i></div></div>
        <div class="hud-item" title="Energy. Below 25 you lose a focus point; hitting empty means burnout."><div class="lbl"><span>⚡ Energy</span><span>${Math.round(S.founder.energy)}/${S.founder.energyMax}</span></div><div class="bar"><i style="width:${e * 100}%;background:${e < 0.3 ? 'var(--critical)' : e < 0.5 ? 'var(--warning)' : 'var(--good)'}"></i></div></div>
        <div class="hud-item" title="Focus points: how many actions you can take this month"><div class="lbl"><span>🎯 Focus</span><span>${fl}/${fmax}</span></div><div class="pips">${Array.from({ length: fmax }, (_, i) => `<span class="pip ${i < fl ? 'on' : ''}"></span>`).join('')}</div></div>
        <button class="btn sm ghost" data-act="settings" aria-label="Settings">⚙️</button>
      </div>`;
  }

  function bankAlerts() {
    const B = SG.Bank;
    return B.openBills(S).filter((b) => b.dueMonth <= S.month).length + S.bank.pending.filter((p) => p.requiresDocs).length + (S.bank.accounts.operating.status === 'info' ? 1 : 0) + S.bank.notices.filter((n) => !n.read).length;
  }
  function renderTabs() {
    const tabs = [['hq', '🏠 HQ'], ['bank', '🏦 PlayBank'], ['team', '🤖 Team'], ['fundraise', '📈 Fundraise'], ['codex', '📘 Codex'], ['log', '📜 Log']];
    const badge = { bank: bankAlerts(), fundraise: S.offers.length, codex: 0 };
    el('tabs').innerHTML = tabs.map(([id, name]) => `<button class="tab" role="tab" aria-selected="${tab === id}" data-act="tab" data-id="${id}">${name}${badge[id] ? `<span class="badge">${badge[id]}</span>` : ''}</button>`).join('');
  }

  function renderMain() {
    const main = el('main');
    const fn = { hq: viewHQ, bank: viewBank, team: viewTeam, fundraise: viewFundraise, codex: viewCodex, log: viewLog }[tab];
    main.innerHTML = fn();
    SG.Charts.bindHover(main, el('tooltip'));
    if (tab === 'bank') S.bank.notices.forEach((n) => { n.read = true; });
  }

  function renderEnd() {
    const c = SG.monthlyCosts(S);
    const fl = SG.focusLeft(S);
    el('endbar').innerHTML = S.gameOver
      ? `<div class="info">${S.gameOver.icon} ${esc(S.gameOver.title)}. The game has ended.</div><button class="btn" data-act="show-gameover">See results</button><button class="btn primary lg" data-act="new-game">New game</button>`
      : `<div class="info">Projected costs this month: <b class="num">${$(c.total)}</b> company · <b class="num">${$(SG.bg(S).living)}</b> personal · ${fl > 0 ? `<b>${fl}</b> focus left` : 'focus spent'}</div>
         <button class="btn primary lg" data-act="end-month" ${S.eventQueue.length ? 'disabled' : ''}>End month →</button>`;
  }

  // ------------------------------------------------------------------ HQ
  function viewHQ() {
    const m = S.metrics, A = SG.arch(S), op = S.bank.accounts.operating;
    const goals = SG.stageGoals(S);
    const runway = SG.runway(S);
    const rs = op.status !== 'open' ? 'neutral' : runway === Infinity || runway >= 6 ? 'good' : runway >= 3 ? 'warning' : 'critical';
    const rLabel = op.status !== 'open' ? 'No business account yet' : runway === Infinity ? 'Profitable / no burn' : `${runway.toFixed(1)} months · ${rs === 'good' ? 'healthy' : rs === 'warning' ? 'start fundraising' : 'danger'}`;
    const hist = S.history;
    const stake = SG.founderStakeValue(S);
    const form = SG.formation(S);
    return `
    <div class="roadmap">${SG.STAGES.map((st, i) => `<div class="step ${i < S.company.stageIdx ? 'done' : i === S.company.stageIdx ? 'now' : ''}"><span class="ic">${st.icon}</span><b>${st.name}</b></div>`).join('')}</div>
    <div class="goal">🎯 <b>Stage goal:</b> ${SG.STAGES[S.company.stageIdx].goal}</div>

    <div class="grid g4 section">
      <div class="card kpi"><div class="lbl"><span>Company cash</span><span class="tiny">${op.status === 'open' ? 'business acct' : op.status}</span></div><div class="val">${$(op.balance)}</div>
        ${SG.Charts.sparkline(hist.map((h) => ({ x: SG.monthLabel(h.month), y: h.cash })), { color: 'var(--series-1)', label: 'Company cash' })}</div>
      <div class="card kpi"><div class="lbl"><span>Runway</span><span class="tiny">burn ${$(Math.max(0, SG.burn(S)))}/mo</span></div><div class="val">${op.status !== 'open' ? '—' : runway === Infinity ? '∞' : runway.toFixed(1) + ' mo'}</div>
        ${SG.Charts.meter(runway === Infinity ? 18 : runway, 18, rs, rLabel)}</div>
      <div class="card kpi"><div class="lbl"><span>MRR</span><span class="tiny">${A.billing === 'invoice' ? 'invoiced' : 'card payments'}</span></div><div class="val">${$(m.mrr)}</div>
        ${SG.Charts.sparkline(hist.map((h) => ({ x: SG.monthLabel(h.month), y: h.mrr })), { color: 'var(--series-3)', label: 'Monthly recurring revenue' })}</div>
      <div class="card kpi"><div class="lbl"><span>${A.billing === 'invoice' ? 'Customer accounts' : 'Active users'}</span><span class="tiny">${m.paying.toLocaleString()} paying</span></div><div class="val">${m.users.toLocaleString()}</div>
        <div class="sub">${S.company.launched ? (S.lastReport ? `+${(S.lastReport.newUsers || 0).toLocaleString()} new, −${(S.lastReport.churned || 0).toLocaleString()} churned last month` : 'Launched this month') : `Waitlist: ${S.company.waitlist.toLocaleString()}`}</div>
        <div class="sub">Your stake: <b>${S.capTable.founder.toFixed(1)}%</b>${stake ? ` ≈ ${compact(stake)}` : ''}</div></div>
    </div>

    <div class="grid g2 section">
      <div class="card">
        <h3>🧪 Company health</h3>
        ${mbar(S.company.launched ? 'Product quality' : 'MVP progress', S.company.launched ? m.quality : m.product, 'var(--accent)', S.company.launched ? 'Higher quality means lower churn and better conversion.' : 'Reach 100% to launch.')}
        ${mbar('Product-market fit', m.pmf, 'var(--series-3)', 'How much customers truly need this. It drives growth, retention, and fundraising.')}
        ${mbar('Awareness', m.awareness, 'var(--series-1)', 'Brand reach. It fades about 7% a month without marketing.')}
        ${mbar('Tech debt', m.techDebt, 'var(--series-2)', 'Lower is better. Slows building and raises churn.')}
        ${mbar('Compliance', m.compliance, 'var(--series-7)', 'Protects you from legal hurdles and diligence surprises.')}
        ${mbar('Reputation', m.reputation, 'var(--series-4)', 'How investors, press, and customers see you.')}
        <div class="row tiny muted" style="margin-top:6px"><span>Personal account: <b class="num">${$(S.bank.accounts.personal.balance)}</b></span>${S.personalDebt ? `<span>· Credit card debt: <b class="neg">${$(S.personalDebt)}</b></span>` : ''}</div>
      </div>
      <div class="card">
        <h3>🎛️ Levers</h3>
        <label class="field"><span>Price per paying ${A.billing === 'invoice' ? 'account' : 'user'} / month (typical ${$(A.price)})</span>
          <div class="row"><input type="number" min="${(A.price * 0.3).toFixed(2)}" max="${A.price * 4}" step="${A.price >= 100 ? 10 : 1}" value="${S.settings.price}" data-setting="price" style="max-width:140px"><span class="tiny muted">Higher price: fewer conversions, a bit more churn, better margins.</span></div></label>
        <label class="field"><span>Monthly ad budget (charged to company card)</span>
          <select data-setting="adBudget">${SG.AD_BUDGETS.map((v) => `<option value="${v}" ${v === S.settings.adBudget ? 'selected' : ''}>${v ? $(v) + ' / month' : 'No ads'}</option>`).join('')}</select></label>
        <label class="field"><span>Founder salary (paid from company to your personal account)</span>
          <select data-setting="founderSalary" ${SG.Bank.isOpen(S, 'operating') ? '' : 'disabled'}>${SG.SALARIES.map((v) => `<option value="${v}" ${v === S.settings.founderSalary ? 'selected' : ''}>${v ? $(v) + ' / month' : 'No salary (living on savings)'}</option>`).join('')}</select></label>
        <div class="tiny muted">Company burn next month: payroll ${$(SG.monthlyCosts(S).payroll + SG.monthlyCosts(S).founder)} · agents ${$(SG.monthlyCosts(S).agents)} · infra ${$(SG.monthlyCosts(S).infra)} · ads ${$(SG.monthlyCosts(S).ads)} · tools ${$(SG.monthlyCosts(S).tools + SG.monthlyCosts(S).subs)}</div>
      </div>
    </div>

    ${form.every((f) => f.done) ? '' : `<div class="card section"><h3>📋 Paperwork checklist</h3>${form.map((f) => `
      <div class="check ${f.done ? 'done' : ''}"><div class="box">${f.done ? '✓' : ''}</div><div class="body"><b>${f.name}</b><small>${f.desc} · <i>${f.cost}</i></small></div>
      ${f.done ? '' : `<button class="btn sm" data-act="formation" data-id="${f.id}">${f.id === 'bank' ? 'Go to PlayBank' : f.id === 'fund' ? 'Transfer' : 'Do it'}</button>`}</div>`).join('')}</div>`}

    <div class="section"><h2>🎯 This month's actions <span class="chip">${SG.focusLeft(S)} focus left</span></h2>
      <div class="grid actions">${SG.ACTIONS.filter((a) => a.id !== 'launch' || !S.company.launched).map((a) => {
        const st = SG.actionStatus(S, a.id);
        return `<button class="action ${a.id === 'launch' ? 'special' : ''}" data-act="action" data-id="${a.id}" ${st.ok ? '' : 'disabled'} title="${esc(a.desc)}">
          <span class="t">${a.icon} ${a.name}</span><span class="d">${a.desc}</span>
          <span class="c"><span>🎯 ${a.focus}</span><span>${a.energy > 0 ? '⚡ −' + a.energy : '⚡ +' + -a.energy}</span></span>
          ${st.ok ? '' : `<span class="why">${st.why}</span>`}</button>`;
      }).join('')}</div></div>

    <div class="card section"><h3>📰 Recent activity</h3>${S.log.slice(0, 8).map((l) => `<div class="tiny" style="padding:4px 0;border-bottom:1px solid #222733"><span class="muted">M${l.month}</span> ${esc(l.text)}</div>`).join('')}</div>`;
  }
  function mbar(name, v, color, hint) {
    return `<div class="mbar" title="${esc(hint)}"><span>${name}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${color}"></i></div><span class="v">${pct(v)}</span></div>`;
  }

  // ------------------------------------------------------------------ BANK
  function viewBank() {
    const B = SG.Bank, bank = S.bank, op = bank.accounts.operating, pe = bank.accounts.personal;
    const bills = bank.bills.filter((b) => b.status !== 'paid').sort((a, b) => a.dueMonth - b.dueMonth);
    const inv = bank.invoices.filter((i) => i.status === 'sent' || i.status === 'overdue');
    const pend = bank.pending.filter((p) => p.status === 'pending' || p.status === 'held');
    const subs = [...S.agents.map((id) => [`${SG.AGENTS[id].name} (${SG.AGENTS[id].role})`, 'AgentWorks', SG.AGENTS[id].cost]),
      ...(S.company.incorporated ? [['Software stack', 'Stacksmith Tools', 120]] : []), ...S.subs.map((x) => [x.name, x.vendor, x.cost]),
      ...(S.settings.adBudget ? [['Ad campaigns', 'Adwave Media', S.settings.adBudget]] : []),
      ...(S.company.launched ? [['Infrastructure (usage-based)', SG.arch(S).cogsVendor, SG.monthlyCosts(S).infra]] : [])];
    let txs = bank.transactions.slice().reverse();
    if (bankFilter !== 'all') txs = txs.filter((t) => t.accountId === bankFilter);
    txs = txs.slice(0, 80);
    const flows = B.monthFlows(S, S.month - 1, 'operating');
    const statusChip = (st) => ({ open: '<span class="status good">● Open</span>', pending: '<span class="status warn">▲ Under review</span>', info: '<span class="status bad">■ Info needed</span>', none: '<span class="status">Not opened</span>' }[st]);
    return `
    <div class="card bank-hero">
      <div class="row between"><div class="bank-logo">Play<span>Bank</span> <span class="tiny muted">Business &amp; Personal</span></div>
        <div class="row"><button class="btn primary" data-act="transfer">↗ New transfer</button><button class="btn" data-act="add-payee">＋ Add payee</button></div></div>
      <div class="disclaimer" style="margin-top:10px">🧪 <b>Simulation only.</b> PlayBank is a fictional bank inside a game. No real money moves, and no real accounts exist. Never type real banking details here.</div>
    </div>
    ${bank.notices.length ? `<div class="section">${bank.notices.slice(0, 4).map((n) => `<div class="notice ${n.type}">${n.read ? '' : '🔵 '}<span class="muted tiny">M${n.month}</span> ${esc(n.text)}</div>`).join('')}</div>` : ''}

    <div class="grid g2 section">
      <div class="card acct"><div class="row between"><b>👤 Personal Checking</b>${statusChip('open')}</div>
        <div class="bal">${$(pe.balance)}</div><div class="num">${esc(pe.number)}</div>
        <div class="tiny muted">Your own money. Rent and living costs (${$(SG.bg(S).living)}/mo) come out of here.</div></div>
      <div class="card acct ${op.status === 'open' ? '' : 'closed'}"><div class="row between"><b>🏢 ${esc(S.company.name)}: Business Operating</b>${statusChip(op.status)}</div>
        ${op.status === 'open' ? `<div class="bal">${$(op.balance)}</div><div class="num">${esc(op.number)}</div>
          <div class="tiny muted">Last month: in <span class="pos">${$(flows.in)}</span> · out <span class="neg">${$(flows.out)}</span></div>`
        : op.status === 'none' ? `<p class="muted">Banks need proof your company exists (registration certificate), who owns it, and ID for every major owner (KYC: “Know Your Customer”).</p>
          <button class="btn primary" data-act="bank-open" ${S.company.incorporated ? '' : 'disabled'}>Open business account</button>${S.company.incorporated ? '' : '<div class="tiny muted" style="margin-top:6px">Register the company first (HQ → Paperwork).</div>'}`
        : op.status === 'pending' ? `<p class="muted">Your application is with PlayBank's compliance team. A decision arrives at month-end.</p>`
        : `<p>PlayBank needs proof of business address and your expected transaction volume.</p><button class="btn primary" data-act="bank-info">Provide documents</button>`}
      </div>
    </div>

    <div class="grid g2 section">
      <div class="card"><h3>🧾 Bills to pay <span class="chip">${bills.length}</span></h3>
        ${bills.length ? `<table><tr><th>Payee</th><th>For</th><th>Due</th><th class="r">Amount</th><th></th></tr>${bills.map((b) => {
          const late = b.dueMonth <= S.month && b.status === 'open';
          return `<tr><td>${esc(b.payeeName)}</td><td>${esc(b.description)}${b.lateFees ? ` <span class="status bad">late fee ${$(b.lateFees)}</span>` : ''}</td><td>${late ? '<span class="status bad">■ This month</span>' : 'M' + b.dueMonth}</td><td class="r num">${$(b.amount)}</td>
            <td>${b.status === 'processing' ? '<span class="status warn">▲ Paying</span>' : `<button class="btn sm primary" data-act="pay-bill" data-id="${b.id}">Pay</button>`}</td></tr>`;
        }).join('')}</table>` : '<p class="muted">No open bills. 🎉</p>'}
        ${S.agents.includes('cfo') ? `<label class="row tiny" style="margin-top:8px"><input type="checkbox" data-setting="autopay" ${S.settings.autopay ? 'checked' : ''}> 📒 Let Ledger autopay bills on their due date</label>` : '<div class="tiny muted" style="margin-top:8px">Tip: the Ledger finance agent can autopay bills.</div>'}
      </div>
      <div class="card"><h3>📨 Invoices you've sent <span class="chip">${inv.length}</span></h3>
        ${inv.length ? `<table><tr><th>#</th><th>Customer</th><th>Due</th><th class="r">Amount</th><th></th></tr>${inv.map((i) => `<tr><td>${i.id}</td><td>${esc(i.customer)}</td><td>${i.status === 'overdue' ? '<span class="status bad">■ Overdue</span>' : 'M' + i.dueMonth}</td><td class="r num">${$(i.amount)}</td>
          <td><button class="btn sm" data-act="chase" data-id="${i.id}" ${i.lastChased === S.month ? 'disabled' : ''}>${i.lastChased === S.month ? 'Chased' : 'Chase'}</button></td></tr>`).join('')}</table>`
        : `<p class="muted">${SG.arch(S).billing === 'invoice' ? 'B2B customers are invoiced at month-end with net-30 terms. Expect some to pay late.' : 'Your revenue arrives via PayFlow card payouts, not invoices.'}</p>`}
      </div>
    </div>

    ${pend.length ? `<div class="card section"><h3>⏳ Pending &amp; on hold</h3><table><tr><th>Item</th><th>Status</th><th class="r">Amount</th><th></th></tr>${pend.map((p) => `<tr><td>${esc(p.description)}<div class="tiny muted">${esc(p.counterparty || '')}</div></td>
      <td>${p.status === 'held' ? `<span class="status bad">■ Held: ${esc(p.holdReason)}</span>` : `<span class="status warn">▲ Settles end of M${p.settleMonth}</span>`}</td><td class="r num ${p.amount < 0 ? 'neg' : 'pos'}">${$(p.amount)}</td>
      <td>${p.requiresDocs ? `<button class="btn sm primary" data-act="docs" data-id="${p.id}">Provide documents</button>` : ''}</td></tr>`).join('')}</table></div>` : ''}

    <div class="grid g2 section">
      <div class="card"><h3>💳 Company card</h3>
        <div class="row" style="align-items:flex-start;gap:16px">
          <div class="cardviz ${S.bank.card.frozen ? 'frozen' : ''}"><div class="row between"><b>PlayBank</b><span class="tiny">${S.bank.card.frozen ? '❄️ FROZEN' : 'DEBIT'}</span></div><div class="chipimg"></div>
            <div class="pan">•••• •••• •••• ${S.bank.card.last4}</div><div class="row between tiny"><span>${esc(S.company.name).toUpperCase()}</span><span>${op.status === 'open' ? '12/29' : 'PENDING'}</span></div></div>
          <div style="flex:1;min-width:180px"><button class="btn sm" data-act="card-freeze" ${op.status === 'open' ? '' : 'disabled'}>${S.bank.card.frozen ? '🔓 Unfreeze card' : '❄️ Freeze card'}</button>
            <p class="tiny muted">Freezing stops all card charges, including your agent subscriptions. Declined charges can pause services.</p></div>
        </div>
        <table style="margin-top:10px"><tr><th>Recurring charge</th><th>Merchant</th><th class="r">/mo</th></tr>${subs.length ? subs.map((x) => `<tr><td>${esc(x[0])}</td><td class="muted">${esc(x[1])}</td><td class="r num">${$(x[2])}</td></tr>`).join('') : '<tr><td colspan="3" class="muted">No recurring charges yet.</td></tr>'}
        ${subs.length ? `<tr><td colspan="2"><b>Total</b></td><td class="r num"><b>${$(subs.reduce((t, x) => t + x[2], 0))}</b></td></tr>` : ''}</table>
        ${op.status !== 'open' && S.agents.length ? '<div class="warnbox">You are paying business subscriptions with your <b>personal</b> card. Open a business account to keep finances separate.</div>' : ''}
      </div>
      <div class="card"><h3>📇 Payees</h3>
        <table><tr><th>Name</th><th>Category</th><th>Account</th><th></th></tr>${S.bank.payees.slice(0, 14).map((p) => `<tr><td>${esc(p.name)}${p.verified ? '' : ' <span class="status bad">unverified</span>'}</td><td class="muted">${esc(p.category)}</td><td class="muted num">${SG.Bank.mask(p.number)}</td>
          <td><button class="btn sm" data-act="transfer" data-payee="${p.id}">Pay</button></td></tr>`).join('')}</table>
        ${S.personalDebt > 0 ? `<div class="warnbox">💳 Personal credit card balance: <b>${$(S.personalDebt)}</b> at 18% APR. <button class="btn sm" data-act="pay-debt">Pay down from personal</button></div>` : ''}
      </div>
    </div>

    <div class="card section"><div class="row between"><h3>📑 Transactions</h3>
      <select data-act-change="bank-filter" style="max-width:220px"><option value="all" ${bankFilter === 'all' ? 'selected' : ''}>All accounts</option><option value="operating" ${bankFilter === 'operating' ? 'selected' : ''}>Business Operating</option><option value="personal" ${bankFilter === 'personal' ? 'selected' : ''}>Personal Checking</option></select></div>
      <table><tr><th>Month</th><th>Description</th><th>Category</th><th>Account</th><th class="r">Amount</th></tr>
      ${txs.map((t) => `<tr class="${t.status}"><td class="muted">M${t.month}</td><td>${esc(t.description)}${t.status === 'pending' ? ' <span class="status warn">pending</span>' : ''}${t.status === 'declined' ? ' <span class="status bad">declined</span>' : ''}<div class="tiny muted">${esc(t.counterparty)}</div></td><td class="muted">${esc(t.category)}</td>
        <td class="muted">${t.accountId === 'operating' ? 'Business' : 'Personal'}</td><td class="r num ${t.amount < 0 ? 'neg' : 'pos'}">${t.status === 'declined' ? $(t.attempted) : (t.amount > 0 ? '+' : '') + $(t.amount)}</td></tr>`).join('')}</table>
    </div>`;
  }

  // ------------------------------------------------------------------ TEAM
  function viewTeam() {
    const cap = SG.oversightCapacity(S), n = S.agents.length;
    const cf = S.company.cofounder;
    const paused = S.flags.pausedAgents || [];
    return `
    <div class="grid g2">
      <div class="card"><h3>🎛️ Agent oversight</h3>
        <p class="muted">You can safely supervise <b>${cap}</b> AI agents (founder 2${cf && cf.active ? ' + co-founder 2' : ''}${S.hires.length ? ` + ${S.hires.length} human${S.hires.length > 1 ? 's' : ''}` : ''}${S.flags.approvalGates ? ` + ${S.flags.approvalGates} approval gate${S.flags.approvalGates > 1 ? 's' : ''}` : ''}). Above that, agent incidents become much more likely.</p>
        ${SG.Charts.meter(n, Math.max(cap, n, 1), n > cap ? 'critical' : n === cap ? 'warning' : 'good', `${n} agents / ${cap} capacity · ${n > cap ? 'over capacity' : n === cap ? 'at capacity' : 'within capacity'}`)}
      </div>
      <div class="card"><h3>🤝 Co-founder</h3>${cf && cf.active
        ? `<p><b>${esc(cf.name)}</b> · ${SG.BACKGROUNDS[cf.bg].icon} ${SG.BACKGROUNDS[cf.bg].name} · ${S.capTable.cofounder.toFixed(1)}% equity ${cf.vesting ? '(vesting)' : '<span class="status bad">no vesting!</span>'}</p><p class="muted tiny">+1 focus per month, complementary skills, and better morale.</p>`
        : '<p class="muted">Solo for now. The “Network” action can surface a co-founder candidate.</p>'}</div>
    </div>
    <div class="section"><h2>🤖 AI agents <span class="chip">${$(S.agents.reduce((t, a) => t + SG.AGENTS[a].cost, 0))}/mo</span></h2>
      <div class="grid auto">${Object.entries(SG.AGENTS).map(([id, a]) => {
        const on = S.agents.includes(id);
        return `<div class="card agent ${on ? 'on' : ''}"><div class="head"><div class="ava">${a.icon}</div><div><b>${a.name}</b><div class="tiny muted">${a.role} · ${$(a.cost)}/mo</div></div></div>
          <div class="tiny">${a.desc}</div><div class="risk">⚠️ ${a.risk}</div>
          ${on && paused.includes(id) ? '<span class="status bad">■ Paused: payment declined</span>' : ''}
          <button class="btn sm ${on ? 'danger' : 'primary'}" data-act="${on ? 'agent-off' : 'agent-on'}" data-id="${id}">${on ? 'Unsubscribe' : 'Subscribe'}</button></div>`;
      }).join('')}</div></div>
    <div class="section"><h2>🧑‍🤝‍🧑 Humans <span class="chip">${$(Math.round(S.hires.reduce((t, h) => t + h.salary, 0) * 1.1))}/mo incl. taxes</span></h2>
      ${S.hires.length ? `<div class="card"><table><tr><th>Name</th><th>Role</th><th>Status</th><th class="r">Salary</th><th></th></tr>${S.hires.map((h) => `<tr><td>${esc(h.name)}</td><td>${SG.HIRES[h.role].icon} ${SG.HIRES[h.role].name}</td><td>${h.start > S.month ? '<span class="status warn">▲ Starts next month</span>' : '<span class="status good">● Active</span>'}</td><td class="r num">${$(h.salary)}</td>
        <td><button class="btn sm danger" data-act="fire" data-id="${h.id}">Let go</button></td></tr>`).join('')}</table></div>` : ''}
      <div class="grid auto" style="margin-top:12px">${Object.entries(SG.HIRES).map(([id, h]) => `<div class="card agent"><div class="head"><div class="ava">${h.icon}</div><div><b>${h.name}</b><div class="tiny muted">${$(h.salary)}/mo + 10% employer taxes</div></div></div>
        <div class="tiny">${h.desc}</div><div class="tiny muted">Adds +1 agent oversight capacity. $600 recruiting cost.</div>
        <button class="btn sm primary" data-act="hire" data-id="${id}">Hire</button></div>`).join('')}</div></div>`;
  }

  // ------------------------------------------------------------------ FUNDRAISE
  function viewFundraise() {
    const c = S.capTable;
    const parts = [{ name: `${S.founder.name} (you)`, value: c.founder, color: 'var(--series-1)' }];
    if (c.cofounder > 0) parts.push({ name: 'Co-founder', value: c.cofounder, color: 'var(--series-2)' });
    const invTotal = c.investors.reduce((t, i) => t + i.pct, 0);
    if (invTotal > 0) parts.push({ name: 'Investors & others', value: invTotal, color: 'var(--series-3)' });
    if (c.pool > 0) parts.push({ name: 'Option pool / treasury', value: c.pool, color: 'var(--series-4)' });
    const val = SG.valuation(S);
    return `
    <div class="grid g3">
      <div class="card kpi hero"><div class="lbl">Estimated valuation</div><div class="val">${val ? compact(val) : '—'}</div><div class="sub">${S.rounds.length ? 'Max of last post-money and revenue multiple' : 'No priced signal yet'}</div></div>
      <div class="card kpi hero"><div class="lbl">Your stake</div><div class="val">${c.founder.toFixed(1)}%</div><div class="sub">≈ ${compact(SG.founderStakeValue(S))} on paper</div></div>
      <div class="card kpi hero"><div class="lbl">Total raised</div><div class="val">${compact(S.rounds.reduce((t, r) => t + r.amount, 0))}</div><div class="sub">${S.rounds.length} round${S.rounds.length === 1 ? '' : 's'}</div></div>
    </div>
    <div class="card section"><h3>🥧 Cap table</h3>${SG.Charts.segments(parts)}
      <table><tr><th>Holder</th><th class="r">Ownership</th></tr>
      <tr><td><span class="swatch" style="background:var(--series-1)"></span>${esc(S.founder.name)} (you)</td><td class="r num">${c.founder.toFixed(2)}%</td></tr>
      ${c.cofounder > 0 ? `<tr><td><span class="swatch" style="background:var(--series-2)"></span>${esc(S.company.cofounder ? S.company.cofounder.name : 'Co-founder')}</td><td class="r num">${c.cofounder.toFixed(2)}%</td></tr>` : ''}
      ${c.investors.map((i) => `<tr><td><span class="swatch" style="background:var(--series-3)"></span>${esc(i.name)}</td><td class="r num">${i.pct.toFixed(2)}%</td></tr>`).join('')}
      ${c.pool > 0 ? `<tr><td><span class="swatch" style="background:var(--series-4)"></span>Option pool / treasury</td><td class="r num">${c.pool.toFixed(2)}%</td></tr>` : ''}</table></div>

    <div class="section"><h2>✍️ Open offers</h2>${S.offers.length ? S.offers.map((o) => {
      const t = SG.offerTerms(S, o);
      return `<div class="card" style="margin-bottom:10px"><div class="row between"><h3>${esc(o.investor)} <span class="chip">${SG.tierName(o.tier)}</span></h3><span class="status warn">▲ Expires end of M${o.expires}</span></div>
        <dl class="kv"><dt>Investment</dt><dd>${$(o.amount)}</dd><dt>Instrument</dt><dd>${o.instrument === 'SAFE' ? 'SAFE (converts to equity later)' : 'Priced equity round'}</dd>
        <dt>${o.instrument === 'SAFE' ? 'Valuation cap (post)' : 'Pre-money valuation'}</dt><dd>${$(o.valuation)}</dd><dt>Post-money</dt><dd>${$(t.postMoney)}</dd>
        <dt>Dilution</dt><dd>${(t.dilution * 100).toFixed(1)}%${o.pool ? ` + option pool top-up to ${(o.pool * 100).toFixed(0)}% (dilutes existing holders)` : ''}</dd>
        <dt>Other terms</dt><dd>1x non-participating liquidation preference${o.boardSeat ? ', 1 board seat' : ''}, pro-rata rights</dd></dl>
        <div class="row" style="margin-top:12px"><button class="btn good" data-act="offer-accept" data-id="${o.id}">Accept &amp; sign</button><button class="btn" data-act="offer-negotiate" data-id="${o.id}" ${o.negotiated ? 'disabled' : ''}>Negotiate (+20%?)</button><button class="btn danger" data-act="offer-decline" data-id="${o.id}">Decline</button></div></div>`;
    }).join('') : `<p class="muted">No offers yet. Use <b>🎤 Pitch investors</b> (HQ actions). Most pitches end in a polite no; each one builds momentum (+${Math.round(S.momentum * 100)}% now).</p>`}
      <button class="btn primary" data-act="action" data-id="pitch" ${SG.actionStatus(S, 'pitch').ok ? '' : 'disabled'}>🎤 Pitch investors (1 focus)</button> <span class="tiny muted">${SG.actionStatus(S, 'pitch').ok ? '' : SG.actionStatus(S, 'pitch').why}</span></div>

    <div class="card section"><h3>🪜 The investor ladder</h3><table><tr><th>Stage</th><th>Typical</th><th>Status</th></tr>
      ${['ff', 'angel', 'seed', 'seriesA'].map((t) => { const T = SG.INVESTOR_TIERS[t], e = SG.tierEligible(S, t); return `<tr><td><b>${T.name}</b><div class="tiny muted">${T.instrument}</div></td><td class="num">${compact(T.amount[0])}–${compact(T.amount[1])} at ${compact(T.valuation[0])}–${compact(T.valuation[1])}</td><td>${e.ok ? '<span class="status good">● Pitchable now</span>' : `<span class="tiny muted">${esc(e.why)}</span>`}</td></tr>`; }).join('')}
      <tr><td><b>Accelerator</b><div class="tiny muted">SAFE</div></td><td>$125k for 7%</td><td class="tiny muted">${S.flags.accelerator ? 'Joined ✓' : S.flags.accelInvited ? 'Invitation handled' : 'Invitations arrive once you show progress'}</td></tr></table>
      <p class="tiny muted">Due diligence checks IP assignment, founder vesting, clean books, and compliance. Fix them before you pitch.</p></div>
    ${S.rounds.length ? `<div class="card section"><h3>📚 Round history</h3><table><tr><th>Month</th><th>Round</th><th>Investor</th><th class="r">Amount</th><th class="r">Post-money</th><th class="r">Dilution</th></tr>${S.rounds.map((r) => `<tr><td>M${r.month}</td><td>${SG.tierName(r.tier)}</td><td>${esc(r.investor)}</td><td class="r num">${$(r.amount)}</td><td class="r num">${compact(r.postMoney)}</td><td class="r num">${(r.dilution * 100).toFixed(1)}%</td></tr>`).join('')}</table></div>` : ''}`;
  }

  // ------------------------------------------------------------------ CODEX & LOG
  function viewCodex() {
    const all = Object.entries(SG.LESSONS);
    return `
    <div class="card"><h3>🗺️ How a startup actually unfolds (the game's flow)</h3>
      <div class="flow">
        <div><b>1 · 💡 Spark</b>Pick a problem. Talk to customers until product-market fit reaches 25. Don't build yet.</div>
        <div><b>2 · 📋 Paperwork</b>Register the company, open a business account (KYC), move founder capital in, and sign vesting and IP agreements.</div>
        <div><b>3 · 🛠️ Build</b>Ship an MVP with your own hands, AI agents, or hires. Build a waitlist at the same time.</div>
        <div><b>4 · 🚀 Launch</b>Go live, collect revenue (card payouts or invoices), and survive launch-day chaos.</div>
        <div><b>5 · 📈 Traction</b>Grow to $10k MRR. Tune price, churn, and ads. Raise angels or seed if it accelerates you.</div>
        <div><b>6 · 🏙️ Scale</b>Win by closing a Series A, staying profitable (6 months at $40k+ MRR), or getting acquired.</div>
      </div>
      <p class="tiny muted">Every month: spend focus on actions → End month → read your investor update → face hurdles. Lose if cash stays negative for a month, you burn out three times, or you reach month ${SG.MAX_MONTHS} without breaking out.</p></div>
    <div class="section"><h2>📘 Founder lessons <span class="chip">${S.lessons.length}/${all.length}</span></h2>
      <div class="grid auto">${all.map(([id, l]) => S.lessons.includes(id)
        ? `<div class="card lesson" style="margin:0"><div class="k">Lesson</div><b>${l.title}</b><div class="tiny" style="margin-top:4px">${l.text}</div></div>`
        : '<div class="card" style="opacity:.45"><div class="tiny muted">🔒 Locked lesson</div><b>???</b><div class="tiny muted">Unlocked by living through the right hurdle.</div></div>').join('')}</div></div>
    <div class="section"><h2>🏅 Achievements <span class="chip">${S.achievements.length}/${Object.keys(SG.ACHIEVEMENTS).length}</span></h2>
      <div class="grid auto">${Object.entries(SG.ACHIEVEMENTS).map(([id, a]) => `<div class="card" style="${S.achievements.includes(id) ? '' : 'opacity:.4'}"><div style="font-size:26px">${S.achievements.includes(id) ? a.icon : '🔒'}</div><b>${a.name}</b><div class="tiny muted">${a.desc}</div></div>`).join('')}</div></div>`;
  }
  function viewLog() {
    let last = null, out = '';
    for (const l of S.log) {
      if (l.month !== last) { out += `<h3 style="margin-top:14px">${SG.monthLabel(Math.min(l.month, SG.MAX_MONTHS))} (Month ${l.month})</h3>`; last = l.month; }
      out += `<div class="tiny" style="padding:5px 0;border-bottom:1px solid #222733">${esc(l.text)}</div>`;
    }
    return `<div class="card"><h2>📜 Company journal</h2>${out}</div>`;
  }

  // ------------------------------------------------------------------ ADVISOR
  function renderAdvisor() {
    const tips = SG.Advisor.tips(S);
    const icon = { urgent: '🚨', warn: '⚠️', tip: '💡', good: '✅' };
    el('advisor').innerHTML = `
      <div class="adv-head"><div class="ava">🤖</div><div style="flex:1"><b>AI Co-founder</b><div class="tiny muted">Reads your whole company</div></div><button class="btn sm ghost" data-act="settings" title="Settings">⚙️</button></div>
      <div class="adv-tips">${tips.map((t) => `<button class="tip ${t.level}" ${t.tab ? `data-act="tab" data-id="${t.tab}"` : ''}><span class="i">${icon[t.level]}</span><span>${esc(t.text)}</span></button>`).join('')}</div>
      <div class="chat" id="chat" aria-live="polite">${chat.length ? chat.map((m) => `<div class="msg ${m.role}">${md(m.content)}</div>`).join('') : `<div class="msg assistant">Hey ${esc(S.founder.name)} 👋 I'm your AI co-founder. Ask me anything: runway, pricing, fundraising, what to do next, or how to handle a hurdle.</div>`}${busy ? '<div class="msg assistant thinking">Thinking…</div>' : ''}</div>
      <div class="chips">${['What should I do next?', 'How is my runway?', 'Should I raise money?', 'How should I price?', 'Explain PlayBank'].map((q) => `<button data-act="ask" data-q="${esc(q)}">${q}</button>`).join('')}</div>
      <form class="adv-input" data-form="ask"><input type="text" name="q" placeholder="Ask your co-founder…" autocomplete="off" maxlength="600"><button class="btn primary" type="submit" ${busy ? 'disabled' : ''}>Send</button></form>`;
    const c = el('chat'); c.scrollTop = c.scrollHeight;
  }

  async function ask(q) {
    q = String(q || '').trim();
    if (!q || busy) return;
    chat.push({ role: 'user', content: q });
    chat.push({ role: 'assistant', content: SG.Advisor.reply(S, q) });
    renderAdvisor(); save();
  }

  // ------------------------------------------------------------------ EVENTS & REPORTS
  function drain() {
    if (S.gameOver) { render(); return showGameOver(); }
    const ev = SG.currentEvent(S);
    if (!ev) { closeModal(); render(); return; }
    showEvent(ev);
  }
  function showEvent(ev) {
    render();
    openModal(`<div class="big-icon">${ev.icon}</div><div class="tiny muted">HURDLE · Month ${S.month}</div><h2>${esc(ev.title)}</h2><p>${esc(ev.text)}</p>
      <div id="ev-advice"></div>
      <div class="choices">${ev.choices.map((c) => `<button class="btn" data-act="choose" data-i="${c.i}">${esc(c.label)}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn sm ghost" data-act="ev-advice">🤖 Ask your AI co-founder</button></div>`, { dismissable: false });
  }
  async function eventAdvice() {
    const ev = SG.currentEvent(S);
    const box = el('ev-advice');
    if (!ev || !box) return;
    box.innerHTML = `<div class="advice">🤖 ${md(ev.advice)}</div>`;
  }
  function choose(i) {
    const res = SG.resolveEvent(S, Number(i));
    if (!res) return;
    render();
    openModal(`<div class="big-icon">${res.icon}</div><h2>${esc(res.title)}</h2><p>${esc(res.result)}</p>
      ${res.lesson ? `<div class="lesson"><div class="k">📘 Founder lesson unlocked</div><b>${esc(res.lesson.title)}</b><div class="tiny" style="margin-top:4px">${esc(res.lesson.text)}</div></div>` : ''}
      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn primary" data-act="ev-continue">Continue</button></div>`, { dismissable: false });
  }

  function showReport(r) {
    const A = SG.arch(S);
    const cats = Object.entries(r.flows.byCat).filter(([k]) => !['Transfer'].includes(k)).sort((a, b) => a[1] - b[1]);
    const runway = r.runway == null ? '∞' : r.runway.toFixed(1) + ' mo';
    openModal(`<div class="tiny muted">📬 MONTHLY INVESTOR UPDATE</div><h2>${esc(S.company.name)} · ${SG.monthLabel(r.month)}</h2>
      <div class="grid g3" style="margin-top:12px">
        <div class="card kpi"><div class="lbl">Revenue (MRR)</div><div class="val">${$(r.mrr)}</div><div class="sub ${r.mrrDelta >= 0 ? 'pos' : 'neg'}">${r.mrrDelta >= 0 ? '▲' : '▼'} ${$(Math.abs(r.mrrDelta))} vs last month</div></div>
        <div class="card kpi"><div class="lbl">Net burn</div><div class="val ${r.burn > 0 ? 'neg' : 'pos'}">${r.burn > 0 ? $(r.burn) : '+' + $(-r.burn)}</div><div class="sub">${r.burn > 0 ? 'cash out > cash in' : 'cash-flow positive!'}</div></div>
        <div class="card kpi"><div class="lbl">Cash · Runway</div><div class="val">${compact(r.cash)}</div><div class="sub">Runway ${runway}</div></div>
      </div>
      ${S.company.launched ? `<p class="tiny muted" style="margin-top:10px">${A.billing === 'invoice' ? 'Accounts' : 'Users'}: <b>${r.users.toLocaleString()}</b> (${r.usersDelta >= 0 ? '+' : ''}${r.usersDelta.toLocaleString()}) · new ${r.newUsers.toLocaleString()}${r.sources ? ` (organic ${r.sources.organic}, brand ${r.sources.brand}, ads ${r.sources.paid}, sales ${r.sources.sales})` : ''} · churned ${r.churned.toLocaleString()} (${((r.churnRate || 0) * 100).toFixed(1)}%)${r.saturation != null && r.saturation < 0.7 ? ` · market getting saturated (${Math.round(r.saturation * 100)}% growth efficiency)` : ''}</p>` : ''}
      ${r.highlights.length ? `<div class="okbox">${r.highlights.map(esc).join('<br>')}</div>` : ''}
      ${r.warnings.length ? `<div class="warnbox">${r.warnings.map((w) => '⚠️ ' + esc(w)).join('<br>')}</div>` : ''}
      <details style="margin-top:12px"><summary class="muted">Business account cash flow by category</summary>
        <table>${cats.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r num ${v < 0 ? 'neg' : 'pos'}">${(v > 0 ? '+' : '') + $(v)}</td></tr>`).join('') || '<tr><td class="muted">No business account activity.</td></tr>'}</table></details>
      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn primary" data-act="report-continue">${S.eventQueue.length ? `Continue: ${S.eventQueue.length} event${S.eventQueue.length > 1 ? 's' : ''} ahead →` : `Start ${SG.monthLabel(Math.min(S.month, SG.MAX_MONTHS))} →`}</button></div>`, { wide: true, dismissable: false });
  }

  function showGameOver() {
    const g = S.gameOver;
    openModal(`<div class="big-icon">${g.icon}</div><div class="tiny muted">${g.win ? '🏆 YOU WON' : 'GAME OVER'} · Month ${g.month}</div><h2>${esc(g.title)}</h2><p>${esc(g.text)}</p>
      <dl class="kv" style="margin-top:12px"><dt>Company</dt><dd>${esc(S.company.name)} (${SG.arch(S).name})</dd><dt>Peak MRR</dt><dd>${$(S.stats.peakMrr)}</dd>
        <dt>Your final stake</dt><dd>${S.capTable.founder.toFixed(1)}%${g.stakeValue ? ` ≈ ${$(g.stakeValue)}` : ''}</dd><dt>Hurdles survived</dt><dd>${S.stats.hurdles}</dd>
        <dt>Lessons learned</dt><dd>${S.lessons.length}/${Object.keys(SG.LESSONS).length}</dd><dt>Achievements</dt><dd>${S.achievements.map((a) => SG.ACHIEVEMENTS[a].icon).join(' ') || '—'}</dd>
        <dt>Founder level</dt><dd>${SG.level(S).level} · ${SG.level(S).title}</dd><dt><b>Score</b></dt><dd><b>${g.score.toLocaleString()}</b></dd></dl>
      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn" data-act="modal-close">Look around</button><button class="btn primary" data-act="new-game">Start a new startup</button></div>`);
  }

  // ------------------------------------------------------------------ BANK FLOWS (modals)
  function openAccountWizard(step) {
    step = step || 1;
    const owners = [[S.founder.name, S.capTable.founder], ...(S.company.cofounder ? [[S.company.cofounder.name, S.capTable.cofounder]] : [])].filter((o) => o[1] >= 25);
    const steps = `<div class="steps">${[1, 2, 3].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
    if (step === 1) openModal(`${steps}<h2>🏦 Open a business account</h2><p class="muted">Step 1 of 3 · Business details</p>
      <dl class="kv"><dt>Legal name</dt><dd>${esc(S.company.name)}</dd><dt>Registration no.</dt><dd>REG-${String(S.seed).slice(-6).padStart(6, '0')}</dd><dt>Industry</dt><dd>${SG.arch(S).name}</dd><dt>Registered</dt><dd>${S.company.incorporated ? '✅ Yes' : '❌ Not yet'}</dd></dl>
      <label class="field"><span>Expected monthly transaction volume</span><select><option>Under $10,000</option><option>$10,000 – $100,000</option><option>Over $100,000</option></select></label>
      <label class="field"><span>Purpose of account</span><select><option>Operating expenses and customer revenue</option><option>Holding investor funds</option></select></label>
      <div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="wiz" data-step="2">Next →</button></div>`);
    if (step === 2) openModal(`${steps}<h2>🪪 Beneficial owners</h2><p class="muted">Step 2 of 3 · Banks must verify everyone who owns 25% or more (anti-money-laundering rules).</p>
      <table><tr><th>Owner</th><th class="r">Ownership</th><th>ID check</th></tr>${owners.map((o) => `<tr><td>${esc(o[0])}</td><td class="r">${o[1].toFixed(1)}%</td><td><span class="status good">● Verified (simulated)</span></td></tr>`).join('')}</table>
      <p class="tiny muted">In real life this is a photo of your ID plus a selfie video. Here it's simulated, so please don't upload anything real.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-act="wiz" data-step="1">← Back</button><button class="btn primary" data-act="wiz" data-step="3">Next →</button></div>`);
    if (step === 3) openModal(`${steps}<h2>📎 Documents</h2><p class="muted">Step 3 of 3</p>
      <div class="check done"><div class="box">✓</div><div class="body"><b>Certificate of registration</b><small>From the Business Registry Office</small></div></div>
      <div class="check done"><div class="box">✓</div><div class="body"><b>Founder identification</b><small>Simulated KYC check passed</small></div></div>
      <div class="check done"><div class="box">✓</div><div class="body"><b>Ownership structure</b><small>Generated from your cap table</small></div></div>
      <div class="warnbox">Review usually finishes by month-end. Sometimes compliance asks for more information, which is normal, so be ready.</div>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="wiz" data-step="2">← Back</button><button class="btn primary" data-act="wiz-submit">Submit application</button></div>`);
  }

  let tx = null; // transfer draft
  function openTransfer(prefill) {
    const B = SG.Bank;
    tx = Object.assign({ from: B.isOpen(S, 'operating') ? 'operating' : 'personal', toType: 'payee', to: '', amount: '', memo: '', speed: 'standard', billId: null }, prefill || {});
    if (!tx.to) tx.to = tx.toType === 'own' ? (tx.from === 'personal' ? 'operating' : 'personal') : (S.bank.payees[0] && S.bank.payees[0].id);
    transferForm();
  }
  function transferForm(errors) {
    const accts = Object.values(S.bank.accounts).filter((a) => a.status === 'open');
    const bill = tx.billId ? S.bank.bills.find((b) => b.id === tx.billId) : null;
    openModal(`<div class="steps"><i class="on"></i><i></i><i></i><i></i></div><h2>↗ New transfer</h2>${bill ? `<p class="muted">Paying bill: <b>${esc(bill.payeeName)}</b>, ${esc(bill.description)}</p>` : ''}
      <form data-form="transfer">
        <label class="field"><span>From</span><select name="from">${accts.map((a) => `<option value="${a.id}" ${tx.from === a.id ? 'selected' : ''}>${a.name}: ${$(a.balance)} available</option>`).join('')}</select></label>
        <div class="row"><label class="row tiny"><input type="radio" name="toType" value="payee" ${tx.toType === 'payee' ? 'checked' : ''}> Pay someone</label><label class="row tiny"><input type="radio" name="toType" value="own" ${tx.toType === 'own' ? 'checked' : ''}> Between my accounts</label></div>
        <label class="field"><span>To</span>${tx.toType === 'own'
          ? `<select name="to">${Object.values(S.bank.accounts).map((a) => `<option value="${a.id}" ${tx.to === a.id ? 'selected' : ''} ${a.status === 'open' ? '' : 'disabled'}>${a.name}${a.status === 'open' ? '' : ' (not open)'}</option>`).join('')}</select>`
          : `<select name="to">${S.bank.payees.map((p) => `<option value="${p.id}" ${tx.to === p.id ? 'selected' : ''}>${esc(p.name)} · ${esc(p.category)} · ${SG.Bank.mask(p.number)}</option>`).join('')}</select>`}</label>
        <div class="grid g2"><label class="field"><span>Amount (USD)</span><input type="number" name="amount" min="0.01" step="0.01" value="${tx.amount}" placeholder="0.00" required></label>
          <label class="field"><span>Reference / memo</span><input type="text" name="memo" maxlength="60" value="${esc(tx.memo)}" placeholder="${bill ? 'Invoice reference' : 'e.g. Founder capital'}"></label></div>
        ${tx.toType === 'payee' ? `<label class="field"><span>Speed</span><select name="speed"><option value="standard" ${tx.speed === 'standard' ? 'selected' : ''}>Standard transfer: free, settles by month-end</option><option value="wire" ${tx.speed === 'wire' ? 'selected' : ''}>Wire: $25 fee, arrives today</option></select></label>` : '<p class="tiny muted">Transfers between your own PlayBank accounts are instant and free.</p>'}
        ${errors ? `<div class="errbox">${errors.map(esc).join('<br>')}</div>` : ''}
        <div class="row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Review →</button></div>
      </form>`, {
      onMount: (m) => m.querySelectorAll('input[name=toType]').forEach((r) => r.addEventListener('change', () => { readTransfer(m); tx.to = tx.toType === 'own' ? (tx.from === 'personal' ? 'operating' : 'personal') : S.bank.payees[0].id; transferForm(); })),
    });
  }
  function readTransfer(form) {
    const f = form.querySelector('form') || form;
    const v = (n) => { const x = f.querySelector(`[name=${n}]`); return x ? x.value : undefined; };
    const tt = f.querySelector('input[name=toType]:checked');
    tx.from = v('from') || tx.from; tx.toType = tt ? tt.value : tx.toType; tx.to = v('to') || tx.to; tx.amount = v('amount'); tx.memo = v('memo') || ''; tx.speed = v('speed') || 'standard';
  }
  function transferReview() {
    const rv = SG.Bank.reviewTransfer(S, tx);
    if (!rv.ok) return transferForm(rv.errors);
    const needVerify = rv.warnings.some((w) => w.startsWith('First large payment'));
    openModal(`<div class="steps"><i class="on"></i><i class="on"></i><i></i><i></i></div><h2>Review transfer</h2>
      <dl class="kv"><dt>From</dt><dd>${esc(rv.fromLabel)}</dd><dt>To</dt><dd>${esc(rv.toLabel)}</dd><dt>Amount</dt><dd>${$(rv.amount)}</dd>${rv.fee ? `<dt>Fee</dt><dd>${$(rv.fee)}</dd>` : ''}<dt>Arrives</dt><dd>${rv.arrival}</dd>${rv.memo ? `<dt>Reference</dt><dd>${esc(rv.memo)}</dd>` : ''}</dl>
      ${rv.warnings.map((w) => `<div class="warnbox">⚠️ ${esc(w)}</div>`).join('')}
      ${needVerify ? '<label class="row tiny" style="margin-top:10px"><input type="checkbox" id="verify-ok"> I confirmed these account details with the payee using contact info I already trusted.</label>' : ''}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="tx-back">← Edit</button><button class="btn primary" data-act="tx-confirm" data-verify="${needVerify ? 1 : 0}">${rv.needsOtp ? 'Confirm &amp; send code' : 'Confirm transfer'}</button></div>`, { dismissable: true });
  }
  function transferOtp(err, triesLeft) {
    openModal(`<div class="steps"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div><h2>🔐 Enter your one-time code</h2>
      <p class="muted">We sent a 6-digit code to your phone (see the message at the bottom-right of your screen). Never share it, not even with someone claiming to be from PlayBank.</p>
      <form data-form="otp"><input class="otp" type="text" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••" required>
      ${err ? `<div class="errbox">${esc(err)}${triesLeft != null ? ` ${triesLeft} attempt${triesLeft === 1 ? '' : 's'} left.` : ''}</div>` : ''}
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Verify &amp; send</button></div></form>`, { dismissable: true });
  }
  function transferExecute() {
    const res = SG.Bank.executeTransfer(S, tx);
    if (!res.ok) return transferForm([res.msg]);
    phone(`PlayBank: ${tx.toType === 'own' ? 'Transfer' : 'Payment'} of ${$(Number(tx.amount))} ${tx.speed === 'wire' ? 'sent' : 'scheduled'}. Ref ${res.ref}.`);
    updateAfterBank();
    openModal(`<div class="steps"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></div><div class="big-icon">✅</div><h2>Done</h2><p>${esc(res.msg)}</p><p class="tiny muted">Reference: ${res.ref}</p>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-act="transfer">Make another</button><button class="btn primary" data-act="modal-close">Close</button></div>`);
    tx = null;
  }
  function updateAfterBank() { SG.updateStage(S, null); render(); }

  function addPayeeModal() {
    openModal(`<h2>＋ Add a payee</h2><p class="muted">A contractor, supplier, or anyone you need to pay.</p>
      <form data-form="payee"><label class="field"><span>Payee name</span><input type="text" name="name" maxlength="50" required placeholder="e.g. Jordan (freelance designer)"></label>
      <label class="field"><span>Category</span><select name="category">${['Contractor', 'Software', 'Marketing', 'Legal', 'Inventory', 'Office', 'Other'].map((c) => `<option>${c}</option>`).join('')}</select></label>
      <div class="warnbox">🧪 PlayBank generates a <b>fictional</b> account number for you. Never enter real bank details in this game.</div>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary" type="submit">Add payee</button></div></form>`);
  }

  // ------------------------------------------------------------------ settings
  function settingsModal() {
    openModal(`<h2>⚙️ Settings</h2>
      <h3 style="margin-top:18px">🎮 Game</h3>
      <div class="row"><button class="btn" data-act="howto">How to play</button><button class="btn" data-act="clear-chat">Clear chat</button><button class="btn danger" data-act="shutdown" ${S && !S.gameOver ? '' : 'disabled'}>Shut down company</button><button class="btn danger" data-act="new-game">New game</button></div>
      <p class="tiny muted" style="margin-top:12px">Progress autosaves in this browser. Seed: ${S ? S.seed : '-'}</p>`);
  }
  function howTo() {
    openModal(`<h2>🎮 How to play Founder Mode</h2>
      <div class="flow"><div><b>🎯 Focus</b>You get ~3 focus points a month (+1 with a co-founder). Each action costs focus and energy.</div>
      <div><b>⚡ Energy</b>Hard work drains it and Rest restores it. Burn out three times and the game ends.</div>
      <div><b>🏦 PlayBank</b>Real-feeling mock banking: personal vs business accounts, KYC, transfers with one-time codes, bills, invoices, holds, and fraud.</div>
      <div><b>🤖 Agents</b>Cheap AI teammates with real leverage. They need human oversight or they cause incidents.</div>
      <div><b>🔥 Hurdles</b>Every month can bring a realistic crisis. Each one teaches a founder lesson.</div>
      <div><b>🏆 Win</b>Close a Series A, stay profitable (6 months at $40k+ MRR), or get acquired before month ${SG.MAX_MONTHS}.</div></div>
      <p class="muted">Monthly loop: spend focus → tune levers (price, ads, salary) → pay bills in PlayBank → <b>End month</b> → read the investor update → handle hurdles.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="modal-close">Got it</button></div>`, { wide: true });
  }

  // ------------------------------------------------------------------ onboarding
  const ob = { step: 0, name: '', bg: 'engineer', idea: '', arch: null, company: '', review: '' };
  function onboarding() {
    const steps = `<div class="steps">${[0, 1, 2, 3].map((i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
    if (ob.step === 0) return openModal(`${steps}<div class="big-icon">🚀</div><h2>Welcome to Founder Mode</h2>
      <p>Build <b>any startup you can dream of</b>, from first customer interview to Series A, in a realistic mock world. You get fake money, a fake bank, real decisions, and real lessons.</p>
      <div class="flow">${SG.STAGES.map((s, i) => `<div><b>${i + 1} · ${s.icon} ${s.name}</b>${s.goal}</div>`).join('')}</div>
      <p class="muted tiny">You start with your personal savings in PlayBank, a simulated bank where no real money is involved. An AI co-founder coaches you throughout.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn primary lg" data-act="ob-next">Let's build →</button></div>`, { dismissable: false, wide: true });
    if (ob.step === 1) return openModal(`${steps}<h2>👤 Who are you?</h2>
      <label class="field"><span>Your founder name</span><input type="text" id="ob-name" maxlength="30" value="${esc(ob.name)}" placeholder="e.g. Sam"></label>
      <p class="muted tiny">Your background sets your starting savings, monthly living costs, and the skills you're good at.</p>
      <div class="pickgrid">${Object.entries(SG.BACKGROUNDS).map(([id, b]) => `<button class="pick" aria-pressed="${ob.bg === id}" data-act="ob-bg" data-id="${id}"><div class="t">${b.icon} ${b.name}</div><div class="d">${b.blurb}</div><div class="d" style="margin-top:4px">💰 ${$(b.savings)} savings · 🏠 ${$(b.living)}/mo</div></button>`).join('')}</div>
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="ob-back">← Back</button><button class="btn primary" data-act="ob-next">Next →</button></div>`, { dismissable: false, wide: true });
    if (ob.step === 2) return openModal(`${steps}<h2>💡 What's your dream startup?</h2>
      <label class="field"><span>Describe it in a sentence or two. Anything goes.</span><textarea id="ob-idea" maxlength="400" placeholder="e.g. An app that matches dog owners for weekend pet-sitting swaps">${esc(ob.idea)}</textarea></label>
      <div class="row"><button class="btn" data-act="ob-analyze">🤖 Analyse my idea</button><span class="tiny muted">Instant feedback on your idea</span></div>
      ${ob.review ? `<div class="advice md">${md(ob.review)}</div>` : ''}
      <p class="muted tiny" style="margin-top:12px">Pick the business model that fits best. It sets prices, churn, sales cycles, regulation, and costs.</p>
      <div class="pickgrid">${Object.entries(SG.ARCHETYPES).map(([id, a]) => `<button class="pick" aria-pressed="${ob.arch === id}" data-act="ob-arch" data-id="${id}"><div class="t">${a.icon} ${a.name}</div><div class="d">${a.blurb}</div></button>`).join('')}</div>
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="ob-back">← Back</button><button class="btn primary" data-act="ob-next">Next →</button></div>`, { dismissable: false, wide: true });
    if (ob.step === 3) return openModal(`${steps}<h2>🏷️ Name your company</h2>
      <label class="field"><span>Company name</span><input type="text" id="ob-company" maxlength="40" value="${esc(ob.company)}" placeholder="e.g. Pawswap"></label>
      <div class="row"><button class="btn sm" data-act="ob-suggest">✨ Suggest names</button><span id="ob-sugg" class="row"></span></div>
      <dl class="kv" style="margin-top:14px"><dt>Founder</dt><dd>${esc(ob.name || 'Founder')} · ${SG.BACKGROUNDS[ob.bg].icon} ${SG.BACKGROUNDS[ob.bg].name}</dd><dt>Idea</dt><dd>${esc(ob.idea || '—')}</dd><dt>Model</dt><dd>${SG.ARCHETYPES[ob.arch || 'b2b_saas'].icon} ${SG.ARCHETYPES[ob.arch || 'b2b_saas'].name}</dd><dt>Starting cash</dt><dd>${$(SG.BACKGROUNDS[ob.bg].savings)} in your personal PlayBank account</dd></dl>
      <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn" data-act="ob-back">← Back</button><button class="btn primary lg" data-act="ob-start">Quit my job &amp; start 🚀</button></div>`, { dismissable: false, wide: true });
  }
  function obRead() {
    const n = el('ob-name'); if (n) ob.name = n.value.trim();
    const i = el('ob-idea'); if (i) ob.idea = i.value.trim();
    const c = el('ob-company'); if (c) ob.company = c.value.trim();
  }
  function suggestNames() {
    const words = (ob.idea.match(/[a-zA-Z]{4,}/g) || ['nova', 'spark']).map((w) => w.toLowerCase()).filter((w) => !['that', 'with', 'from', 'your', 'their', 'which', 'helps', 'about', 'people', 'using'].includes(w));
    const w = words.length ? words : ['nova'];
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    const sfx = ['ly', 'ify', 'hub', 'io', 'labs', 'base', 'loop', 'kit'];
    const out = new Set();
    for (let k = 0; out.size < 4 && k < 20; k++) {
      const a = w[Math.floor(Math.random() * w.length)], b = sfx[Math.floor(Math.random() * sfx.length)];
      out.add(cap(a.slice(0, Math.min(a.length, 6))) + b);
    }
    el('ob-sugg').innerHTML = [...out].map((n) => `<button class="btn sm ghost" data-act="ob-use" data-name="${esc(n)}">${esc(n)}</button>`).join('');
  }
  async function analyzeIdea() {
    obRead();
    if (!ob.idea) { toast('Describe your idea first.', 'bad'); return; }
    const cls = SG.classifyIdea(ob.idea);
    if (!ob.arch) ob.arch = cls.id;
    ob.review = SG.Advisor.ideaReview(ob.idea, ob.arch) + (cls.confident ? '' : '\n\n_(Low confidence on the business model. Pick the one that fits best below.)_');
    onboarding();
  }
  function startGame() {
    obRead();
    S = SG.newGame({ founderName: ob.name || 'Founder', background: ob.bg, archetype: ob.arch || SG.classifyIdea(ob.idea).id, companyName: ob.company || 'Untitled Startup', idea: ob.idea });
    chat = []; tab = 'hq';
    closeModal(); render();
    toast(`Welcome, ${S.founder.name}! Stage 1: talk to customers before you build anything.`, 'good');
  }
  function newGame() {
    if (S && !S.gameOver && !confirm('Start over? Your current company will be lost.')) return;
    try { localStorage.removeItem(KEY_SAVE); localStorage.removeItem(KEY_CHAT); } catch (e) { /* ignore */ }
    S = null; chat = [];
    Object.assign(ob, { step: 0, name: '', bg: 'engineer', idea: '', arch: null, company: '', review: '' });
    ['topbar', 'tabs', 'main', 'advisor', 'endbar'].forEach((id) => { el(id).innerHTML = ''; });
    onboarding();
  }

  // ------------------------------------------------------------------ event delegation
  function onClick(e) {
    const t = e.target.closest('[data-act]');
    if (!t) {
      if (e.target.classList && e.target.classList.contains('modal-backdrop') && e.target.dataset.backdrop === '1') closeModal();
      return;
    }
    const act = t.dataset.act, id = t.dataset.id;
    const r = (res) => { if (res) toast(res.msg, res.ok ? 'good' : 'bad'); render(); if (S && (S.eventQueue.length || S.gameOver) && !modalOpen()) drain(); };
    switch (act) {
      case 'tab': tab = id; render(); window.scrollTo(0, 0); break;
      case 'modal-close': closeModal(); render(); break;
      case 'action': {
        if (id === 'launch' && !confirm('Launch now? This uses 2 focus.')) return;
        const res = SG.doAction(S, id);
        toast(res.msg, res.ok ? '' : 'bad'); render();
        if (S.eventQueue.length) drain();
        break;
      }
      case 'formation':
        if (id === 'bank') { tab = 'bank'; render(); if (S.company.incorporated && S.bank.accounts.operating.status === 'none') openAccountWizard(1); break; }
        if (id === 'fund') { if (!SG.Bank.isOpen(S, 'operating')) { toast('Open the business account first.', 'bad'); break; } openTransfer({ from: 'personal', toType: 'own', to: 'operating', memo: 'Founder capital' }); break; }
        r(SG.doFormation(S, id)); break;
      case 'end-month': {
        if (S.eventQueue.length) return drain();
        if (SG.focusLeft(S) > 0 && !confirm(`You still have ${SG.focusLeft(S)} focus point(s) this month. End the month anyway?`)) return;
        const res = SG.endMonth(S);
        if (!res.ok) { toast(res.msg, 'bad'); return; }
        render();
        if (S.gameOver && !S.eventQueue.length) { showReport(res.report); break; }
        showReport(res.report);
        break;
      }
      case 'report-continue': drain(); break;
      case 'choose': choose(t.dataset.i); break;
      case 'ev-continue': drain(); break;
      case 'ev-advice': eventAdvice(); break;
      case 'agent-on': r(SG.hireAgent(S, id)); break;
      case 'agent-off': r(SG.removeAgent(S, id)); break;
      case 'hire': r(SG.hireHuman(S, id)); break;
      case 'fire': if (confirm('Let this person go with one month of severance?')) r(SG.fireHuman(S, id, true)); break;
      case 'offer-accept': r(SG.acceptOffer(S, id)); break;
      case 'offer-negotiate': r(SG.negotiateOffer(S, id)); break;
      case 'offer-decline': r(SG.declineOffer(S, id)); break;
      case 'bank-open': openAccountWizard(1); break;
      case 'wiz': openAccountWizard(Number(t.dataset.step)); break;
      case 'wiz-submit': { const res = SG.Bank.applyForAccount(S); closeModal(); r(res); break; }
      case 'bank-info': r(SG.Bank.provideAccountInfo(S)); break;
      case 'transfer': {
        const anyOpen = Object.values(S.bank.accounts).some((a) => a.status === 'open');
        if (!anyOpen) return toast('No open accounts.', 'bad');
        openTransfer(t.dataset.payee ? { toType: 'payee', to: t.dataset.payee } : null); break;
      }
      case 'pay-bill': {
        const b = S.bank.bills.find((x) => x.id === id);
        // company bills come out of the company account whenever it exists
        const from = SG.Bank.isOpen(S, 'operating') ? 'operating' : 'personal';
        openTransfer({ from, toType: 'payee', to: b.payeeId, amount: b.amount, memo: b.description.slice(0, 60), billId: b.id }); break;
      }
      case 'tx-back': transferForm(); break;
      case 'tx-confirm': {
        if (t.dataset.verify === '1' && !(el('verify-ok') && el('verify-ok').checked)) { toast('Confirm that you verified the payee details first.', 'bad'); return; }
        const rv = SG.Bank.reviewTransfer(S, tx);
        if (rv.needsOtp) { const code = SG.Bank.requestOtp(S); phone(`PlayBank: your code to approve a ${$(rv.amount)} transfer to ${rv.toLabel} is`, code); transferOtp(); }
        else transferExecute();
        break;
      }
      case 'add-payee': addPayeeModal(); break;
      case 'chase': r(SG.Bank.chaseInvoice(S, id)); break;
      case 'docs': r(SG.Bank.provideDocs(S, id)); break;
      case 'card-freeze': S.bank.card.frozen = !S.bank.card.frozen; toast(S.bank.card.frozen ? '❄️ Card frozen. Recurring charges will be declined.' : '🔓 Card active again.'); render(); break;
      case 'pay-debt': {
        const amt = Math.min(S.personalDebt, Math.max(0, S.bank.accounts.personal.balance));
        if (amt <= 0) return toast('No money in your personal account.', 'bad');
        SG.Bank.post(S, 'personal', -amt, 'Credit card payment', 'Credit card', 'Debt'); S.personalDebt -= amt; toast(`Paid ${$(amt)} toward your card.`, 'good'); render(); break;
      }
      case 'settings': settingsModal(); break;
      case 'howto': howTo(); break;
      case 'clear-chat': chat = []; closeModal(); render(); break;
      case 'shutdown': if (confirm('Shut down the company for good?')) { SG.endGame(S, 'shutdown'); closeModal(); render(); showGameOver(); } break;
      case 'new-game': closeModal(); newGame(); break;
      case 'show-gameover': showGameOver(); break;
      case 'ask': ask(t.dataset.q); break;
      // onboarding
      case 'ob-next': obRead(); if (ob.step === 2 && !ob.arch) ob.arch = SG.classifyIdea(ob.idea).id; ob.step = Math.min(3, ob.step + 1); onboarding(); break;
      case 'ob-back': obRead(); ob.step = Math.max(0, ob.step - 1); onboarding(); break;
      case 'ob-bg': obRead(); ob.bg = id; onboarding(); break;
      case 'ob-arch': obRead(); ob.arch = id; if (ob.review && ob.idea) ob.review = SG.Advisor.ideaReview(ob.idea, id); onboarding(); break;
      case 'ob-analyze': analyzeIdea(); break;
      case 'ob-suggest': obRead(); suggestNames(); break;
      case 'ob-use': el('ob-company').value = t.dataset.name; ob.company = t.dataset.name; break;
      case 'ob-start': startGame(); break;
    }
  }
  function onSubmit(e) {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'ask') { const q = f.q.value; f.q.value = ''; ask(q); }
    if (kind === 'transfer') { readTransfer(f); transferReview(); }
    if (kind === 'otp') {
      if (!S.bank.otp) { toast('Code expired. Start again.', 'bad'); closeModal(); return; }
      const ok = SG.Bank.checkOtp(S, f.code.value);
      if (ok) transferExecute();
      else if (S.bank.otp) transferOtp('Incorrect code.', 3 - S.bank.otp.tries);
      else { closeModal(); toast('Too many wrong codes. Transfer cancelled for your security.', 'bad'); }
    }
    if (kind === 'payee') { const p = SG.Bank.addPayee(S, f.name.value.trim() || 'New payee', f.category.value); toast(`Payee added: ${p.name} (${SG.Bank.mask(p.number)}).`, 'good'); closeModal(); render(); }
  }
  function onChange(e) {
    const t = e.target;
    if (!S) return;
    if (t.dataset.setting) {
      const k = t.dataset.setting;
      if (k === 'price') { const p = SG.setPrice(S, t.value); SG.recalcMrr(S); toast(`Price set to ${$(p)} per month.`); }
      else if (k === 'autopay') S.settings.autopay = t.checked;
      else S.settings[k] = Number(t.value);
      render();
    }
    if (t.dataset.actChange === 'bank-filter') { bankFilter = t.value; render(); }
  }
  function onKey(e) {
    if (e.key === 'Escape' && modalOpen()) {
      const bd = document.querySelector('.modal-backdrop');
      if (bd && bd.dataset.backdrop === '1') closeModal();
    }
  }

  UI.start = function () {
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKey);
    S = load();
    if (S) { render(); if (S.eventQueue.length) drain(); else if (S.gameOver) showGameOver(); }
    else onboarding();
  };
  UI._state = () => S; // for debugging / tests
})(globalThis.SG = globalThis.SG || {});
