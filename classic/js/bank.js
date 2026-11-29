/* PlayBank — a mock business bank for Founder Mode.
 * NO REAL MONEY. Every account, payee and number here is fictional.
 * The goal is to give founders a realistic feel for business banking:
 * KYC to open an account, separate personal vs company funds, standard vs
 * wire transfers, one-time passcodes, compliance holds, bills, invoices,
 * a company card, and fraud attempts. */
(function (SG) {
  'use strict';
  const B = SG.Bank = {};

  // Categories that are financing, not operations (excluded from burn).
  B.FINANCING = new Set(['Investment', 'Founder capital', 'Founder loan', 'Grant', 'Owner draw', 'Founder salary', 'Transfer']);

  function nextId(s, prefix) { return prefix + '-' + (s.bank.seq++).toString().padStart(4, '0'); }
  function fakeNumber(s) {
    const d = () => Math.floor(SG.rand(s) * 10);
    return 'PB ' + [0, 0, 0].map(() => `${d()}${d()}${d()}${d()}`).join(' ');
  }
  B.mask = (num) => num ? '•••• ' + num.slice(-4) : '—';

  B.init = function (s, savings) {
    s.bank = {
      seq: 1,
      accounts: {
        personal: { id: 'personal', name: 'Personal Checking', number: null, balance: 0, status: 'open' },
        operating: { id: 'operating', name: 'Business Operating', number: null, balance: 0, status: 'none', appliedMonth: null },
      },
      transactions: [], pending: [], payees: [], bills: [], invoices: [],
      card: { last4: String(1000 + Math.floor(SG.rand(s) * 9000)), frozen: false },
      otp: null, notices: [],
    };
    s.bank.accounts.personal.number = fakeNumber(s);
    for (const v of SG.VENDORS) {
      s.bank.payees.push({ id: v.id, name: v.name, category: v.category, number: fakeNumber(s), verified: true, createdMonth: 0, lastPaid: null });
    }
    B.post(s, 'personal', savings, 'Opening balance: your savings', 'You', 'Savings');
  };

  B.account = (s, id) => s.bank.accounts[id];
  B.isOpen = (s, id) => s.bank.accounts[id] && s.bank.accounts[id].status === 'open';
  B.payee = (s, id) => s.bank.payees.find((p) => p.id === id);
  B.payeeByName = (s, name) => s.bank.payees.find((p) => p.name === name);

  B.notice = function (s, text, type) {
    s.bank.notices.unshift({ id: nextId(s, 'N'), month: s.month, text, type: type || 'info', read: false });
    s.bank.notices = s.bank.notices.slice(0, 30);
  };

  /** Post a transaction. Positive amount = money in. */
  B.post = function (s, accountId, amount, description, counterparty, category, status) {
    const acct = s.bank.accounts[accountId];
    if (!Number.isFinite(amount)) { // never let a bad number corrupt the ledger
      if (typeof console !== 'undefined') console.error('PlayBank: refusing non-finite amount', amount, description);
      amount = 0;
    }
    const tx = { id: nextId(s, 'TX'), month: s.month, accountId, amount: Math.round(amount * 100) / 100, description, counterparty, category: category || 'Other', status: status || 'posted' };
    s.bank.transactions.push(tx);
    acct.balance = Math.round((acct.balance + tx.amount) * 100) / 100;
    return tx;
  };

  /** Company card charge. Before you have a business account, it lands on your personal card. */
  B.cardCharge = function (s, amount, description, counterparty, category) {
    const acctId = B.isOpen(s, 'operating') ? 'operating' : 'personal';
    if (acctId === 'operating' && (s.bank.card.frozen || s.bank.accounts.operating.balance < amount)) {
      const why = s.bank.card.frozen ? 'card frozen' : 'insufficient funds';
      s.bank.transactions.push({ id: nextId(s, 'TX'), month: s.month, accountId: 'operating', amount: 0, description: `DECLINED (${why}): ${description}`, counterparty, category, status: 'declined', attempted: -amount });
      return false;
    }
    B.post(s, acctId, -amount, (acctId === 'personal' ? '[Personal card] ' : 'Card •' + s.bank.card.last4 + ': ') + description, counterparty, category);
    return true;
  };

  B.addPayee = function (s, name, category) {
    const p = { id: nextId(s, 'PAY'), name: String(name).slice(0, 60), category: category || 'Other', number: fakeNumber(s), verified: true, createdMonth: s.month, lastPaid: null };
    s.bank.payees.push(p);
    return p;
  };

  // ------------------------------------------------------------- Opening (KYC)
  B.applyForAccount = function (s) {
    const op = s.bank.accounts.operating;
    if (!s.company.incorporated) return { ok: false, msg: 'Register your company first. Banks need your registration certificate.' };
    if (op.status === 'open') return { ok: false, msg: 'Already open.' };
    if (op.status === 'pending') return { ok: false, msg: 'Application already under review.' };
    op.status = 'pending'; op.appliedMonth = s.month;
    B.notice(s, 'Business account application received. Compliance review usually finishes by month-end.', 'info');
    return { ok: true, msg: 'Application submitted. Review finishes at month-end.' };
  };

  B.provideAccountInfo = function (s) {
    const op = s.bank.accounts.operating;
    if (op.status !== 'info') return { ok: false, msg: 'Nothing requested.' };
    op.status = 'pending'; op.infoProvided = true;
    return { ok: true, msg: 'Documents sent. Approval expected at month-end.' };
  };

  B.processKyc = function (s, report) {
    const op = s.bank.accounts.operating;
    if (op.status !== 'pending') return;
    if (op.infoProvided || SG.rand(s) < 0.8) {
      op.status = 'open'; op.number = fakeNumber(s); op.openedMonth = s.month;
      B.notice(s, `🎉 Business account approved! Account ${B.mask(op.number)}. Company card •${s.bank.card.last4} issued.`, 'good');
      report.highlights.push('🏦 Business bank account approved.');
      SG.achieve(s, 'banked'); SG.learn(s, 'separate_finances');
    } else {
      op.status = 'info';
      B.notice(s, 'PlayBank compliance needs more information: proof of business address and a description of expected transaction volume.', 'warn');
      report.warnings.push('Bank needs more info for your business account. Go to the Bank tab.');
    }
  };

  // ------------------------------------------------------------- Transfers
  B.LIMITS = { personal: 10000, operating: 250000 };
  B.WIRE_FEE = 25;

  /**
   * req: { from, toType: 'own'|'payee', to, amount, memo, speed: 'standard'|'wire', billId? }
   * Returns a review object; nothing moves yet.
   */
  B.reviewTransfer = function (s, req) {
    const errors = [], warnings = [];
    const amount = Math.round(Number(req.amount) * 100) / 100;
    const from = s.bank.accounts[req.from];
    if (!from || from.status !== 'open') errors.push('The source account is not open.');
    if (!(amount > 0)) errors.push('Enter an amount greater than zero.');
    let toLabel = '', speed = req.speed || 'standard', fee = 0, arrival = '';
    if (req.toType === 'own') {
      const to = s.bank.accounts[req.to];
      if (!to || to.status !== 'open') errors.push('The destination account is not open yet.');
      if (req.to === req.from) errors.push('Choose a different destination account.');
      toLabel = to ? to.name : '?';
      speed = 'instant'; arrival = 'Instantly (internal transfer, free)';
      if (req.from === 'operating' && req.to === 'personal') warnings.push('Moving company money to your personal account is an owner draw or founder loan repayment. Investors expect a payroll salary instead. Keep it rare and documented.');
    } else {
      const p = B.payee(s, req.to);
      if (!p) errors.push('Choose a payee.');
      toLabel = p ? p.name : '?';
      if (speed === 'wire') { fee = B.WIRE_FEE; arrival = 'Today (wire transfer, $25 fee)'; }
      else arrival = 'By month-end (standard transfer, free)';
      if (p && p.lastPaid === null && amount >= 5000) warnings.push('First large payment to this payee. Confirm the account details with them through a channel you already trust.');
      if (p && !p.verified) warnings.push('⚠️ This payee\'s details were changed recently and are unverified.');
    }
    if (from && amount + fee > from.balance) errors.push(`Insufficient funds. Available: ${SG.fmtMoney(from.balance)}.`);
    if (from && req.toType !== 'own' && amount > B.LIMITS[req.from]) errors.push(`Above your per-transfer limit of ${SG.fmtMoney(B.LIMITS[req.from])} for this account.`);
    const bill = req.billId ? s.bank.bills.find((b) => b.id === req.billId) : null;
    if (bill && Math.abs(bill.amount - amount) > 0.5) warnings.push(`This differs from the bill amount (${SG.fmtMoney(bill.amount)}).`);
    return { ok: errors.length === 0, errors, warnings, amount, fee, speed, arrival, fromLabel: from ? from.name : '?', toLabel, memo: req.memo || '', needsOtp: req.toType !== 'own' || amount >= 1000 };
  };

  B.requestOtp = function (s) {
    const code = String(Math.floor(100000 + SG.rand(s) * 900000));
    s.bank.otp = { code, month: s.month, tries: 0 };
    return code;
  };
  B.checkOtp = function (s, code) {
    if (!s.bank.otp) return false;
    s.bank.otp.tries++;
    const ok = String(code).trim() === s.bank.otp.code;
    if (ok || s.bank.otp.tries >= 3) s.bank.otp = null;
    return ok;
  };

  B.executeTransfer = function (s, req) {
    const rv = B.reviewTransfer(s, req);
    if (!rv.ok) return { ok: false, msg: rv.errors.join(' ') };
    const amt = rv.amount;
    if (req.toType === 'own') {
      let cat = 'Transfer';
      if (req.from === 'personal' && req.to === 'operating') cat = s.flags.crisisMonth === s.month ? 'Founder loan' : 'Founder capital';
      if (req.from === 'operating' && req.to === 'personal') cat = 'Owner draw';
      B.post(s, req.from, -amt, `Transfer to ${rv.toLabel}${rv.memo ? ': ' + rv.memo : ''}`, 'Internal', cat);
      B.post(s, req.to, amt, `Transfer from ${rv.fromLabel}${rv.memo ? ': ' + rv.memo : ''}`, 'Internal', cat);
      if (cat === 'Founder capital') { s.flags.founderCapital = (s.flags.founderCapital || 0) + amt; SG.learn(s, 'separate_finances'); }
      SG.log(s, `🏦 Moved ${SG.fmtMoney(amt)} from ${rv.fromLabel} to ${rv.toLabel}.`, 'bank');
      return { ok: true, msg: `${SG.fmtMoney(amt)} moved instantly.`, ref: s.bank.transactions[s.bank.transactions.length - 1].id };
    }
    const p = B.payee(s, req.to);
    const bill = req.billId ? s.bank.bills.find((b) => b.id === req.billId) : null;
    const desc = `${rv.speed === 'wire' ? 'Wire' : 'Transfer'} to ${p.name}${rv.memo ? ': ' + rv.memo : ''}`;
    p.lastPaid = s.month;
    if (rv.speed === 'wire') {
      const tx = B.post(s, req.from, -amt, desc, p.name, bill ? bill.category || p.category : p.category);
      B.post(s, req.from, -rv.fee, 'Outgoing wire fee', 'PlayBank', 'Bank fees');
      if (bill) { bill.status = 'paid'; bill.paidMonth = s.month; }
      SG.log(s, `🏦 Wired ${SG.fmtMoney(amt)} to ${p.name}.`, 'bank');
      return { ok: true, msg: `Wire sent. ${p.name} receives ${SG.fmtMoney(amt)} today.`, ref: tx.id };
    }
    const tx = B.post(s, req.from, -amt, desc, p.name, bill ? bill.category || p.category : p.category, 'pending');
    s.bank.pending.push({ id: nextId(s, 'PEND'), kind: 'outgoing', txId: tx.id, accountId: req.from, amount: -amt, description: desc, counterparty: p.name, settleMonth: s.month, status: 'pending', billId: bill ? bill.id : null });
    if (bill) bill.status = 'processing';
    SG.log(s, `🏦 Scheduled a ${SG.fmtMoney(amt)} transfer to ${p.name}. It settles at month-end.`, 'bank');
    return { ok: true, msg: `Transfer scheduled. Funds leave your available balance now and settle by month-end.`, ref: tx.id };
  };

  // ------------------------------------------------------------- Incoming & holds
  /** Schedule money in. settleIn 0 = now, 1 = at the coming month-end, 2 = the one after. */
  B.receive = function (s, accountId, amount, description, counterparty, category, settleIn, opts) {
    opts = opts || {};
    if (!settleIn) {
      if (!B.isOpen(s, accountId)) accountId = 'personal';
      return B.post(s, accountId, amount, description, counterparty, category);
    }
    const p = { id: nextId(s, 'PEND'), kind: opts.kind || 'incoming', accountId, amount, description, counterparty, category, settleMonth: s.month + settleIn - 1, status: 'pending', wire: !!opts.wire };
    if (opts.kind === 'payout' && s.flags.payoutHoldUntil && s.flags.payoutHoldUntil >= p.settleMonth) {
      p.status = 'held'; p.holdReason = 'Processor risk review'; p.releaseMonth = s.flags.payoutHoldUntil + 1;
    }
    s.bank.pending.push(p);
    return p;
  };

  B.settle = function (s, report) {
    for (const p of s.bank.pending) {
      if (p.status === 'held' && p.releaseMonth && p.releaseMonth <= s.month) {
        if (p.requiresDocs) { p.requiresDocs = false; B.notice(s, `PlayBank finished its review of the ${SG.fmtMoney(p.amount)} wire using public registry records. Funds released. (Sending documents would have been faster.)`, 'info'); }
        p.status = 'pending'; p.settleMonth = s.month;
      }
      if (p.status !== 'pending' || p.settleMonth > s.month) continue;
      if (p.kind === 'outgoing') {
        const tx = s.bank.transactions.find((t) => t.id === p.txId);
        if (tx) tx.status = 'posted';
        if (p.billId) { const b = s.bank.bills.find((x) => x.id === p.billId); if (b) { b.status = 'paid'; b.paidMonth = s.month; } }
        p.status = 'done';
        continue;
      }
      // Large first incoming wire triggers a source-of-funds review.
      if (p.wire && p.amount >= 100000 && !s.flags.kycWireReviewed) {
        s.flags.kycWireReviewed = true;
        p.status = 'held'; p.requiresDocs = true; p.holdReason = 'Source-of-funds review (KYC/AML)'; p.releaseMonth = s.month + 2;
        B.notice(s, `🛑 Incoming wire of ${SG.fmtMoney(p.amount)} from ${p.counterparty} is on hold for a routine source-of-funds review. Upload your investment documents to release it now, or wait about 2 months for the review to finish.`, 'warn');
        report.warnings.push(`A ${SG.fmtMoney(p.amount)} wire is on compliance hold. Provide documents in the Bank tab.`);
        continue;
      }
      if (!B.isOpen(s, p.accountId)) { p.settleMonth = s.month + 1; continue; }
      B.post(s, p.accountId, p.amount, p.description, p.counterparty, p.category);
      p.status = 'done';
      if (report && p.amount >= 1000) report.highlights.push(`💸 ${SG.fmtMoney(p.amount)} received: ${p.description}.`);
    }
    s.bank.pending = s.bank.pending.filter((p) => p.status !== 'done');
  };

  B.provideDocs = function (s, pendingId) {
    const p = s.bank.pending.find((x) => x.id === pendingId);
    if (!p || p.status !== 'held') return { ok: false, msg: 'Nothing to release.' };
    if (!p.requiresDocs) return { ok: false, msg: `This hold is controlled by ${p.counterparty}. It releases automatically in month ${p.releaseMonth}.` };
    B.post(s, p.accountId, p.amount, p.description + ' (released after review)', p.counterparty, p.category);
    p.status = 'done';
    s.bank.pending = s.bank.pending.filter((x) => x.status !== 'done');
    SG.learn(s, 'kyc'); SG.xp(s, 20);
    B.notice(s, `✅ Review cleared. ${SG.fmtMoney(p.amount)} credited.`, 'good');
    return { ok: true, msg: `Documents accepted. ${SG.fmtMoney(p.amount)} released to your account.` };
  };

  // ------------------------------------------------------------- Bills (payables)
  B.addBill = function (s, payeeName, amount, description, dueIn, category) {
    let p = B.payeeByName(s, payeeName);
    if (!p) p = B.addPayee(s, payeeName, category || 'Other');
    const b = { id: nextId(s, 'BILL'), payeeId: p.id, payeeName: p.name, amount: Math.round(amount), description, issuedMonth: s.month, dueMonth: s.month + (dueIn == null ? 1 : dueIn), status: 'open', category: category || p.category };
    s.bank.bills.push(b);
    B.notice(s, `🧾 New bill from ${p.name}: ${SG.fmtMoney(b.amount)} (${description}), due by end of month ${b.dueMonth}.`, 'info');
    return b;
  };

  B.processBills = function (s, report) {
    const auto = s.settings.autopay && s.agents.includes('cfo');
    for (const b of s.bank.bills) {
      if (b.status !== 'open') continue;
      if (auto && b.dueMonth <= s.month + 0) {
        const acct = B.isOpen(s, 'operating') ? 'operating' : 'personal';
        if (s.bank.accounts[acct].balance >= b.amount) {
          B.post(s, acct, -b.amount, `Autopay (Ledger): ${b.payeeName}: ${b.description}`, b.payeeName, b.category);
          b.status = 'paid'; b.paidMonth = s.month;
          report.highlights.push(`📒 Ledger autopaid ${b.payeeName} (${SG.fmtMoney(b.amount)}).`);
          continue;
        }
      }
      if (b.dueMonth < s.month + 1 && b.dueMonth <= s.month) {
        // reached month-end on/after due date while still unpaid
        const monthsLate = s.month - b.dueMonth;
        if (monthsLate === 0) {
          const fee = Math.round(b.amount * 0.05);
          b.amount += fee; b.lateFees = (b.lateFees || 0) + fee; b.status = 'open'; b.overdue = true;
          SG.metric(s, 'reputation', -2);
          report.warnings.push(`Bill from ${b.payeeName} is overdue. A ${SG.fmtMoney(fee)} late fee was added.`);
        } else if (monthsLate >= 1) {
          const acct = B.isOpen(s, 'operating') ? 'operating' : 'personal';
          const total = Math.round(b.amount * 1.15);
          B.post(s, acct, -total, `Collections: ${b.payeeName}: ${b.description} (+15% penalty)`, 'Northgate Collections', b.category);
          b.status = 'paid'; b.paidMonth = s.month; b.collections = true;
          SG.metric(s, 'reputation', -6);
          report.warnings.push(`Unpaid bill sent to collections: ${SG.fmtMoney(total)} taken, and your reputation dropped.`);
        }
      }
    }
  };

  // ------------------------------------------------------------- Invoices (receivables)
  B.issueInvoice = function (s, customer, amount) {
    const inv = { id: 'INV-' + (1000 + s.bank.seq++), customer, amount: Math.round(amount), issuedMonth: s.month, dueMonth: s.month + 1, status: 'sent', chased: 0, lastChased: null };
    s.bank.invoices.push(inv);
    return inv;
  };

  B.chaseInvoice = function (s, id) {
    const inv = s.bank.invoices.find((i) => i.id === id);
    if (!inv || !['sent', 'overdue'].includes(inv.status)) return { ok: false, msg: 'Nothing to chase.' };
    if (inv.lastChased === s.month) return { ok: false, msg: 'You already chased this one this month.' };
    inv.chased++; inv.lastChased = s.month;
    SG.learn(s, 'collections');
    return { ok: true, msg: `Friendly reminder sent to ${inv.customer}. That raises the chance they pay this month.` };
  };

  B.collectInvoice = function (s, id, fraction, report) {
    const inv = s.bank.invoices.find((i) => i.id === id);
    if (!inv || inv.status === 'paid' || inv.status === 'written_off') return;
    const amt = Math.round(inv.amount * fraction);
    B.receive(s, 'operating', amt, `${inv.id} paid by ${inv.customer}${fraction < 1 ? ' (via collections)' : ''}`, inv.customer, 'Revenue', 0);
    inv.status = 'paid'; inv.paidMonth = s.month;
    if (report) report.inflowsNote = true;
  };

  B.processInvoices = function (s, report) {
    for (const inv of s.bank.invoices) {
      if (!['sent', 'overdue'].includes(inv.status) || inv.dueMonth > s.month) continue;
      const base = inv.status === 'sent' ? 0.8 : 0.45;
      const p = Math.min(0.97, base + inv.chased * 0.15 + (s.metrics.reputation - 30) / 400);
      if (SG.rand(s) < p) { B.collectInvoice(s, inv.id, 1, report); continue; }
      if (inv.status === 'sent') { inv.status = 'overdue'; report.warnings.push(`${inv.customer} missed the due date on ${inv.id} (${SG.fmtMoney(inv.amount)}).`); }
      else if (s.month - inv.dueMonth >= 3 && SG.rand(s) < 0.25) { inv.status = 'written_off'; report.warnings.push(`${inv.id} written off: ${inv.customer} went out of business.`); }
    }
  };

  // ------------------------------------------------------------- Statements
  B.monthFlows = function (s, month, accountId) {
    const res = { in: 0, out: 0, opsIn: 0, opsOut: 0, byCat: {} };
    for (const t of s.bank.transactions) {
      if (t.month !== month || t.accountId !== accountId || t.status === 'declined') continue;
      if (t.amount >= 0) res.in += t.amount; else res.out -= t.amount;
      if (!B.FINANCING.has(t.category)) { if (t.amount >= 0) res.opsIn += t.amount; else res.opsOut -= t.amount; }
      res.byCat[t.category] = (res.byCat[t.category] || 0) + t.amount;
    }
    return res;
  };

  B.openBills = (s) => s.bank.bills.filter((b) => b.status === 'open');
  B.receivables = (s) => s.bank.invoices.filter((i) => i.status === 'sent' || i.status === 'overdue');
})(globalThis.SG = globalThis.SG || {});
