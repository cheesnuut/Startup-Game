# Founder Mode: game design

> Gamify building a startup with AI and agents: a realistic mock world where anyone can build any startup they dream of, feel the real hurdles, and learn how to get past them.

This document covers the recommended player flow, the systems behind it, and why each piece exists. Everything described here is implemented in this repo.

---

## 1. Design principles

1. **Real decisions, fake stakes.** The money is fake and the trade-offs are real: runway vs growth, speed vs tech debt, dilution vs survival, agents vs oversight.
2. **Every hurdle teaches something.** Each crisis maps to a *Founder Lesson* drawn from real startup practice. Getting through hurdles is how you progress (XP, lessons, achievements).
3. **Cash flow is the main tension.** Revenue arrives late, bills arrive early, and banks hold large wires. A dedicated mock bank (PlayBank) makes that tangible.
4. **AI is leverage, not magic.** AI agents are cheap and powerful, but they cause incidents without enough human oversight. That mirrors how real teams adopt agents.
5. **Any idea fits.** Your free-text idea maps onto one of 8 business archetypes that set the economics: price, churn, CAC, sales cycle, regulation, and capital intensity.
6. **A coach is always present.** An AI co-founder reads the full game state and gives prioritised advice. It runs entirely in the browser as a rules engine.

---

## 2. The recommended flow (the quest line)

| # | Stage | What the player does | What it teaches |
|---|-------|----------------------|-----------------|
| 0 | **Onboarding** | Pick a founder background (sets savings, living costs, and skills), describe a dream idea, get an AI idea review with a lean canvas, choose a business model, and name the company. | Founder-market fit; business models differ wildly. |
| 1 | 💡 **Spark** | Talk to customers until product-market fit reaches 25. Building too early triggers "build trap" warnings. | Validate before you build. |
| 2 | 📋 **Paperwork** | Register the company ($500 from *personal* savings), apply for a business bank account (multi-step KYC with possible "more info needed"), transfer founder capital in, and sign vesting + IP assignment, plus bookkeeping. | Separate finances, legal hygiene, and why due diligence cares. |
| 3 | 🛠️ **Build** | Ship the MVP through founder actions, a coding agent, and/or engineers. Grow a waitlist in parallel. Regulated archetypes need a licence review and 50+ compliance. Hardware gets a prototype tooling bill. | Building is a team sport; regulation and hardware are slow. |
| 4 | 🚀 **Launch** | Launch (2 focus). The waitlist converts to users. Low quality risks a launch-day meltdown. | Launches are messy; the waitlist matters. |
| 5 | 📈 **Traction** | Grow to $10k MRR: tune price, ad budget, and sales; fight churn; chase invoices; consider angels or seed. | Unit economics, retention, and pricing. |
| 6 | 🏙️ **Scale** | Win with a **Series A** (~$50k MRR + 5% monthly growth), **Default Alive** (6 profitable months at $40k+ MRR), or an **acquisition**. | Different paths to success. |

**Monthly loop**

```
spend focus on actions → tune levers (price, ads, salary) → pay bills in PlayBank
→ END MONTH → investor update (P&L, burn, runway, where users came from)
→ 0–2 hurdles (choose, optionally ask the AI co-founder) → lesson unlocked → next month
```

**Loss conditions:** the company account stays overdrawn for a month after the "can't make payroll" warning (insolvency), three burnouts, or reaching month 48 without breaking out (the "zombie" ending). The player can also shut down voluntarily.

---

## 3. Core systems

### 3.1 Focus and energy (the founder as a resource)
- **Focus**: 3 actions per month (+1 with a co-founder, −1 when exhausted, and hurdles can cost focus next month).
- **Energy**: actions drain it and *Rest* restores it. Below 25 you lose a focus point; a burnout event fires near zero; three burnouts end the game.
- Actions: talk to customers, build, fix tech debt, content & community, sales outreach, pitch investors, network, legal & admin, freelance gig (personal cash), rest, and launch.

### 3.2 Business archetypes
`B2B SaaS · Consumer app · Marketplace · E-commerce/D2C · Fintech · Healthtech · Hardware/IoT · AI/developer tool`. Each sets price, conversion, viral factor, churn, CAC, brand pull, deal size, billing (card processor vs invoices), COGS, regulation, market size, and valuation multiple. CAC is calibrated so LTV:CAC sits around 1.5–4×, as it does in real life, so paid growth is a genuine trade-off.

### 3.3 Growth model (per month)
`new users = (organic loop + brand pull + paid ads) × price factor × market saturation + sales deals`
`churn = base × f(product-market fit, quality) + tech debt penalty − support effects`
Product-market fit and quality have diminishing returns, awareness decays about 7% a month, and saturation slows growth as you capture your market. The investor update shows where users came from: organic, brand, ads, and sales.

### 3.4 PlayBank: the mock wallet

PlayBank is a simulated bank built to *feel* like real business banking:

| Feature | Realistic behaviour |
|---|---|
| Two accounts | **Personal Checking** (your savings and rent) vs **Business Operating** (company money). |
| Account opening | 3-step KYC wizard: business details, beneficial owners (≥25%), documents. Review finishes at month-end, and sometimes asks for more information. |
| Transfers | Between your own accounts: instant and free. To payees: **standard** (free, settles at month-end, shown as *pending*) or **wire** ($25, same day). |
| Security | Every external payment, and any transfer ≥ $1,000, needs a **one-time code** delivered to a simulated phone notification. Three wrong codes cancel the transfer. A large first payment to a payee requires confirming the details out-of-band. |
| Limits | Per-transfer limits on external payments; insufficient-funds checks. |
| Bills | Vendors send bills with due dates. Late bills get a 5% fee, then go to collections (+15% and a reputation hit). The finance agent can autopay. |
| Invoices | B2B revenue is invoiced on net-30 terms. Some customers pay late, and you can chase them. Long-overdue invoices may be written off. |
| Card payouts | B2C revenue arrives via a payment processor (fees deducted), with part of it still in transit. The processor can freeze payouts during a risk review. |
| Compliance holds | The first large incoming wire (≥ $100k) is held for a source-of-funds review: provide documents to release it now, or wait about 2 months. |
| Company card | Recurring charges (agents, software, ads, infrastructure). It **declines** when the account is empty or the card is frozen, which pauses agents. Business costs land on your *personal* card until you have a business account. |
| Fraud | Hurdles include business email compromise ("our bank details changed"). Calling the vendor on a known number earns *Scam Spotter*. |
| Personal side | Rent comes out monthly. You can pay yourself a founder salary, take gigs, or borrow at 18% APR. |

All banks, vendors, investors, and numbers are fictional, and the UI tells players never to enter real banking details.

### 3.5 AI agents and oversight
Eight subscribable agents: **Forge** (coding), **Spark** (growth), **Echo** (support), **Relay** (SDR), **Ledger** (finance), **Clause** (legal), **Scout** (research), and **Deck** (fundraising). Each has a monthly cost, a concrete effect, and a stated *failure mode*.
**Oversight capacity** = 2 (founder) + 2 (co-founder) + 1 per human hire + 1 per approval gate. Running more agents than you can oversee sharply raises the chance of an **agent incident** (bad deploys, spam, rogue refunds, invented features). Responding with "add human approval gates" permanently raises capacity, which is the lesson in action.

### 3.6 Fundraising
- Ladder: friends & family (SAFE) → angels (SAFE) → seed (priced, 10% option pool, board seat) → Series A (priced). An accelerator invitation (7% for $125k) can appear.
- Each pitch: most investors pass with realistic reasons, and each pass builds **momentum**. Warm intros (from networking) and a fundraising agent help. A funding winter halves the odds.
- Offers show amount, cap/valuation, post-money, dilution, pool top-up, and terms. You can accept, negotiate (+20%, or the investor walks), or decline. Offers expire.
- **Due diligence** checks IP assignment, vesting, books, compliance, and dead equity. Problems trigger a fix-or-risk event. Term sheets can be pulled before close.
- The cap table updates with correct dilution math (including the option pool shuffle that dilutes existing holders), shown as a segmented bar and a table.

### 3.7 Hurdles (the event deck)
Over 30 events, each gated by state and stage, weighted, and on a cooldown. Examples: co-founder conflict (vesting matters), cloud bill explosion, biggest customer churns, $20M competitor, processor freeze, leaked API keys, trademark cease & desist, burnout, bad hire, poaching, provider price hike, 60-day-late invoice, going viral (can you handle it?), privacy regulation, BEC fraud, rogue agent, funding winter, app store rejection, port delays, chargeback wave, pivot signal, personal emergencies, press, grants, licence review, acquisition offer, payroll crisis, due-diligence findings, pulled term sheet, launch meltdown, tax season.
Every event offers 1–3 choices with probabilistic outcomes, an **"Ask your AI co-founder"** hint, and a linked **Founder Lesson** (26 in total).

### 3.8 Progression
- **XP and levels**: Dreamer → Tinkerer → Builder → Founder → Operator → CEO → Serial Founder → Visionary → Legend.
- **17 achievements** (First Dollar, Ramen Profitable, Scam Spotter, Agent Orchestrator, Valley of Death, and more).
- **Codex**: the lessons you've unlocked, plus locked ones to discover.
- **Final score**: founder stake value + lessons + achievements + hurdles + revenue + win bonus.

### 3.9 The AI co-founder
- **Offline coach**: prioritised tips (urgent, warn, tip, good) covering overdraft, rent, runway, due bills, held funds, KYC info requests, overdue invoices, expiring offers, energy, oversight, stage coaching, pricing, tech debt, churn, LTV/CAC, and Series A gaps. It also answers chat questions by topic.

---

## 4. Balance targets (measured)

`npm test` plays 240 full games: every archetype × background × 6 seeds, using a sensible scripted founder. It checks that the ledger always equals the balances, there are no NaNs, the cap table sums to 100%, and every game reaches an ending. A careful bot wins roughly half the time. Hardware, fintech, and healthtech are harder (slower, regulated, capital intensive), and careless play goes bankrupt much more often. That matches the intent: winnable, but never automatic.

## 5. Ideas for next iterations
- Multiplayer "demo day" leaderboards with shared seeds.
- Real-time co-founder agents that propose actions the player approves.
- Industry-specific hurdle packs (climate, biotech, edtech) and international banking (FX, cross-border wires).
- Board meetings with investor personalities once you raise a priced round.
