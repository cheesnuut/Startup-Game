# How to Startup

**A cute, silly idle game about building a startup.** Tap your big idea (Bulby the lightbulb) to earn money, start with family and an AI assistant, then hire increasingly ridiculous staff (grandma coders, interns, sales llamas, influencer cats, Paddington the celebrity cavapoo, alien interns, an office dragon), and grow from your bedroom to a garage, a tower, the moon, Mars and a whole galaxy.

- **Areas unlock one at a time**, each with a short tutorial: Hire → Boosts → Piggy Bank → viral unicorns → hurdles → Investors → Trophies → IPO
- **Bank of Mom & Dad**: one loan, once ever. Pay it back for Mom's thank-you cookies (+10% forever). Until you do, Mom texts. A lot.
- **Hurdles**: funny disasters (Grandma fell asleep on the keyboard, the AI promised a flying car, a gift-card scam), each with a real-life tip
- **Real-life moves** in Boosts. *Campaigns* (meetups, flyers, café interviews, social media, free samples, cold emails, a big game TV ad) give a temporary boost, then come back after a cooldown, and cost more as you grow. *Milestones* (ask friends, build a website, pitch investors, win a competition, get in the news, speak at a conference) happen once and last forever. Any move can fail: you pay either way, can retry, and your odds improve each time
- **Staff problems**: a helper breaks down, stops working and drains money every second until you pay to fix it or fix it yourself with a tap mini-game
- **Firing**: a Fire toggle in the Hire tab lets you let helpers go (one, a few or all of them with a slider). No refund, you pay severance and the office is awkward for 30s, but their upkeep stops, and firing the one with a problem ends it
- **Days & bills**: 1 day = 1 minute of play. From the garage on you pay rent, team costs and 10% tax. Bills arrive every 5 days with 10 days to pay; late bills gain 3% interest per day, and 15 days late means bankruptcy
- **Move offices yourself**: when you can afford a bigger place the location sign lights up. Moving costs a deposit and more rent, and makes everyone 5% better
- **Autoclickers**: borrow a Robot Finger or rent a Click Farm (boosts) to tap Bulby for you for a while
- **Boardroom scandal**: someone accuses you of something silly, the board removes you and Brenda from Finance becomes interim CEO (everyone earns half). Win your job back by typing a grovelling letter to the board, or call in favours
- **Politics**: run for Town Councillor, Mayor, Governor, President and Galactic Chancellor for big perks. Approval decides elections and nudges the odds of every real-life move; kiss babies, hold rallies, debate, lobby or take government contracts, but drop below 20% approval and you're voted out. You can also step down any time, which brings 10 days of love-or-hate headlines
- **Keep going past $1B**: after Skyscraper HQ come the Moon Base, Mars Colony and Galactic HQ (with texts from Elok, a jealous, made-up billionaire neighbour), seven late-game hires (Alien Intern, Clone of You, Time-Travel Consultant, Office Dragon, Office Wizard, Multiverse Team, Baby Bulbys) and spicy late-game hurdles like hostile takeovers and market crashes
- **Bulby grows into a corporation**: after the AI plans, Bulby becomes Bulby Inc. HQ, Bulby Megacorp and finally Planet Bulby, and every tap earns a slice of your per-second money
- **Hype meter**: every tap builds hype; fill it and the Hype Train arrives (everyone ×3 for 12 seconds), so tapping matters at any size
- **20+ real-life moves**: one-time milestones (patents, a real CFO who trims team costs, an office abroad, your own AI model, buying your rival...) and repeatable campaigns (hackathons, launch charts, pop-up shops, influencers, world tours, a live rocket launch)
- **Office look**: pick any office you've reached and a day, sunset or night sky in Settings
- **Collapsible boosts list**: active boosts fold into one chip and scroll when there are lots
- **A clear goal**: the flag button in the play area shows your next step and opens a "How to win" screen with your progress on every ending
- **Cash out early**: from the Co-working Space on, sell to a small buyer for half your share's value. A smaller win, but you can stop whenever you like
- **Hall of Fame**: after any win, add your name to a shared leaderboard everyone can see, ranked by how much money you walked away with (served by `worker/index.js`; scores live in a Cloudflare Durable Object)
- **The true ending**: win the business (Galactic HQ), a religion (a miracle in the space battle, or found the Church of Bulby) and your country (President with 100% approval). A popup crowns you a Legend (everyone ×1.5) and the game keeps going; retire as a Legend from the goal screen whenever you like for a triple payout and double Fame
- **Endings**: Profitable Empire (stay profitable 10 days at Skyscraper size), Acquired (accept a buyout offer), Go public (IPO), or Bankrupt. Every ending lets you start again with Fame stars
- **Investors**: sell slices of your company for cash now, and get a smaller prize when you go public
- **Go public (IPO)**: restart with Fame stars that boost everything
- Sound effects and a bouncy music loop (synthesised live, no audio files), each switchable in Settings with a volume slider
- Works on phones and computers, saves automatically, and all money is fake

Play: open `index.html` in a browser (no install).

## Classic mode
The original detailed simulator (PlayBank with KYC, transfers and OTP codes, cap tables, an AI co-founder) lives in [`classic/`](classic/). Open `classic/index.html`.

---

## 🚀 Founder Mode (classic)

**Build any startup you can dream of, in a realistic mock world.** Validate an idea, register the company, open a business account at a mock bank, build with AI agents, launch, fundraise, and survive the hurdles real founders face, with an AI co-founder coaching you the whole way.

> 🧪 Everything is simulated. **PlayBank** is a fictional bank: no real money moves, and you should never enter real banking details.

## Play

No install and no build step:

```bash
# simplest: open index.html in a browser
# or serve it locally
python3 -m http.server 8000   # then open http://localhost:8000
```

Progress autosaves in your browser. It also works as a static site (for example, GitHub Pages).

## What's inside

- **6-stage quest line**: 💡 Spark → 📋 Paperwork → 🛠️ Build → 🚀 Launch → 📈 Traction → 🏙️ Scale
- **Any idea**: describe it in plain words; it maps to one of 8 business models (SaaS, consumer, marketplace, D2C, fintech, healthtech, hardware, AI tools), each with realistic economics
- **🏦 PlayBank mock wallet**: personal vs business accounts, KYC account opening, standard vs wire transfers, one-time codes, pending/held funds, bills with late fees and collections, B2B invoices that pay late, card payouts, a company card that declines, and fraud attempts
- **🤖 AI agents**: subscribe to coding, growth, support, sales, finance, legal, research, and fundraising agents. They need human oversight, or they cause incidents.
- **🔥 30+ realistic hurdles**: co-founder breakups, cloud bill explosions, processor freezes, leaked keys, trademark threats, burnout, funding winters, pulled term sheets, and more. Each one unlocks a **Founder Lesson**.
- **📈 Fundraising**: friends & family, angels, accelerator, seed, Series A, with real dilution math, option pools, due diligence, and negotiation
- **🧠 AI co-founder**: a built-in coach that reads your whole company and gives prioritised advice, with no account or key needed
- XP, levels, 17 achievements, a lesson codex, monthly investor updates, and multiple endings

See **[docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)** for the full flow, systems, and balance notes.

## Develop

```bash
npm test   # Node 18+: runs the clicker tests and the classic simulator tests
```

| File | Purpose |
|---|---|
| `classic/js/data.js` | Backgrounds, archetypes, actions, agents, hires, investors, lessons, achievements, and the hurdle deck |
| `classic/js/bank.js` | PlayBank: accounts, KYC, transfers, OTP, holds, bills, invoices, statements |
| `classic/js/engine.js` | Game state, actions, monthly simulation, fundraising, events, endings (pure, no DOM) |
| `classic/js/advisor.js` | AI co-founder: a rules engine that reads the game state and gives advice |
| `classic/js/charts.js` | Dependency-free SVG sparklines, meters, and segmented bars |
| `classic/js/ui.js` | Rendering, modals, onboarding, and bank flows |

### Learn guides
`content/learn/*.md` are plain-English guides to starting a real startup. `scripts/build-learn.mjs` turns them into fast, crawlable pages at `/learn/...` during `npm run build`, with an index, `sitemap.xml` and `robots.txt`. They're linked from the in-game ☰ menu. Add a guide by adding a numbered `.md` file with the same front matter (and add it to `GUIDES` in `js/clicker-ui.js`; a test checks both stay in sync).

### Feedback
The Feedback tab (and ☰ menu) posts to `/api/feedback`. `worker/index.js` stores each message in the Durable Object (no IP or visitor id is kept with it) and, once email is set up, emails it from `feedback@howtostartup.party` using Cloudflare Email Routing (`worker/feedback.js` builds the plain-text email). Email needs: Email Routing enabled on the domain with the destination address verified, a `FEEDBACK_TO` secret on the Worker, and a `send_email` binding named `FEEDBACK_EMAIL` in `wrangler.jsonc`. Messages stored before that are emailed later.

### Ads
One tiny 320×50 Google AdSense banner can sit in a strip just under the top bar of the game (and of each guide page), and on wide screens (1200px+) a 160×600 rail sits on each side of the game, all away from the tapping area. It's off until `js/ads-config.js` has a publisher ID (`ca-pub-...`) and ad slots (`slot` for the strip, `sideSlot` for the rails); with no ID, no ad code loads at all. `privacy.html` is the privacy policy (linked from Settings) that AdSense requires. Once approved, add an `ads.txt` at the site root (and to `scripts/build-site.mjs`).

### Link preview
`og.jpg` (1200×630) is the card shown when the link is shared, and `apple-touch-icon.png` / `icon.svg` are the Bulby icons. They're drawn from the game's own art: edit `scripts/og/card.html`, then run `npm i --no-save playwright @fontsource/fredoka@5 @fontsource/nunito@5 && node scripts/og/shot.cjs`.
