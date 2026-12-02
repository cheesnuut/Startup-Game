/* How to Startup: game rules (no DOM, so it runs in Node tests too).
 * Tap the big idea, earn cash, hire increasingly ridiculous staff, survive hurdles,
 * borrow from Mom & Dad once, take investor money, go public, repeat. All money is fake. */
(function (SC) {
  'use strict';

  // ------------------------------------------------------------------ staff ("buildings")
  // Realistic order: family helps for free first, then a cheap AI tool, then grandma learns to code,
  // and only once there's somewhere for them to sit do you take on interns. Then it gets silly.
  SC.HIRES = [
    { id: 'sibling', name: 'Little Sibling', cost: 15, cps: 0.1, desc: 'Family helps first! Paid in snacks. Tells everyone at school you\'re "basically a billionaire".' },
    { id: 'robot', name: 'AI Assistant', cost: 100, cps: 1, desc: 'A cheap monthly AI subscription. Writes your emails at 3am. Sometimes invents facts.' },
    { id: 'granny', name: 'Grandma Coder', cost: 1100, cps: 8, desc: 'Your actual grandma learned to code to help. 4 words a minute, zero bugs.' },
    { id: 'intern', name: 'Summer Intern', cost: 7500, cps: 47, desc: 'Now that you have a desk to offer. Works for "experience". Eats all the snacks.' },
    { id: 'llama', name: 'Sales Llama', cost: 60000, cps: 260, desc: 'Closes deals by staring. Spits on bad leads.' },
    { id: 'cat', name: 'Influencer Cat', cost: 5e5, cps: 1400, desc: '2 million followers. Has never done a single day of work.' },
    { id: 'dog', name: 'Paddington, Celebrity Dog', cost: 3e6, cps: 3600, desc: 'A famous fluffy dog endorses you by lying on your logo looking adorable. Paid in treats and belly rubs. Every extra one you hire also insists he is Paddington.' },
    { id: 'hype', name: 'Podcast Bro', cost: 1e7, cps: 7800, desc: 'Says "disrupt" 40 times an hour. Somehow it works.' },
    { id: 'sheep', name: 'Server Sheep', cost: 8e7, cps: 44000, desc: 'A literal farm of fluffy servers. The cloud, but woolly.' },
    { id: 'rocket', name: 'Rocket Office', cost: 7e8, cps: 260000, desc: 'Commute to work in orbit. Parking is still a nightmare.' },
    { id: 'unicorn', name: 'Unicorn Stable', cost: 7e9, cps: 1.6e6, desc: 'Every startup wants to be one. You just bought a whole herd.' },
    { id: 'alien', name: 'Alien Intern', cost: 7e10, cps: 1.2e7, desc: 'Arrived by flying saucer asking for "work experience on Earth". Six arms, types in six languages, none of them human.' },
    { id: 'clone', name: 'Clone of You', cost: 7e11, cps: 8.8e7, desc: 'Finally, someone who understands your vision. Still steals your lunch from the office fridge.' },
    { id: 'timetravel', name: 'Time-Travel Consultant', cost: 7e12, cps: 6.5e8, desc: 'Visiting from the year 2091. Knows exactly which ideas work. Bills by the century.' },
    { id: 'dragon', name: 'Office Dragon', cost: 7e13, cps: 4.8e9, desc: 'Guards the treasury and heats the whole building. Accounting is nervous.' },
    { id: 'wizard', name: 'Office Wizard', cost: 7e14, cps: 3.5e10, desc: 'Turns spreadsheets into gold and meetings into toads. Refuses to fix the printer ("not that kind of magic").' },
    { id: 'multiverse', name: 'Multiverse Team', cost: 7e15, cps: 2.6e11, desc: 'Your whole team, borrowed from parallel universes. In one of them, Grandma is a rock star. In another, the llama is CEO.' },
    { id: 'babybulby', name: 'Baby Bulbys', cost: 7e16, cps: 1.9e12, desc: 'Bulby had ideas of his own. Tiny, glowing, and already brilliant. They work for juice boxes and naps.' },
  ];
  SC.hire = (id) => SC.HIRES.find((h) => h.id === id);
  SC.GROWTH = 1.15;

  // ------------------------------------------------------------------ one-time boosts
  const U = [];
  const hireUp = (id, n, cost, name, desc) => U.push({ id: `${id}${n}`, name, desc, cost, kind: 'hire', target: id, mult: 2, req: (s) => (s.owned[id] || 0) >= n });
  // Tapping = you working on the idea. AI plans make each tap of work go further, and Bulby visibly upgrades.
  // (ids stay click1-4 so older saves keep what they bought)
  U.push({ id: 'click1', idea: 1, name: 'AI Starter Plan', desc: 'A cheap AI subscription helps you think. Bulby moves onto a laptop, and every tap of work earns ×3.', cost: 300, kind: 'click', mult: 3, req: (s) => (s.owned.robot || 0) >= 1 });
  U.push({ id: 'click2', idea: 2, name: 'AI Pro Plan', desc: 'Faster AI, bigger screen. Bulby upgrades to a desktop. Taps earn ×3 again.', cost: 25000, kind: 'click', mult: 3, req: (s) => (s.owned.robot || 0) >= 10 });
  U.push({ id: 'click3', idea: 3, name: 'AI Team Plan', desc: 'A whole team of AIs on your idea. Bulby becomes a humming server tower. Taps ×3.', cost: 2e6, kind: 'click', mult: 3, req: (s) => (s.owned.robot || 0) >= 25 });
  U.push({ id: 'click4', idea: 4, name: 'AI Enterprise Plan', desc: 'The "contact sales" plan. Bulby becomes a supercomputer with a giant brain. Taps ×3.', cost: 3e8, kind: 'click', mult: 3, req: (s) => (s.owned.robot || 0) >= 50 });
  // Bulby keeps growing with the company: from gadget to corporation to planet. Each also makes every tap earn a slice of per-second money.
  U.push({ id: 'corp1', idea: 5, name: 'Incorporate Bulby', desc: 'Bulby becomes Bulby Inc., a gleaming tower with his face on top and a tie the size of a bus. Taps ×5, and each tap also earns 5% of your per-second money.', cost: 2e10, kind: 'click', mult: 5, tapPct: 0.05, req: (s) => s.earned >= 2e9 });
  U.push({ id: 'corp2', idea: 6, name: 'Bulby Megacorp', desc: 'A whole city of Bulby towers, a jingle and a lawyer for each one. Taps ×5, and each tap also earns 10% of your per-second money.', cost: 2e12, kind: 'click', mult: 5, tapPct: 0.1, req: (s) => s.earned >= 2e11 });
  U.push({ id: 'corp3', idea: 7, name: 'Planet Bulby', desc: 'Bulby buys a planet and puts his face on it. Moons orbit him for the vibes. Taps ×5, and each tap also earns 20% of your per-second money.', cost: 2e14, kind: 'click', mult: 5, tapPct: 0.2, req: (s) => s.earned >= 2e13 });
  U.push({ id: 'foundermode', name: 'Founder Mode', desc: 'You answer emails in your sleep. Each tap also earns 5% of your per-second money.', cost: 5e7, kind: 'tappct', tapPct: 0.05, req: (s) => s.clicks >= 3000 });
  U.push({ id: 'maincharacter', name: 'Main Character Energy', desc: 'You walk into rooms in slow motion. Each tap also earns 10% of your per-second money.', cost: 5e10, kind: 'tappct', tapPct: 0.1, req: (s) => s.clicks >= 10000 });
  U.push({ id: 'hustle', name: 'Hustle Culture', desc: 'Each tap also earns 2% of your per-second money. Sleep is for the funded.', cost: 60000, kind: 'hustle', req: (s) => s.clicks >= 800 });
  const NAMES = {
    sibling: [['Bribe Them With Candy', 'Siblings ×2. Sugar-powered productivity.'], ['Let Them Borrow the Car', 'Siblings ×2. Mom does not know about this.'], ['Promise Them Equity', 'Siblings ×2. They don\'t know what it means either.']],
    robot: [['Human in the Loop', 'AI Assistants ×2. You check their work, so fewer made-up facts.'], ['Robot Coffee Mugs', 'AI Assistants ×2. They can\'t drink it. They just like holding it.'], ['Agent Group Therapy', 'AI Assistants ×2. They talked about their feelings. Now they ship.']],
    granny: [['Reading Glasses', 'Grandmas ×2. She can finally see the code.'], ['Knitted Laptop Cozies', 'Grandmas ×2. The laptops have never been so warm.'], ['Grandma Learns Rust', 'Grandmas ×2. She says it\'s "just like knitting, dear".']],
    intern: [['Intern Gets a Chair', 'Interns ×2. They were standing this whole time?!'], ['Free Pizza Fridays', 'Interns ×2. Productivity is 90% pizza.'], ['Interns Get Paid (lol)', 'Interns ×2. Turns out money motivates people.']],
    llama: [['Tiny Llama Ties', 'Llamas ×2. Clients trust a llama in a tie.'], ['Spit Guards', 'Llamas ×2. HR finally stopped calling.']],
    cat: [['Ring Light', 'Cats ×2. The cat is now "content".'], ['Laser Pointer Marketing', 'Cats ×2. Viral chase videos sell anything.']],
    dog: [['Professional Groomer', 'Paddingtons ×2. Those ears have never been fluffier.'], ['Red Carpet Walkies', 'Paddingtons ×2. The paparazzi love a good sit.'], ['Paw-tograph Signing', 'Paddingtons ×2. Fans queue for hours for one muddy paw print.']],
    hype: [['Studio Microphone', 'Podcast Bros ×2. Now 30% more "literally".']],
    sheep: [['Solar-Powered Wool', 'Server Sheep ×2. Green energy, white fluff.']],
    rocket: [['Space Snacks', 'Rocket Offices ×2. Freeze-dried pizza is still pizza.']],
    alien: [['Universal Translator', 'Alien Interns ×2. They finally understand "per my last email".'], ['Saucer Parking', 'Alien Interns ×2. No more circling the block for three hours.'], ['Strict No-Probing Policy', 'Alien Interns ×2. HR is very relieved.']],
    clone: [['Name Tags', 'Clones ×2. Nobody knows which one is the real you. Including you.'], ['Clone Stand-ups', 'Clones ×2. A meeting where everyone agrees with you. Bliss.'], ['Clone Holiday Rota', 'Clones ×2. One of you finally takes a holiday.']],
    timetravel: [['Paradox Insurance', 'Consultants ×2. Fewer grandfathers accidentally erased.'], ['"Good Feelings" About Stocks', 'Consultants ×2. They just have a hunch. Every single time.'], ['Yesterday\'s Deadlines', 'Consultants ×2. Work is done before you ask for it.']],
    dragon: [['Fireproof Desks', 'Dragons ×2. Fewer flaming spreadsheets.'], ['Gold-Plated Cave', 'Dragons ×2. A happy dragon is a productive dragon.'], ['Dragon Yoga', 'Dragons ×2. Calmer breathing, less fire.']],
    wizard: [['Pointier Hats', 'Wizards ×2. Science says pointier hats mean stronger spells.'], ['Spell-Checker (Literal)', 'Wizards ×2. It checks spells. It does not check spelling.'], ['Familiar Plan', 'Wizards ×2. Every wizard gets a pet owl for emails.']],
    multiverse: [['Portal Maintenance', 'Multiverse Teams ×2. Fewer people arriving half-way through the wall.'], ['Cross-Universe Stand-ups', 'Multiverse Teams ×2. Every version of you agrees: ship it.'], ['Timezone Translator', 'Multiverse Teams ×2. "Tuesday" means something different in each universe.']],
    babybulby: [['Night Lights', 'Baby Bulbys ×2. Ironic, but they love them.'], ['Nap Pods', 'Baby Bulbys ×2. Well-rested ideas are bright ideas.'], ['Grandma Babysits', 'Baby Bulbys ×2. Grandma brought cookies and a tiny keyboard.']],
    unicorn: [['Rainbow Polish', 'Unicorns ×2. Sparkle increases valuation. That\'s just science.']],
  };
  const AT = [[1, 10], [5, 50], [25, 500]]; // [how many you own, cost as a multiple of the hire's base price]
  for (const h of SC.HIRES) (NAMES[h.id] || []).forEach(([name, desc], i) => hireUp(h.id, AT[i][0], h.cost * AT[i][1], name, desc));
  // Real-life moves: what founders actually do, roughly in the order they'd do them.
  // [key, name, cost, kind, mult, what happened (funny), real-life tip]
  SC.REAL_MOVES = [
    ['friends', 'Ask 10 Friends What They Think', 100, 'click', 1.5, 'Taps ×1.5. Six said "cool", three said "huh?", and your aunt asked if it\'s a pyramid scheme. All useful.', 'Talking to real people early is the cheapest way to improve an idea. Ask what problem they have, not whether they like yours.'],
    ['meetup', 'Network at a Free Meetup', 500, 'all', 1.05, 'Everyone +5%. You ate 14 free mini sandwiches and met a designer who wants to help.', 'Free meetups and community events are where co-founders, first customers and advisors come from. Bring a one-sentence pitch.'],
    ['flyers', 'Post Flyers Around Town', 1500, 'all', 1.08, 'Everyone +8%. Stapled to every lamp post in town. Someone tore off a phone-number tab!', 'Old-school marketing still works for local customers. Put flyers where your customers already are: cafés, gyms, notice boards.'],
    ['cafe', 'Interview Strangers at a Café', 4000, 'click', 1.5, 'Taps ×1.5. You bought 9 coffees for strangers. You understand the problem way better now (and can\'t sleep).', 'In customer interviews, ask about the last time they had the problem. Listen more than you talk.'],
    ['website', 'Build a Simple Website', 10000, 'all', 1.1, 'Everyone +10%. It has a logo, one button, and a photo of you looking "visionary".', 'A one-page site with a sign-up button lets you test if people want it before you build everything.'],
    ['social', 'Start Posting on Social Media', 25000, 'golden', 1.5, 'Viral unicorns show up 50% more often. Your first post got 3 likes. One was Mom.', 'Post consistently and share the journey. People follow founders, not logos.'],
    ['samples', 'Hand Out Free Samples', 60000, 'all', 1.1, 'Everyone +10%. Free stuff makes people very friendly, and some come back to pay.', 'Free trials and samples lower the risk for first customers. Just make sure some of them turn into paying ones!'],
    ['cold', 'Cold Email 100 Companies', 200000, 'all', 1.08, 'Everyone +8%. 97 ignored you, 2 said no, 1 said "let\'s chat". That\'s a win!', 'Cold outreach is a numbers game. Short, personal emails about THEIR problem get replies.'],
    ['pitch', 'Pitch to a Room of Investors', 400000, 'pitch', 1.5, 'Investor offers are 50% bigger. Your hands were shaking, but the demo worked (mostly).', 'Practise the classic pitch: problem, solution, traction, the ask. Investors back founders who know their numbers.'],
    ['competition', 'Win a Startup Competition', 2e6, 'click', 2, 'Taps ×2. You beat 40 teams and got a giant novelty cheque that doesn\'t fit in your car.', 'Pitch competitions and accelerators give money, mentors and credibility. Apply to lots of them.'],
    ['news', 'Get Featured in the News', 1e7, 'all', 1.12, 'Everyone +12%. They spelled your name wrong, but nobody cares.', 'Journalists want a story, not an ad. Pitch something surprising: a number, a trend, a human angle.'],
    ['conference', 'Speak at a Big Conference', 1e8, 'all', 1.12, 'Everyone +12%. You said "um" 61 times. The crowd still loved it.', 'Speaking makes you look like the expert. Start at small local events and work your way up.'],
    ['robotfinger', 'Borrow a Robot Finger', 2500, 'click', 1.1, 'Taps Bulby for you 8 times a second, for a day. It is a tiny robot finger on a stick. It never gets tired. It never blinks.', 'Automate the boring, repetitive parts of your work so you have time for the parts only you can do.'],
    ['clickfarm', 'Rent a Click Farm', 2e8, 'click', 1.1, 'Taps Bulby for you 30 times a second, for a day. 200 phones on a shelf, all tapping. The landlord has questions.', 'Automation makes what already works bigger. Automating a bad process just makes mistakes faster.'],
    ['hackathon', 'Host a Hackathon', 3e5, 'click', 1.5, 'Taps ×4 for a day. 48 hours, 300 pizzas and one genuinely good idea.', 'Hackathons find talent and ideas fast. Give people a real problem and good snacks.'],
    ['patent', 'File a Patent', 7e5, 'all', 1.1, 'Everyone +10%. 47 pages of legal words that mean "a lightbulb, but sad". Approved!', 'Patents and trademarks protect what makes you different, but they cost time and money. Protect your name first.'],
    ['producthunt', 'Top the Launch Charts', 3e6, 'all', 1.1, 'Instant cash. You were #1 Product of the Day! (There were four products that day.)', 'Launch sites give you a burst of early users. Have a simple sign-up ready and reply to every comment.'],
    ['cfo', 'Hire a Real CFO', 2e7, 'lean', 0.85, 'Team costs −15% forever. She found $40,000 a month in forgotten subscriptions. Grandma had 12 streaming services.', 'A good finance person pays for themselves: cutting waste, planning cash and keeping you out of trouble.'],
    ['popup', 'Open a Pop-up Shop', 5e7, 'all', 1.1, 'Everyone earns more for 2 days. The queue went round the block (it was for the bakery next door, but still).', 'Pop-up shops let you meet customers face to face and test a new area without signing a long lease.'],
    ['abroad', 'Open an Office Abroad', 3e8, 'all', 1.15, 'Everyone +15%. New country, new customers, new snacks. The llama needed a passport.', 'Going international means new laws, taxes and cultures. Start with one country that is a lot like your home market.'],
    ['influencer', 'Pay a Famous Influencer', 5e8, 'all', 1.1, 'Everyone earns ×2 for a day. They held your product upside down. It still went viral.', 'Influencer deals work when their audience matches your customers. Pay for results, not follower counts.'],
    ['award', 'Win Startup of the Year', 3e9, 'click', 2, 'Taps ×2. Grandma gave the acceptance speech. It was 40 minutes long. Standing ovation.', 'Awards bring press and trust, which helps with hiring and sales. Apply for them, but don\'t build your plan around winning.'],
    ['superbowl', 'Run a Big Game TV Ad', 5e9, 'all', 1.25, 'Everyone +25%. It stars Grandma and the llama. America is confused but interested.', 'Huge ad campaigns only pay off once your product and pricing are proven. Most startups grow through cheaper channels first.'],
    ['aimodel', 'Build Your Own AI Model', 3e10, 'all', 1.2, 'Everyone +20%. It\'s smart, fast and only sometimes insists it is a pirate.', 'Building your own tech can protect you from copycats, but it is expensive. Build what makes you special and rent the rest.'],
    ['buyrival', 'Buy Your Biggest Rival', 3e11, 'all', 1.25, 'Everyone +25%. You bought the company that copied your app (in blue). It is pink now.', 'Buying a company gets you customers and talent fast, but merging two teams is hard. Plan the people part.'],
    ['worldtour', 'Go on a World Tour', 5e11, 'all', 1.1, 'Everyone earns ×2.5 for 2 days. 14 cities, 9 time zones, one very tired llama.', 'Meeting customers in person around the world builds loyalty that ads can\'t buy.'],
    ['satellite', 'Launch a Company Satellite', 3e12, 'golden', 2, 'Viral unicorns show up twice as often. It beams your logo across the planet. Astronomers are annoyed.', 'Big flashy projects get attention, but make sure they actually help your customers.'],
    ['livelaunch', 'Launch a Rocket on Live TV', 5e13, 'all', 1.1, 'Everyone earns ×4 for 2 days. Grandma pressed the big red button. Two billion people watched.', 'Big public moments are risky. Rehearse, have a backup plan, and be honest if it goes wrong.'],
    ['church', 'Found the Church of Bulby', 5e15, 'all', 1.2, 'Everyone +20%, and you now have a religion. Followers wear tiny lightbulbs on their heads and greet each other with "stay bright". Grandma runs the bake sale.', 'Strong brands can feel almost like a belief system. Treat that trust carefully: it\'s easy to lose and very hard to win back.'],
    ['martians', 'Sign a Deal with the Martians', 3e14, 'all', 1.3, 'Everyone +30%. They pay in rocks, but they are extremely valuable rocks.', 'Every new market has its own customs. Learn how your customers like to do business before you pitch.'],
  ];
  SC.REAL_MOVES.sort((a, b) => a[2] - b[2]);
  // How likely each move is to work the first time, and what happens when it doesn't.
  // Every failure teaches you something: +15% chance next time.
  SC.REAL_ODDS = {
    friends: [0.9, 'Your friends just said "it\'s cool" and went back to their phones. Ask better questions!'],
    meetup: [0.75, 'You stood by the snack table for two hours and only talked to the caterer.'],
    flyers: [0.7, 'It rained. Your flyers are now soggy confetti. One is stuck to a pigeon.'],
    cafe: [0.75, 'Everyone had headphones in. One person thought you were selling a timeshare.'],
    website: [0.8, 'You spent the whole budget picking a font. The site is still "coming soon".'],
    social: [0.6, 'Your first post was a typo. The algorithm buried it. Even Mom didn\'t see it.'],
    samples: [0.75, 'People took the free samples and ran. Nobody left their email.'],
    cold: [0.5, 'All 100 emails landed in spam. One person replied "unsubscribe".'],
    pitch: [0.45, 'Your laptop died mid-demo. The investors said "keep us posted" (that means no).'],
    competition: [0.4, 'You came 4th out of 40. The prize was only for the top 3. So close!'],
    news: [0.5, 'The journalist ran the story, but next to "local dog learns skateboarding". The dog won.'],
    conference: [0.65, 'Your slides didn\'t load, so you did interpretive dance. Mixed reviews.'],
    robotfinger: [0.85, 'The robot finger tapped the wrong app and ordered 40 pizzas.'],
    clickfarm: [0.7, 'The click farm was one guy called Dave with 200 phones. Dave got tired.'],
    hackathon: [0.7, 'Everyone built a crypto app. Nobody slept. Nothing works.'],
    patent: [0.6, 'The patent office said your idea looks "a lot like a lightbulb". Fair.'],
    producthunt: [0.55, 'You launched on the same day as a celebrity\'s toaster app. Buried.'],
    cfo: [0.7, 'The CFO saw your spreadsheet and fainted. Try another candidate.'],
    popup: [0.65, 'The shop opened on a public holiday. You sold one keyring. To Mom.'],
    abroad: [0.55, 'The office opened in the wrong city. Same name, different country.'],
    influencer: [0.5, 'The influencer posted about your rival instead. They sent an apology emoji.'],
    award: [0.45, 'You lost to an app that tells you when your toast is ready.'],
    aimodel: [0.5, 'The model only learned to say "as a large language model" in 40 voices.'],
    buyrival: [0.5, 'Their board said no, then posted about it. Awkward.'],
    worldtour: [0.6, 'Your luggage went on its own world tour. You visited 14 airports.'],
    satellite: [0.55, 'The satellite reached orbit facing the wrong way. It is advertising to Jupiter.'],
    livelaunch: [0.55, 'The rocket did a little hop and sat down. The internet made it a meme.'],
    church: [0.5, 'Only three people came to the first service. One was Elok, taking notes.'],
    martians: [0.5, 'The Martians said they will "circle back". They meant orbit.'],
    superbowl: [0.55, 'Your ad aired during a bathroom break. Nobody saw it. Super expensive nap.'],
  };
  SC.realChance = (s, key) => Math.max(0.05, Math.min(0.95, SC.REAL_ODDS[key][0] + 0.15 * ((s.realFails || {})[key] || 0) + SC.approvalOdds(s)));
  // Two kinds of real-life moves:
  //  - milestones: done once, permanent boost (you only build your first website once)
  //  - campaigns: marketing wears off, so they give a temporary boost, then need a cooldown before you run them again
  // [effect, multiplier or days of income, how many days it lasts, cooldown days, cost as a share of a day's income]
  SC.CAMPAIGNS = {
    meetup: ['all', 1.2, 1, 3, 0.08],
    flyers: ['all', 1.3, 1, 4, 0.1],
    cafe: ['click', 3, 1, 3, 0.05],
    social: ['golden', 2, 2, 4, 0.08],
    samples: ['all', 1.4, 1, 5, 0.15],
    cold: ['cash', 0.5, 0, 6, 0.12],
    robotfinger: ['auto', 8, 1, 3, 0.05],
    clickfarm: ['auto', 30, 1, 5, 0.12],
    hackathon: ['click', 4, 1, 4, 0.06],
    producthunt: ['cash', 1, 0, 6, 0.15],
    popup: ['all', 1.5, 2, 6, 0.2],
    influencer: ['all', 2, 1, 7, 0.3],
    superbowl: ['all', 3, 2, 10, 1.0],
    worldtour: ['all', 2.5, 2, 12, 0.8],
    livelaunch: ['all', 4, 2, 15, 1.2],
  };
  SC.isCampaign = (key) => !!SC.CAMPAIGNS[key];
  SC.move = (key) => SC.REAL_MOVES.find((m) => m[0] === key);
  for (const [key, name, cost, kind, mult, desc, tip] of SC.REAL_MOVES) {
    if (SC.isCampaign(key)) continue;
    U.push({ id: 'real_' + key, real: true, art: key, name, cost, kind, mult, desc, tip,
      req: (s) => s.earned >= cost * 0.5 && (kind !== 'pitch' || !!s.unlocked.invest) && (key !== 'church' || SC.stageIdx(s) >= 7) });
  }
  U.push({ id: 'bookkeeper', name: 'Hire a Bookkeeper', desc: 'Pays your bills automatically on their due date (when you have the cash). No more late interest!', cost: 6000, kind: 'autopay', req: (s) => !!s.unlocked.bills });
  U.push({ id: 'cookies', name: 'Grandma\'s Cookie Breaks', desc: 'Everyone +10%. Morale is up, waistlines are up.', cost: 80000, kind: 'all', mult: 1.1, req: (s) => (s.owned.granny || 0) >= 10 });
  U.push({ id: 'dog', name: 'Office Dog', desc: 'Everyone +10%. His name is Mr. Biscuits and he is the CFO now.', cost: 300000, kind: 'all', mult: 1.1, req: (s) => SC.totalOwned(s) >= 40 });
  U.push({ id: 'beanbags', name: 'Beanbag Chairs', desc: 'Everyone +15%. Nobody can get up, so nobody leaves.', cost: 5e6, kind: 'all', mult: 1.15, req: (s) => SC.totalOwned(s) >= 80 });
  SC.UPGRADES = U;

  // What Bulby looks like: the highest AI plan you own.
  SC.IDEA_FORMS = [
    { name: 'Lightbulb', blurb: 'Just an idea in your head. Every tap is you thinking, sketching and asking people what they think.' },
    { name: 'Laptop', blurb: 'Your idea lives on a laptop now. With an AI assistant helping, each tap of work goes 3× further.' },
    { name: 'Desktop', blurb: 'A proper setup: big screen, faster AI. Each tap does even more.' },
    { name: 'Server Tower', blurb: 'A team of AIs works on your idea with you. It hums. It is warm. It is a little scary.' },
    { name: 'Supercomputer', blurb: 'Your idea has a brain the size of a fridge. Every tap is basically a research lab.' },
    { name: 'Bulby Inc. HQ', blurb: 'Bulby is a corporation now: a shiny tower with his face on top and a tie the size of a bus. Every tap is a board decision.' },
    { name: 'Bulby Megacorp', blurb: 'A whole city of Bulby towers. He has a logo, a jingle and a lawyer for each one.' },
    { name: 'Planet Bulby', blurb: 'Bulby bought a planet and put his face on it. Moons orbit him for the vibes.' },
  ];
  SC.ideaLevel = (s) => U.filter((u) => u.idea && s.upgrades.includes(u.id)).reduce((m, u) => Math.max(m, u.idea), 0);

  // ------------------------------------------------------------------ office stages (the place grows)
  SC.STAGES = [
    { id: 'bedroom', name: 'Your Bedroom', at: 0 },
    { id: 'garage', name: 'The Garage', at: 1000 },
    { id: 'cowork', name: 'Co-working Space', at: 100000 },
    { id: 'office', name: 'A Real Office', at: 1e7 },
    { id: 'tower', name: 'Skyscraper HQ', at: 1e9 },
    { id: 'moon', name: 'Moon Base', at: 1e11 },
    { id: 'mars', name: 'Mars Colony', at: 1e13 },
    { id: 'galaxy', name: 'Galactic HQ', at: 1e15 },
  ];
  /** The biggest place your earnings would allow (used to place older saves, and to know when a move is ready). */
  SC.stageReached = (s) => { let i = 0; SC.STAGES.forEach((st, k) => { if (s.earned >= st.at) i = k; }); return i; };
  /** The place you actually live in: you move by choice, paying a deposit. */
  SC.stageIdx = (s) => Math.max(0, Math.min(SC.STAGES.length - 1, s.stage || 0));
  SC.MOVE_PERK = 1.05;                           // more space: everyone earns +5% per move
  SC.moveDeposit = (k) => SC.STAGES[k].at * 0.1;
  SC.nextMove = function (s) {
    const k = SC.stageIdx(s) + 1; if (k >= SC.STAGES.length) return null;
    return { k, stage: SC.STAGES[k], deposit: SC.moveDeposit(k), ready: s.earned >= SC.STAGES[k].at, rent: SC.RENT[k], rentNow: SC.RENT[k - 1] };
  };
  // Galactic HQ has a rival claim: beat Elok (a made-up billionaire) in a space battle for the deed first.
  // Your eye lasers and his satellite AI's beam push against each other. Each tap pushes 1 point (more with Grandma's bribe);
  // he pushes back on his own and gets stronger every second. Reach +goal before -goal or the time runs out.
  SC.DUEL = { goal: 60, rex: 5, ramp: 0.12, secs: 25, rematch: 30 };
  //  - Grandma shows up in about half of battles, part-way through. Her cookie bribe works half the time: taps count ×1.5 after that.
  //  - Divine help: whenever you're close to losing, you can pray. Jesus arrives with a space ray and you win.
  SC.DUEL_HELP = { grandmaChance: 0.5, grandmaFrom: 6, grandmaTo: 14, bribeChance: 0.5, bribeMult: 1.5, prayChance: 1, prayBelow: -0.5, prayLastSecs: 6,
    momChance: 0.5, momFrom: 9, momTo: 17, momHold: 4 };
  //  - Mom turns up in about half of battles to give Elok a "hug". It's a chokehold on his satellite: he can't push back for 4 seconds.
  SC.needsDuel = (s, m) => !!(m && m.stage.id === 'galaxy' && !s.rexBeaten);
  SC.newDuel = (rng) => {
    rng = rng || Math.random; const H = SC.DUEL_HELP;
    return { pos: 0, left: SC.DUEL.secs, result: null, mult: 1, used: {}, held: 0,
      grandmaAt: rng() < H.grandmaChance ? H.grandmaFrom + rng() * (H.grandmaTo - H.grandmaFrom) : null,
      canPray: rng() < H.prayChance,
      momAt: rng() < H.momChance ? H.momFrom + rng() * (H.momTo - H.momFrom) : null };
  };
  SC.duelElapsed = (d) => SC.DUEL.secs - d.left;
  SC.momHere = (d) => d.momAt != null && !d.used.mom && !d.result && SC.duelElapsed(d) >= d.momAt;
  SC.grandmaHere = (d) => d.grandmaAt != null && !d.used.grandma && SC.duelElapsed(d) >= d.grandmaAt;
  /** Close to losing: pushed most of the way back, or the clock is nearly out and you're still short. */
  SC.nearLosing = (d) => d.pos <= SC.DUEL_HELP.prayBelow * SC.DUEL.goal || (d.left <= SC.DUEL_HELP.prayLastSecs && d.pos < SC.DUEL.goal);
  SC.prayReady = (d) => d.canPray && !d.used.god && !d.result && SC.nearLosing(d);
  SC.duelStep = function (d, taps, dt) {
    if (d.result) return d;
    const held = d.held > 0; d.held = Math.max(0, (d.held || 0) - dt);
    const rex = held ? 0 : SC.DUEL.rex + SC.DUEL.ramp * SC.duelElapsed(d);
    d.pos = Math.max(-SC.DUEL.goal, Math.min(SC.DUEL.goal, d.pos + taps * d.mult - rex * dt));
    d.left = Math.max(0, d.left - dt);
    d.result = d.pos >= SC.DUEL.goal ? 'won' : (d.pos <= -SC.DUEL.goal || d.left <= 0) ? 'lost' : null;
    return d;
  };
  /** who: 'grandma' (a 50/50 cookie bribe) or 'god' (only when prayReady: an instant win). */
  SC.duelHelp = function (d, who, rng) {
    if (d.result) return null;
    if (who === 'grandma') {
      if (!SC.grandmaHere(d)) return null;
      d.used.grandma = true;
      const worked = (rng || Math.random)() < SC.DUEL_HELP.bribeChance;
      if (worked) d.mult = SC.DUEL_HELP.bribeMult;
      return { who, worked };
    }
    if (who === 'mom') {
      if (!SC.momHere(d)) return null;
      d.used.mom = true; d.held = SC.DUEL_HELP.momHold;
      return { who, worked: true };
    }
    if (who === 'god') {
      if (!SC.prayReady(d)) return null;
      d.used.god = true; d.pos = SC.DUEL.goal; d.result = 'won'; d.miracle = true;
      return { who, worked: true };
    }
    return null;
  };
  SC.winDuel = (s, d) => { s.rexBeaten = true; s.duelWins = (s.duelWins || 0) + 1; if (d && d.miracle) s.miracles = (s.miracles || 0) + 1; };
  SC.moveUp = function (s) {
    const m = SC.nextMove(s);
    if (!m || !m.ready || s.cash < m.deposit || SC.needsDuel(s, m)) return null;
    s.cash -= m.deposit; s.stage = m.k;
    SC.log(s, `Moved to ${m.stage.name} (deposit)`, -m.deposit);
    return m;
  };
  /** Saves from before you could choose when to move keep the place they had reached. */
  SC.migrateStage = (s, raw) => { if (raw && raw.stage == null) s.stage = SC.stageReached(s); return s; };

  // ------------------------------------------------------------------ features that unlock as you play
  SC.FEATURES = [
    { id: 'shop', when: (s) => s.cash >= 15 },
    { id: 'boosts', when: (s) => SC.availableUpgrades(s).length > 0 && s.earned >= 90 },
    { id: 'bank', when: (s) => s.earned >= 400 },
    { id: 'golden', when: (s) => s.earned >= 2000 },
    { id: 'hurdles', when: (s) => s.earned >= 5000 },
    { id: 'invest', when: (s) => s.earned >= 25000 },
    { id: 'bills', when: (s) => s.earned >= 1000 },
    { id: 'problems', when: (s) => SC.totalOwned(s) >= 3 && s.earned >= 700 },
    { id: 'ipo', when: (s) => s.earned >= SC.IPO_AT },
    { id: 'hype', when: (s) => s.earned >= 20000 },
    { id: 'scandal', when: (s) => s.earned >= 1e7 },
    { id: 'politics', when: (s) => s.earned >= SC.POLITICS_AT },
  ];

  /** A random id for one company's run, so the Hall of Fame can't list the same run twice. */
  SC.makeRunId = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 2 ** 32).toString(36)).join('-');
  SC.newState = function (name) {
    return {
      v: 2, name: (name || 'My Startup').slice(0, 28), cash: 0, earned: 0, allTime: 0, clicks: 0,
      owned: {}, upgrades: [], unlocked: {}, tutorials: [], achievements: [],
      ownership: 100, smartMoney: 0, lastPitch: -1e9, deals: 0, problem: null, problemsFixed: 0, realFails: {},
      gameTime: 0, dayIndex: 0, campaigns: {}, campaignWins: 0, dayEarned0: 0, days: [], bills: [], billSeq: 1, accrue: { rent: 0, team: 0, tax: 0 }, billsStart: null, profitStreak: 0, inbox: [], acqCooldown: 0, finished: null,
      mom: { borrowed: false, amount: 0, repaid: false, at: 0, nags: 0 },
      stars: 0, ipos: 0, buffs: [], goldens: 0, hurdles: 0, scams: 0,
      log: [], lastSeen: 0, buyQty: 1, created: 0, runId: SC.makeRunId(), stage: 0, look: { scene: 'auto', sky: 'day' }, maxStage: 0,
    };
  };

  /** Older saves used a different hiring order. Map counts and boosts by tier so nobody loses earning power. */
  SC.migrate = function (s) {
    if (s.v === 1) {
      const OLD = ['intern', 'granny', 'robot', 'llama', 'cat', 'hype', 'sheep', 'rocket', 'unicorn'];
      const NEW = ['sibling', 'robot', 'granny', 'intern', 'llama', 'cat', 'hype', 'sheep', 'rocket', 'unicorn']; // the v2 lineup
      const owned = {};
      OLD.forEach((id, i) => { if (s.owned[id]) owned[NEW[i]] = s.owned[id]; });
      const lvl = { 1: 1, 10: 5, 5: 5, 25: 25 };
      s.upgrades = s.upgrades.map((u) => {
        const m = /^(intern|granny|robot|llama|cat|hype|sheep|rocket|unicorn)(\d+)$/.exec(u);
        return m ? NEW[OLD.indexOf(m[1])] + (lvl[m[2]] || m[2]) : u;
      }).filter((u, i, a) => a.indexOf(u) === i && SC.UPGRADES.some((x) => x.id === u) || ['click1', 'click2', 'click3', 'hustle'].includes(u));
      s.owned = owned; s.v = 2;
    }
    SC.repairLeaks(s);
    return s;
  };
  /** Saves from before the new-startup fix could inherit the last company's politics, Legend crown and
   *  space battle. Undo anything this company can't have earned yet. */
  SC.repairLeaks = function (s) {
    const st = s.stage || 0, p = s.pol;
    if (s.legendCrowned && st < 7) s.legendCrowned = false;
    if (s.rexBeaten && st < 6) { s.rexBeaten = false; s.miracles = 0; }
    if (p && p.office > 0 && s.earned < SC.OFFICES[p.office].need) delete s.pol;
    else if (p && p.mixedUntil > (s.dayIndex || 0) + SC.MIXED_DAYS) p.mixedUntil = 0;
    if (s.comebacks && !s.ousters) s.comebacks = 0;
    // money-gated areas this company hasn't reached yet (politics, board scandals, investors...) close again
    for (const f of SC.FEATURES) if (!['shop', 'boosts', 'problems'].includes(f.id) && s.unlocked[f.id] && !f.when(s)) delete s.unlocked[f.id];
    if (s.pol && !SC.politicsOpen(s)) delete s.pol;
    return s;
  };

  SC.totalOwned = (s) => Object.values(s.owned).reduce((a, b) => a + b, 0);
  SC.cost = function (id, owned, qty) {
    const h = SC.hire(id); let t = 0;
    for (let i = 0; i < (qty || 1); i++) t += Math.ceil(h.cost * Math.pow(SC.GROWTH, owned + i));
    return t;
  };

  function activeBuffs(s, now) { return s.buffs.filter((b) => b.until > now); }
  SC.buffMult = (s, now, key) => activeBuffs(s, now).reduce((m, b) => m * (b[key] || 1), 1);

  SC.hireMult = function (s, id) {
    return SC.UPGRADES.filter((u) => u.kind === 'hire' && u.target === id && s.upgrades.includes(u.id)).reduce((m, u) => m * u.mult, 1);
  };
  /** Fame stars from past wins: the first 50 add 2% each (up to ×2), then each extra star adds a little less,
   *  so even a huge pile of stars gives a strong head start without making a new bedroom startup trivial. */
  SC.FAME_LINEAR = 50;
  SC.FAME_POWER = 0.3;
  SC.fameMult = function (s) {
    const n = Math.max(0, s.stars || 0), L = SC.FAME_LINEAR;
    return n <= L ? 1 + n * 0.02 : (1 + L * 0.02) * Math.pow(n / L, SC.FAME_POWER);
  };
  SC.globalMult = function (s) {
    let m = SC.UPGRADES.filter((u) => u.kind === 'all' && s.upgrades.includes(u.id)).reduce((a, u) => a * u.mult, 1);
    m *= SC.fameMult(s);               // fame from previous wins
    m *= Math.pow(SC.MOVE_PERK, SC.stageIdx(s)); // bigger offices
    if (SC.office(s) >= 4) m *= 1.5;   // President
    if (SC.office(s) >= 5) m *= 2;     // Galactic Chancellor
    if (s.legendCrowned) m *= SC.LEGEND_MULT; // you won everything
    m *= 1 + s.smartMoney * 0.1;       // advice from good investors
    if (s.mom.repaid) m *= 1.1;        // Mom's thank-you cookies
    return m;
  };
  const realMult = (s, kind) => SC.UPGRADES.filter((u) => u.kind === kind && s.upgrades.includes(u.id)).reduce((m, u) => m * u.mult, 1);
  SC.goldenSpeed = (s) => realMult(s, 'golden') * SC.campaignMult(s, 'golden'); // how much more often viral unicorns appear
  SC.pitchBonus = (s) => realMult(s, 'pitch');
  SC.leanMult = (s) => realMult(s, 'lean');     // a real CFO trims team costs   // bigger investor offers
  SC.hireCps = (s, id) => (s.problem && s.problem.id === id ? 0 : 1) * (s.owned[id] || 0) * SC.hire(id).cps * SC.hireMult(s, id) * SC.globalMult(s);
  SC.baseCps = (s) => SC.HIRES.reduce((t, h) => t + SC.hireCps(s, h.id), 0);
  SC.cps = (s, now) => SC.baseCps(s) * SC.buffMult(s, now, 'cps') * SC.campaignMult(s, 'all') * (s.ousted ? SC.OUST.mult : 1);
  /** Share of per-second money each tap also earns (Hustle Culture, Founder Mode, Bulby's corporate forms...). */
  SC.tapPct = (s) => (s.upgrades.includes('hustle') ? 0.02 : 0) + SC.UPGRADES.filter((u) => u.tapPct && s.upgrades.includes(u.id)).reduce((t, u) => t + u.tapPct, 0);
  /** Taps per second from autoclickers that are running right now. */
  SC.autoRate = function (s) {
    let r = 0; const t = s.gameTime || 0;
    for (const [key, c] of Object.entries(s.campaigns || {})) { const C = SC.CAMPAIGNS[key]; if (C && C[0] === 'auto' && c.until && t < c.until) r += C[1]; }
    return r;
  };
  SC.AUTO_PCT_SHARE = 0.25; // robot taps only get a quarter of the "share of per-second money" that your own taps do
  SC.clickValue = function (s, now, auto) {
    const m = SC.UPGRADES.filter((u) => u.kind === 'click' && s.upgrades.includes(u.id)).reduce((a, u) => a * u.mult, 1) * SC.campaignMult(s, 'click');
    let v = 1 * m * SC.fameMult(s);
    v += SC.baseCps(s) * SC.tapPct(s) * (auto ? SC.AUTO_PCT_SHARE : 1);
    return v * SC.buffMult(s, now, 'click') * (s.ousted ? SC.OUST.mult : 1);
  };

  function earn(s, n) { if (!(n > 0)) return; s.cash += n; s.earned += n; s.allTime += n; }
  SC.earn = earn;
  SC.spend = function (s, n) { s.cash = Math.max(0, s.cash - n); };
  SC.log = function (s, text, amount) { s.log.unshift({ text, amount: amount || 0 }); if (s.log.length > 40) s.log.length = 40; };

  SC.tick = function (s, dt, now) {
    if (s.finished) return;
    earn(s, SC.cps(s, now) * dt);
    const ar = SC.autoRate(s);
    if (ar > 0) { earn(s, SC.clickValue(s, now, true) * ar * dt); s.autoTaps = (s.autoTaps || 0) + ar * dt; }
    if (s.problem) { const l = Math.min(s.cash, s.problem.bleed * dt); s.cash -= l; s.problem.lost += l; }
    s.buffs = activeBuffs(s, now);
    SC.hypeDecay(s, dt, now);
    // the day clock only runs while you play (big jumps, e.g. a sleeping tab, don't fast-forward days)
    s.gameTime = (s.gameTime || 0) + Math.min(dt, 5);
    while (Math.floor(s.gameTime / SC.DAY) > s.dayIndex) { s.dayIndex++; SC.newDay(s, now); }
    for (const [key, c] of Object.entries(s.campaigns || {})) if (c.readyAt && !c.notified && s.gameTime >= c.readyAt) { c.notified = true; s.inbox.push({ type: 'campaignReady', key }); }
  };
  SC.day = (s) => (s.dayIndex || 0) + 1;
  SC.click = function (s, now) { const v = SC.clickValue(s, now); s.clicks++; earn(s, v); SC.hypeTap(s, now); return v; };

  // ------------------------------------------------------------------ hype meter: taps build hype, a full meter starts the Hype Train
  // It multiplies everyone's earnings, so tapping stays worth it however big the company gets.
  SC.HYPE = { perTap: 0.008, idle: 1.5, decay: 0.05, mult: 3, secs: 12, cooldown: 40 };
  SC.hypeState = (s) => (s.hype = s.hype || { v: 0, last: 0, until: 0, cool: 0, trains: 0 });
  SC.hypeTap = function (s, now) {
    if (!s.unlocked.hype) return null;
    const h = SC.hypeState(s);
    if (now < h.cool) return null;              // train running or cooling down
    h.v = Math.min(1, h.v + SC.HYPE.perTap); h.last = now;
    if (h.v < 1) return null;
    h.v = 0; h.until = now + SC.HYPE.secs; h.cool = h.until + SC.HYPE.cooldown; h.trains++;
    s.buffs.push({ label: `Hype Train! Everyone ×${SC.HYPE.mult}`, cps: SC.HYPE.mult, until: h.until, hype: true });
    return 'train';
  };
  SC.hypeDecay = function (s, dt, now) {
    const h = s.hype; if (!h || h.v <= 0) return;
    if (now - h.last > SC.HYPE.idle) h.v = Math.max(0, h.v - SC.HYPE.decay * dt);
  };

  SC.buy = function (s, id, qty) {
    const c = SC.cost(id, s.owned[id] || 0, qty || 1);
    if (s.cash < c) return false;
    s.cash -= c; s.owned[id] = (s.owned[id] || 0) + (qty || 1);
    return true;
  };
  // ------------------------------------------------------------------ firing (no refund, severance, awkward office)
  SC.FIRE_LINES = {
    sibling: 'Your sibling has told Mom. Dinner is going to be awkward.',
    robot: 'You cancelled the AI subscription. It wrote you a sad poem on the way out.',
    granny: 'You fired your own grandma. She still sent you a birthday card. With $5 in it.',
    intern: 'The intern left. So did all the snacks.',
    llama: 'The llama spat on the way out. Fair enough.',
    cat: 'The cat posted a 14-part story about it. Sponsors are confused.',
    dog: 'Paddington lay down by the door and refused to leave. Security carried him out. Very gently.',
    hype: 'The Podcast Bro is recording an episode about it called "Betrayal".',
    sheep: 'One less sheep. The servers are 3% less fluffy.',
    rocket: 'A Rocket Office was decommissioned. It is now a very expensive garden shed.',
    unicorn: 'You released a unicorn into the wild. It looked back once, majestically.',
    alien: 'The Alien Intern beamed back up. They left Earth a review: "3 stars. Good snacks."',
    clone: 'You fired yourself. It was weirdly emotional for both of you.',
    timetravel: 'The consultant left. They said they already knew this would happen.',
    dragon: 'The dragon left with 30% of the gold and 100% of the curtains (burnt).',
    wizard: 'The wizard vanished in a puff of smoke. The smoke alarm is still going.',
    multiverse: 'You sent a teammate back to their own universe. They left a postcard: "Weather is weird here too."',
    babybulby: 'A Baby Bulby went to live with its grandparents. It sends drawings of you. They are all lightbulbs.',
  };
  SC.AWKWARD = { mult: 0.9, secs: 30 };
  /** Severance: 10% of what that helper costs to hire right now. You get nothing back for them. */
  SC.severance = (s, id) => Math.max(1, Math.round(SC.cost(id, Math.max(0, (s.owned[id] || 0) - 1), 1) * 0.1));
  /** Severance for letting `count` of them go (each one is priced at the team size when they leave). */
  SC.severanceFor = function (s, id, count) {
    const own = s.owned[id] || 0; let t = 0;
    for (let k = 0; k < Math.min(count, own); k++) t += Math.max(1, Math.round(SC.cost(id, own - 1 - k, 1) * 0.1));
    return t;
  };
  /** Let `count` helpers go (default 1). If one of them had the problem, the problem leaves with them. */
  SC.fire = function (s, id, now, count) {
    const n = s.owned[id] || 0; count = Math.max(1, Math.min(n, Math.floor(count || 1)));
    if (n < 1) return null;
    const pay = SC.severanceFor(s, id, count); if (s.cash < pay) return null;
    s.cash -= pay; s.owned[id] = n - count; s.fired = (s.fired || 0) + count;
    const cancelled = !!(s.problem && s.problem.id === id);
    if (cancelled) s.problem = null;
    s.buffs.push({ label: 'Awkward office', cps: SC.AWKWARD.mult, until: (now || 0) + SC.AWKWARD.secs });
    SC.log(s, `Let go: ${count} × ${SC.hire(id).name} (severance)`, -pay);
    return { id, count, pay, cancelled, line: SC.FIRE_LINES[id] || 'They packed their desk into a small box.' };
  };
  /** What one helper earns and costs, all per game day (1 day = 1 minute of play) so they can be compared. */
  SC.hireEcon = function (s, id) {
    const h = SC.hire(id), m = SC.hireMult(s, id), perSec = h.cps * m * SC.globalMult(s);
    const perDay = perSec * SC.DAY, upkeepDay = s.unlocked.bills ? h.cps * SC.UPKEEP[id] * Math.sqrt(m) * SC.DAY * SC.leanMult(s) : 0;
    const taxDay = s.unlocked.bills ? perDay * SC.taxRate(s) : 0;
    return { perSec, perDay, upkeepDay, taxDay, profitDay: perDay - upkeepDay - taxDay };
  };
  /** A hire is visible once this company is close to affording it or already owns one; the next one shows as a mystery. */
  SC.hireVisibility = function (s) {
    let shownLocked = false;
    return SC.HIRES.map((h) => {
      if ((s.owned[h.id] || 0) > 0 || s.earned >= h.cost * 0.6) return 'shown';
      if (!shownLocked) { shownLocked = true; return 'mystery'; }
      return 'hidden';
    });
  };
  SC.availableUpgrades = (s) => SC.UPGRADES.filter((u) => !s.upgrades.includes(u.id) && u.req(s)).sort((a, b) => a.cost - b.cost);
  /** Buy a boost. Real-life moves roll for success: you pay either way, and a failed move stays on the list. */
  SC.buyUpgrade = function (s, id, rng) {
    const u = SC.UPGRADES.find((x) => x.id === id);
    if (!u || s.upgrades.includes(id) || !u.req(s) || s.cash < u.cost) return false;
    s.cash -= u.cost;
    if (u.real) {
      const chance = SC.realChance(s, u.art);
      if ((rng || Math.random)() >= chance) {
        s.realFails = s.realFails || {}; s.realFails[u.art] = (s.realFails[u.art] || 0) + 1;
        SC.log(s, `${u.name} (didn't work)`, -u.cost);
        return { real: true, success: false, text: SC.REAL_ODDS[u.art][1], next: SC.realChance(s, u.art) };
      }
      if ((s.realFails || {})[u.art]) s.failedThenWon = true;
      s.upgrades.push(id); SC.log(s, u.name, -u.cost);
      return { real: true, success: true };
    }
    s.upgrades.push(id); return true;
  };

  SC.checkUnlocks = function (s) {
    const fresh = [];
    for (const f of SC.FEATURES) if (!s.unlocked[f.id] && f.when(s)) { s.unlocked[f.id] = true; fresh.push(f.id); if (f.id === 'bills') s.billsStart = s.dayIndex; }
    return fresh;
  };

  // ------------------------------------------------------------------ Bank of Mom & Dad (one time only, ever)
  SC.momOffer = (s) => Math.max(1000, Math.round(SC.baseCps(s) * 600 / 100) * 100);
  SC.borrowMom = function (s, now) {
    if (s.mom.borrowed) return null;
    const amt = SC.momOffer(s);
    s.mom = { borrowed: true, amount: amt, repaid: false, at: now, nags: 0 };
    s.cash += amt; // a loan is not "earned" money
    SC.log(s, 'Loan from Mom & Dad', amt);
    return amt;
  };
  SC.repayMom = function (s) {
    if (!s.mom.borrowed || s.mom.repaid || s.cash < s.mom.amount) return false;
    s.cash -= s.mom.amount; s.mom.repaid = true;
    SC.log(s, 'Paid back Mom & Dad :heart:', -s.mom.amount);
    return true;
  };
  SC.MOM_NAGS = [
    'Hi sweetie! No pressure about the money. Your cousin just bought a house. Anyway, love you.',
    'Dad wants to know if the "startup" has a dental plan.',
    'I told the whole church you\'re a CEO now. Please don\'t make me a liar.',
    'Just checking the loan is still alive :smile: Are you eating vegetables?',
    'Your father says "a loan is a loan". I say pay us back in grandchildren. Either is fine.',
    'Saw a TikTok about startups failing. Thinking of you!! :heart:',
    'Remember when you borrowed my car and returned it with no gas? Just a fun memory. No reason.',
  ];
  SC.MOM_NICE = [
    'Proud of you, honey! Wear a jacket, it\'s cold.',
    'Your father figured out how to send little pictures :unicorn::unicorn::unicorn: He means "good job".',
    'Is that "AI" thing a boy you\'re seeing? Dad is confused.',
  ];

  // ------------------------------------------------------------------ viral moments (golden unicorn)
  SC.goldenReward = function (s, now, rng) {
    rng = rng || Math.random;
    s.goldens++;
    const r = rng();
    if (r < 0.45) { s.buffs.push({ label: 'Viral! Earning ×7', cps: 7, until: now + 30 }); return { text: 'You went VIRAL! Everything earns ×7 for 30 seconds!' }; }
    if (r < 0.75) {
      const amt = Math.max(13, Math.min(s.cash * 0.15, SC.baseCps(s) * 900)) + 13;
      earn(s, amt); return { text: `A celebrity reposted you! +${SC.fmt(amt)}`, amount: amt };
    }
    s.buffs.push({ label: 'Tap storm! Taps ×50', click: 50, until: now + 15 }); return { text: 'Tap storm! Every tap on your idea earns ×50 for 15 seconds. TAP TAP TAP!' };
  };

  // ------------------------------------------------------------------ investors (sell slices of the pie)
  SC.PITCH_COOLDOWN = 60;
  SC.INVESTORS = [
    { id: 'angel', name: 'Grandpa Angel', pct: 5, secs: 900, blurb: 'A kind retired dentist. Asks nothing, believes in you.' },
    { id: 'shark', name: 'Sharkey Ventures', pct: 15, secs: 2700, smart: true, blurb: 'Big cheque, big teeth. His advice makes everyone 10% better.' },
    { id: 'kevin', name: 'Crypto Kevin', pct: 25, secs: 6000, risky: true, blurb: 'Huge offer. Pays in "vibes" half the time. Wears sunglasses indoors.' },
  ];
  SC.pitchReady = (s, now) => now - s.lastPitch >= SC.PITCH_COOLDOWN;
  SC.offers = (s) => SC.INVESTORS.map((i) => ({ ...i, amount: Math.max(5000, Math.round(SC.baseCps(s) * i.secs * SC.pitchBonus(s) / 10) * 10), ok: s.ownership - i.pct >= 10 }));
  SC.takeDeal = function (s, id, now, rng) {
    rng = rng || Math.random;
    const o = SC.offers(s).find((x) => x.id === id);
    if (!o || !o.ok || !SC.pitchReady(s, now)) return null;
    s.lastPitch = now; s.deals++;
    s.ownership = Math.round((s.ownership * (1 - o.pct / 100)) * 10) / 10;
    let amt = o.amount, note = '';
    if (o.risky && rng() < 0.5) { amt = Math.round(amt * 0.3); note = ' Kevin paid mostly in "vibes" and one NFT of a frog. You got 30%.'; }
    if (o.smart) s.smartMoney++;
    s.cash += amt;
    SC.log(s, `Investment from ${o.name}`, amt);
    return { amount: amt, text: `${o.name} invested ${SC.fmt(amt)} for ${o.pct}% of your company.${note}` };
  };

  // ------------------------------------------------------------------ going public (prestige)
  SC.valuation = (s) => Math.max(s.earned * 2, SC.baseCps(s) * 3600 * 24 * 30);
  SC.starsFor = (s) => Math.floor(10 * Math.cbrt(s.earned / 1e9) * s.ownership / 100);
  SC.ipo = function (s) {
    if (s.earned < 1e9) return null;
    const f = SC.endRun(s, 'ipo');
    SC.newRun(s);
    return { gain: f.gain, payout: f.payout };
  };

  // ------------------------------------------------------------------ days, expenses and bills
  SC.DAY = 60;           // one in-game day = one minute of play
  SC.BILL_EVERY = 5;     // a new batch of bills every 5 days
  SC.BILL_DUE = 10;      // 10 days to pay each bill
  SC.LATE_RATE = 0.03;   // 3% interest added every day a bill is overdue
  SC.BANKRUPT_AFTER = 15; // a bill this many days overdue sinks the company
  SC.TAX = 0.1;          // taxes: 10% of what you earn
  // what each helper costs to keep, as a share of what they earn before boosts
  SC.UPKEEP = { sibling: 0.3, robot: 0.35, granny: 0.3, intern: 0.3, llama: 0.3, cat: 0.3, dog: 0.3, hype: 0.3, sheep: 0.3, rocket: 0.3, unicorn: 0.3, alien: 0.3, clone: 0.3, timetravel: 0.3, dragon: 0.3, wizard: 0.3, multiverse: 0.3, babybulby: 0.3 };
  SC.UPKEEP_WHAT = { sibling: 'snacks', robot: 'AI subscription', granny: 'tea & biscuits', intern: 'pizza', llama: 'hay', cat: 'tuna', dog: 'treats & belly rubs', hype: 'studio hire', sheep: 'electricity', rocket: 'rocket fuel', unicorn: 'rainbow polish', alien: 'space snacks', clone: 'your salary (again)', timetravel: 'time fuel', dragon: 'gold coins', wizard: 'eye of newt', multiverse: 'portal fuel', babybulby: 'juice boxes' };
  // rent per day for each office (the bedroom is free: Mom pays)
  SC.RENT = [0, 60, 1500, 40000, 1.5e6, 6e7, 2.5e9, 1e11];
  SC.costs = function (s) {
    // better-trained staff cost more too (their pay grows more slowly than their output)
    const team = SC.HIRES.reduce((t, h) => t + (s.owned[h.id] || 0) * h.cps * SC.UPKEEP[h.id] * Math.sqrt(SC.hireMult(s, h.id)) * SC.DAY, 0) * SC.leanMult(s);
    const rent = SC.RENT[SC.stageIdx(s)] * (SC.office(s) >= 1 ? 0.75 : 1);
    const tax = SC.incomePerDay(s) * SC.taxRate(s);
    return { rent, team, tax, total: rent + team + tax };
  };
  SC.incomePerDay = (s) => SC.baseCps(s) * SC.DAY;
  SC.owed = (s) => s.bills.filter((b) => !b.paid).reduce((t, b) => t + b.amount, 0);
  SC.overdueDays = (s, b) => Math.max(0, SC.day(s) - b.due);

  SC.newDay = function (s, now) {
    SC.polDay(s);
    const income = s.earned - (s.dayEarned0 || 0);
    s.dayEarned0 = s.earned;
    if (!s.unlocked.bills) return;
    if (s.billsStart == null) s.billsStart = s.dayIndex - 1;
    const c = SC.costs(s);
    const taxNow = income * SC.taxRate(s);
    s.days.push({ day: s.dayIndex, income, costs: c.rent + c.team + taxNow }); if (s.days.length > 30) s.days.shift();
    s.accrue.rent += c.rent; s.accrue.team += c.team; s.accrue.tax = (s.accrue.tax || 0) + taxNow;
    const realCosts = c.rent + c.team + taxNow;
    const day = SC.day(s);
    // late interest on anything overdue
    for (const b of s.bills) if (!b.paid && day > b.due) { const add = b.amount * SC.LATE_RATE; b.amount += add; b.interest += add; if (day - b.due === 1) s.inbox.push({ type: 'overdue', id: b.id }); if (day - b.due === 10) s.inbox.push({ type: 'final', id: b.id }); }
    // a new batch of bills every few days
    if ((s.dayIndex - s.billsStart) % SC.BILL_EVERY === 0) {
      const fresh = [];
      const from = day - SC.BILL_EVERY, to = day - 1;
      if (s.accrue.rent >= 1) fresh.push({ name: `Rent: ${SC.STAGES[SC.stageIdx(s)].name}`, kind: 'rent', amount: s.accrue.rent });
      if (s.accrue.team >= 1) fresh.push({ name: 'Team costs', kind: 'team', amount: s.accrue.team });
      if (s.accrue.tax >= 1) fresh.push({ name: 'Taxes on income', kind: 'tax', amount: s.accrue.tax });
      for (const f of fresh) s.bills.push({ id: 'B' + s.billSeq++, ...f, amount: Math.ceil(f.amount), interest: 0, issued: day, due: day + SC.BILL_DUE, period: `days ${Math.max(1, from)}–${to}`, paid: false });
      s.accrue = { rent: 0, team: 0, tax: 0 };
      if (fresh.length) s.inbox.push({ type: 'bills', total: fresh.reduce((t, f) => t + Math.ceil(f.amount), 0) });
    }
    // the bookkeeper pays on the due date
    if (s.upgrades.includes('bookkeeper')) for (const b of s.bills) if (!b.paid && day >= b.due && s.cash >= b.amount) SC.payBill(s, b.id);
    s.bills = s.bills.filter((b) => !b.paid || day - b.paidDay < 15);
    // profit streak: earned more than it cost today, with nothing overdue
    const overdue = s.bills.some((b) => !b.paid && day > b.due);
    s.profitStreak = income >= realCosts && !overdue ? (s.profitStreak || 0) + 1 : 0;
    // endings
    if (s.bills.some((b) => !b.paid && day - b.due >= SC.BANKRUPT_AFTER)) s.inbox.push({ type: 'bankrupt' });
    if (SC.stageIdx(s) >= 4 && s.profitStreak >= SC.PROFIT_DAYS && !s.profitOffered) { s.profitOffered = true; s.inbox.push({ type: 'profitable' }); }
    if (s.earned >= SC.ACQ_AT && !s.acqOffer && s.dayIndex >= (s.acqCooldown || 0) && Math.random() < 0.12) {
      const buyers = ['MegaCorp', 'Sharkey Ventures (yes, him again)', 'A mysterious billionaire in a hoodie', 'Globo Industries'];
      s.acqOffer = { buyer: buyers[Math.floor(Math.random() * buyers.length)], price: Math.round(SC.valuation(s) * (0.8 + Math.random() * 0.6)), negotiated: false };
      s.inbox.push({ type: 'acquisition' });
    }
  };
  // ------------------------------------------------------------------ the goal (what the player is working towards)
  SC.ACQ_AT = 5e7;   // buyers start making offers
  SC.IPO_AT = 1e9;   // you can go public (also Skyscraper HQ)
  SC.PROFIT_DAYS = 10;
  SC.ROADMAP = [
    { at: 0, label: 'Your Bedroom', icon: 'bed', stage: 0 },
    { at: 1000, label: 'The Garage', icon: 'car', stage: 1 },
    { at: 1e5, label: 'Co-working Space', icon: 'plant', stage: 2 },
    { at: 1e7, label: 'A Real Office', icon: 'office', stage: 3 },
    { at: 5e7, label: 'Buyers notice you', icon: 'handshake' },
    { at: 1e9, label: 'Skyscraper HQ', icon: 'city', stage: 4 },
    { at: 1e11, label: 'Moon Base', icon: 'moon', stage: 5 },
    { at: 1e13, label: 'Mars Colony', icon: 'mars', stage: 6 },
    { at: 1e15, label: 'Galactic HQ', icon: 'galaxy', stage: 7 },
  ];
  /** The very next thing to aim for, with progress from the previous step (0..1). */
  /** A place counts once you've moved in; other steps once you've earned enough. */
  SC.roadDone = (s, r) => (r.stage != null ? SC.stageIdx(s) >= r.stage : s.earned >= r.at);
  SC.nextGoal = function (s) {
    const R = SC.ROADMAP;
    for (let i = 1; i < R.length; i++) {
      if (!SC.roadDone(s, R[i])) {
        const prev = R[i - 1].at, canMove = R[i].stage != null && s.earned >= R[i].at;
        return { i, label: canMove ? `Move to ${R[i].label}` : R[i].label, target: R[i].at, move: canMove, pct: Math.max(0, Math.min(1, (s.earned - prev) / (R[i].at - prev))) };
      }
    }
    return { i: R.length, label: 'Choose how to win', target: 0, pct: 1, done: true };
  };
  /** The three ways to win, with how close you are. */
  SC.winPaths = function (s) {
    const streak = s.profitStreak || 0, big = s.earned >= SC.IPO_AT, tower = SC.stageIdx(s) >= 4;
    return [
      { id: 'acquired', title: 'Get bought', how: `Earn ${SC.fmt(SC.ACQ_AT)} in total. Big companies then start making offers. Say yes to one and you win.`,
        pct: Math.min(1, s.earned / SC.ACQ_AT), ready: !!s.acqOffer,
        status: s.acqOffer ? `${s.acqOffer.buyer} made you an offer!` : s.earned >= SC.ACQ_AT ? 'Buyers are watching. An offer can arrive any day.' : `${SC.fmt(s.earned)} of ${SC.fmt(SC.ACQ_AT)}` },
      { id: 'ipo', title: 'Go public (IPO)', how: `Earn ${SC.fmt(SC.IPO_AT)} in total. Then ring the bell at the stock exchange and you win.`,
        pct: Math.min(1, s.earned / SC.IPO_AT), ready: big,
        status: big ? 'Ready! Ring the bell whenever you like.' : `${SC.fmt(s.earned)} of ${SC.fmt(SC.IPO_AT)}` },
      { id: 'profitable', title: 'Profitable Empire', how: `Move into Skyscraper HQ (from ${SC.fmt(SC.IPO_AT)} earned), then earn more than you spend for ${SC.PROFIT_DAYS} days in a row with no late bills.`,
        pct: tower ? 0.5 + 0.5 * Math.min(1, streak / SC.PROFIT_DAYS) : 0.5 * Math.min(1, s.earned / SC.IPO_AT), ready: tower && streak >= SC.PROFIT_DAYS,
        status: tower ? `Profit streak: ${Math.min(streak, SC.PROFIT_DAYS)} of ${SC.PROFIT_DAYS} days` : big ? 'Step 1: move into Skyscraper HQ' : `Step 1: ${SC.fmt(s.earned)} of ${SC.fmt(SC.IPO_AT)}` },
    ];
  };

  // ------------------------------------------------------------------ the true ending: win your country, a religion and the business
  SC.LEGEND_BONUS = 3;   // a legendary exit is valued at 3x your share
  SC.legendChecks = (s) => [
    { id: 'business', label: 'The business', how: 'Own Galactic HQ', done: SC.stageIdx(s) >= 7 },
    { id: 'religion', label: 'A religion', how: 'Get saved by a miracle in the space battle, or found the Church of Bulby', done: (s.miracles || 0) > 0 || s.upgrades.includes('real_church') },
    { id: 'country', label: 'Your country', how: `Be President (or higher) with 100% approval${s.pol && s.pol.entered ? ` (now ${Math.round(s.pol.approval)}%)` : ''}`, done: SC.office(s) >= 4 && (s.pol || {}).approval >= 100 },
  ];
  SC.legendReady = (s) => !s.finished && SC.legendChecks(s).every((c) => c.done);
  /** Winning everything doesn't have to end the game: you're crowned a Legend (a lasting bonus) and can retire whenever you like. */
  SC.LEGEND_MULT = 1.5;
  SC.crownLegend = (s) => { if (s.legendCrowned || !SC.legendReady(s)) return false; s.legendCrowned = true; s.legends = (s.legends || 0) + 1; return true; };
  SC.claimLegend = (s) => (!s.finished && (s.legendCrowned || SC.legendReady(s)) ? SC.endRun(s, 'legend', SC.valuation(s) * s.ownership / 100 * SC.LEGEND_BONUS) : null);
  SC.acceptAcquisition = function (s) { if (!s.acqOffer) return null; const o = s.acqOffer; s.acqOffer = null; return SC.endRun(s, 'acquired', o.price * s.ownership / 100); };
  SC.declineAcquisition = function (s) { s.acqOffer = null; s.acqCooldown = s.dayIndex + 8; };
  SC.negotiateAcquisition = function (s, rng) {
    const o = s.acqOffer; if (!o || o.negotiated) return null;
    o.negotiated = true;
    if ((rng || Math.random)() < 0.5) { o.price = Math.round(o.price * 1.3); return true; }
    s.acqOffer = null; s.acqCooldown = s.dayIndex + 8; return false;
  };
  // ------------------------------------------------------------------ repeatable campaigns
  SC.campaignCost = (s, key) => Math.ceil(Math.max(SC.move(key)[2], Math.ceil(SC.incomePerDay(s) * SC.CAMPAIGNS[key][4] / 10) * 10) * (SC.office(s) >= 2 ? 0.75 : 1));
  SC.campaignInfo = function (s, key) {
    const c = (s.campaigns || {})[key] || {}, t = s.gameTime || 0, base = SC.move(key)[2];
    return {
      unlocked: s.earned >= base * 0.5,
      active: !!c.until && t < c.until, activeLeft: c.until ? Math.max(0, (c.until - t) / SC.DAY) : 0,
      ready: !c.readyAt || t >= c.readyAt, readyIn: c.readyAt ? Math.max(0, (c.readyAt - t) / SC.DAY) : 0,
      runs: c.runs || 0,
    };
  };
  /** Product of the boosts from campaigns that are running right now, for one kind of effect. */
  SC.campaignMult = function (s, effect) {
    let m = 1; const t = s.gameTime || 0;
    for (const [key, c] of Object.entries(s.campaigns || {})) { const C = SC.CAMPAIGNS[key]; if (C && C[0] === effect && c.until && t < c.until) m *= C[1]; }
    return m;
  };
  SC.campaignEffect = function (key) {
    const [eff, m, days] = SC.CAMPAIGNS[key];
    const len = `for ${days} day${days === 1 ? '' : 's'}`;
    if (eff === 'all') return `Everyone earns ×${m} ${len}`;
    if (eff === 'click') return `Taps earn ×${m} ${len}`;
    if (eff === 'golden') return `Viral unicorns show up ${m}× as often ${len}`;
    if (eff === 'auto') return `Taps Bulby for you ${m} times a second ${len}`;
    return `Instant cash: about ${m >= 1 ? `${m} day${m === 1 ? '' : 's'}` : 'half a day'} of income`;
  };
  SC.runCampaign = function (s, key, rng) {
    const info = SC.campaignInfo(s, key), cost = SC.campaignCost(s, key);
    if (!info.unlocked || !info.ready || info.active || s.cash < cost) return null;
    s.cash -= cost;
    s.campaigns = s.campaigns || {};
    const c = s.campaigns[key] = s.campaigns[key] || {};
    const [eff, m, days, cooldown] = SC.CAMPAIGNS[key], t = s.gameTime || 0, name = SC.move(key)[1];
    if ((rng || Math.random)() >= SC.realChance(s, key)) {
      s.realFails = s.realFails || {}; s.realFails[key] = (s.realFails[key] || 0) + 1;
      SC.log(s, `${name} (didn't work)`, -cost);
      return { success: false, cost, text: SC.REAL_ODDS[key][1], next: SC.realChance(s, key) };
    }
    if ((s.realFails || {})[key]) s.failedThenWon = true;
    c.runs = (c.runs || 0) + 1; s.campaignWins = (s.campaignWins || 0) + 1;
    c.readyAt = t + cooldown * SC.DAY; c.notified = false;
    let cash = 0;
    if (eff === 'cash') { cash = Math.max(50, SC.incomePerDay(s) * m); SC.earn(s, cash); } else c.until = t + days * SC.DAY;
    SC.log(s, name, cash ? cash - cost : -cost);
    return { success: true, cost, cash, cooldown };
  };

  SC.payBill = function (s, id) {
    const b = s.bills.find((x) => x.id === id);
    if (!b || b.paid || s.cash < b.amount) return false;
    s.cash -= b.amount; b.paid = true; b.paidDay = SC.day(s);
    if (SC.day(s) <= b.due) s.billsOnTime = (s.billsOnTime || 0) + 1;
    SC.log(s, `Paid bill: ${b.name}`, -b.amount);
    return true;
  };
  SC.payAll = function (s) {
    let n = 0;
    for (const b of s.bills.filter((x) => !x.paid).sort((a, c) => a.due - c.due)) if (SC.payBill(s, b.id)) n++;
    return n;
  };

  // ------------------------------------------------------------------ the end of a run
  SC.ENDINGS = {
    profitable: { win: true, title: 'Profitable Empire', text: 'Your company makes more than it spends, every single day, at a massive scale. You never need an investor again. That\'s the dream most founders never reach.' },
    acquired: { win: true, title: 'Acquired!', text: 'A bigger company bought your startup. You signed a lot of papers, cried a little, and bought Mom a house.' },
    ipo: { win: true, title: 'You went public!', text: 'You rang the bell at the stock exchange. Now strangers can buy a piece of your company, and your grandma checks the stock price every 5 minutes.' },
    retired: { win: true, title: 'Cashed out early', text: 'You sold to a small local buyer who paid fast but only paid half. You bought a boat. A small one. It\'s called "Pivot".' },
    legend: { win: true, title: 'You Won Everything', text: 'Country: you\'re the President, and literally everyone approves. Religion: you were personally rescued by a miracle in space (or you started your own, which the lawyers say also counts). Business: you own a galaxy. Historians are calling it "a lot". Grandma says she is "a bit proud". Elok has deleted his account and moved to a smaller, sadder galaxy.' },
    bankrupt: { win: false, title: 'Bankrupt', text: 'The bills piled up faster than the money came in. Most startups end this way. Every great founder has a story like this. Try again, and watch those bills!' },
  };
  SC.endRun = function (s, type, payout) {
    if (s.finished) return s.finished;
    const E = SC.ENDINGS[type];
    payout = payout == null ? SC.valuation(s) * s.ownership / 100 : payout;
    const gain = E.win ? Math.max(1, Math.floor(10 * Math.cbrt(payout / 1e9))) : 0;
    s.finished = { type, title: E.title, text: E.text, win: E.win, payout: E.win ? payout : 0, gain, day: SC.day(s), ownership: s.ownership, earned: s.earned, runId: s.runId, company: s.name };
    if (type === 'ipo') s.ipos++;
    if (type === 'acquired') s.acquisitions = (s.acquisitions || 0) + 1;
    if (type === 'profitable') s.empires = (s.empires || 0) + 1;
    if (type === 'legend') { if (!s.legendCrowned) s.legends = (s.legends || 0) + 1; s.finished.gain *= 2; }
    return s.finished;
  };
  /** Cash out early: a quick sale to a small buyer at half your share of the company's value. */
  SC.CASHOUT_AT = 1e5;
  SC.CASHOUT_SHARE = 0.5;
  SC.canCashOut = (s) => !s.finished && s.earned >= SC.CASHOUT_AT;
  SC.cashOutValue = (s) => SC.valuation(s) * s.ownership / 100 * SC.CASHOUT_SHARE;
  SC.cashOut = (s) => (SC.canCashOut(s) ? SC.endRun(s, 'retired', SC.cashOutValue(s)) : null);
  /** Start a new company, keeping fame, trophies and what you've learned. */
  SC.newRun = function (s) {
    const f = s.finished || { gain: 0 };
    // Lifetime things carry over; everything else (politics, the Legend crown, the space battle, scandals...) starts fresh.
    const keep = { legends: s.legends, duelWins: s.duelWins, fired: s.fired, name: s.name, allTime: s.allTime, stars: s.stars + f.gain, ipos: s.ipos, acquisitions: s.acquisitions, empires: s.empires, achievements: s.achievements, tutorials: s.tutorials, mom: s.mom, unlocked: s.unlocked && s.unlocked.trophies ? { trophies: true } : {}, goldens: s.goldens, hurdles: s.hurdles, scams: s.scams, problemsFixed: s.problemsFixed, billsOnTime: s.billsOnTime, buyQty: s.buyQty, created: s.created, visited: s.visited, look: s.look, maxStage: s.maxStage };
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, SC.newState(keep.name), keep);
    s.lastPitch = -1e9;
    return f;
  };

  // ------------------------------------------------------------------ hurdles (funny, but real lessons underneath)
  // run(g) mutates state through helpers and returns a result line.
  SC.HURDLES = [
    { id: 'oldposts', who: 'hype', title: 'The opposition dug up your old posts', text: 'Including one from 2009 that just says "taxes are for nerds". It\'s trending.', min: (s) => SC.office(s) >= 1,
      choices: [
        { label: 'Apologise properly', run: (g) => { g.approval(-5); return 'A calm, honest apology. People mostly move on. −5 approval.'; } },
        { label: 'Say you were hacked', run: (g) => { if (g.chance(0.4)) { g.approval(5); return 'Somehow everyone believed you. +5 approval.'; } g.approval(-20); return 'The "hacker" was clearly you. Nobody believed it. −20 approval.'; } },
      ], tip: 'Real life tip: everything you post can come back years later. When you get it wrong, own it quickly and honestly.' },
    { id: 'pothole', who: 'llama', title: 'A pothole has been named after you', text: 'Locals call it "the founder". The Sales Llama fell in it twice.', min: (s) => SC.office(s) >= 1,
      choices: [
        { label: 'Fix it with company money', run: (g) => { g.pay(g.secs(120)); g.approval(10); return 'Smooth road, happy voters, grateful llama. +10 approval.'; } },
        { label: 'Leave it, it\'s character', run: (g) => { g.approval(-10); return 'A local news crew filmed it for a week. −10 approval.'; } },
      ], tip: 'Real life tip: people judge leaders on small, visible things. Fix the potholes.' },
    { id: 'takeover', who: 'unicorn', title: 'A hostile takeover attempt!', text: 'MegaCorp is quietly buying up your company. Their CEO sent you a fruit basket. It\'s a threat.', min: (s) => s.earned > 1e9,
      choices: [
        { label: 'Fight it with lawyers', run: (g) => { g.pay(g.secs(300)); g.buff('Defended!', 1.5, 60); return 'Your lawyers win. Expensive, but the team is fired up: everything ×1.5 for 60s.'; } },
        { label: 'Charm their CEO', run: (g) => { if (g.chance(0.5)) { g.gain(g.secs(900)); return 'You became golf buddies. They invest instead of taking over!'; } g.buff('Distracted', 0.5, 60); return 'You lost at golf and the deal talks drag on. Everything at half speed for 60s.'; } },
      ], tip: 'Real life tip: keep enough control of your company (and a friendly board) so nobody can take it from you.' },
    { id: 'crash', who: 'hype', title: 'The stock market crashed!', text: 'Everyone is panicking. The Podcast Bro is recording an emergency episode from under his desk.', min: (s) => s.earned > 5e8,
      choices: [
        { label: 'Panic and sell everything', run: (g) => { g.lose(0.15); return 'You sold at the very bottom. A classic. Lost 15% of your cash.'; } },
        { label: 'Stay calm and keep building', run: (g) => { g.buff('Steady hands', 1.5, 90); return 'Customers notice you are still here. Everything ×1.5 for 90s.'; } },
      ], tip: 'Real life tip: many great companies were built during downturns. Keep your runway, stay calm and keep shipping.' },
    { id: 'rexpost', who: 'rocket', title: 'Elok posted about you', text: 'He replied "interesting" under your launch video. Nobody knows what it means.', min: (s) => s.earned >= 1e11,
      choices: [
        { label: 'Reply with a meme', run: (g) => { if (g.chance(0.5)) { g.gain(g.secs(1800)); return 'He liked it and posted a rocket emoji. Sales go to the moon (you are already there).'; } g.lose(0.1); return 'He blocked you. His fans left 40,000 one-star reviews. Lost 10% of your cash.'; } },
        { label: 'Ignore it', run: (g) => { g.buff('Unbothered', 1.2, 60); return 'Smart. The internet forgot by lunchtime. Everything ×1.2 for 60s.'; } },
      ], tip: 'Real life tip: one celebrity post can make or break a week. Build a business that doesn\'t depend on anyone\'s mood.' },
    { id: 'aliens', who: 'alien', title: 'Aliens want to invest', text: 'They offer a trillion space-dollars in exchange for Grandma\'s secret cookie recipe.', min: (s) => s.earned >= 1e13 || (s.owned.alien || 0) > 0,
      choices: [
        { label: 'Take the deal', run: (g) => { if (g.chance(0.6)) { g.gain(g.secs(3600)); return 'They paid! Space-dollars convert at a great rate.'; } g.lose(0.1); return 'Space-dollars turned out to be glitter. Grandma is not speaking to you.'; } },
        { label: 'Protect the recipe', run: (g) => { g.buff('Grandma is proud', 1.5, 90); return 'Grandma baked everyone cookies. Morale is through the roof: everything ×1.5 for 90s.'; } },
      ], tip: 'Real life tip: read the fine print on every deal, especially what you give away. Some things are worth more than money.' },
    { id: 'nap', who: 'granny', title: 'Grandma fell asleep on the keyboard', text: 'She typed "zzzzzzzz" 40,000 times and accidentally shipped it to customers.', min: (s) => s.owned.granny > 0,
      choices: [
        { label: 'Let her nap, roll it back', run: (g) => { g.lose(0.05); return 'Rolled back. A few customers liked "zzzz mode", weirdly.'; } },
        { label: 'Wake her with fresh cookies', run: (g) => { g.pay(g.secs(30)); g.buff('Cookie power', 2, 60); return 'She\'s wide awake and coding like it\'s 1985. Everything ×2 for 60s!'; } },
      ], tip: 'Real life tip: always have a quick "undo" (rollback) for anything you release.' },
    { id: 'flyingcar', who: 'robot', title: 'Your AI agent promised a flying car', text: 'A customer was told your app "comes with a free flying car". They would like their flying car.', min: (s) => s.owned.robot > 0,
      choices: [
        { label: 'Apologise and give a discount', run: (g) => { g.lose(0.08); return 'They\'re disappointed but stay. You add a human to check the AI\'s promises.'; } },
        { label: 'Build the flying car', run: (g) => { if (g.chance(0.2)) { g.gain(g.secs(1800)); return 'It... actually worked?! Flying car orders are pouring in!'; } g.lose(0.25); return 'It did not fly. It barely drove. That was expensive.'; } },
      ], tip: 'Real life tip: AI agents are powerful helpers, but a human should double-check what they promise.' },
    { id: 'scam', who: 'mom', title: '"URGENT: It\'s your CEO, buy 50 gift cards"', text: 'An email from "the boss" (you are the boss) asks you to buy gift cards right now and send the codes.', min: () => true, scam: true,
      choices: [
        { label: 'Buy the gift cards, fast!', run: (g) => { g.lose(0.2); return 'It was a scammer. Your money is now a stranger\'s gift cards.'; } },
        { label: 'That\'s a scam. Report it.', run: (g) => { g.s.scams++; g.gain(g.secs(120)); return 'Correct! The bank thanks you with a little reward. :detective:'; } },
      ], tip: 'Real life tip: urgent requests for gift cards or "new bank details" are almost always scams. Check by phone.' },
    { id: 'tiktok', who: 'sibling', title: 'Your little sibling went live on TikTok', text: 'From your office. Showing the company password on a sticky note. 40,000 people are watching.', min: (s) => s.owned.sibling > 0,
      choices: [
        { label: 'Change every password, now', run: (g) => { g.pay(g.secs(45)); return 'All locked down. Your sibling lost "followers" and is furious with you.'; } },
        { label: 'Lean in: make them the mascot', run: (g) => { if (g.chance(0.5)) { g.gain(g.secs(500)); return 'The video goes viral. Sign-ups everywhere! Still, change that password.'; } g.lose(0.15); return 'A stranger logged in and ordered 900 pizzas on the company card.'; } },
      ], tip: 'Real life tip: family helpers are great, but keep passwords in a password manager, not on sticky notes.' },
    { id: 'cloud', who: 'sheep', title: 'The cloud bill exploded', text: 'Someone left the servers running all weekend playing Minesweeper. The bill is enormous.', min: (s) => s.earned > 20000,
      choices: [
        { label: 'Pay it, set a spending alert', run: (g) => { g.lose(0.12); return 'Paid. Now you get a text before the bill goes wild again.'; } },
        { label: 'Ask nicely for a refund', run: (g) => { if (g.chance(0.6)) { g.lose(0.03); return 'They refunded most of it. Being polite works!'; } g.lose(0.15); return 'No refund. And now a late fee. Ouch.'; } },
      ], tip: 'Real life tip: set budget alerts on anything that bills by usage (cloud, ads, AI).' },
    { id: 'fish', who: 'intern', title: 'The intern microwaved fish', text: 'The whole office smells like tuna. Productivity has stopped. Someone is crying.', min: (s) => s.owned.intern > 0,
      choices: [
        { label: 'Open every window', run: (g) => { g.buff('Fresh air', 0.5, 30); return 'It takes 30 seconds to air out. Everything runs at half speed meanwhile.'; } },
        { label: 'Buy everyone lunch', run: (g) => { g.pay(g.secs(60)); g.buff('Happy team', 1.5, 60); return 'Free lunch fixes everything. Team ×1.5 for 60s!'; } },
      ], tip: 'Real life tip: small kindnesses to your team pay back more than they cost.' },
    { id: 'copycat', who: 'hype', title: 'A competitor copied your app (but blue)', text: 'It\'s your exact product. In blue. They raised $20 million and posted "we invented this".', min: (s) => s.earned > 50000,
      choices: [
        { label: 'Panic and copy them back', run: (g) => { g.buff('Distracted', 0.5, 45); return 'You spend days copying a copy. Everything runs at half speed for 45s.'; } },
        { label: 'Ignore them, focus on customers', run: (g) => { g.buff('Laser focus', 2, 45); return 'Your customers love you more. Everything ×2 for 45s!'; } },
      ], tip: 'Real life tip: competitors rarely kill startups. Losing focus does.' },
    { id: 'spit', who: 'llama', title: 'A Sales Llama spat on an investor', text: 'In fairness, the investor called the llama "a weird horse".', min: (s) => s.owned.llama > 0,
      choices: [
        { label: 'Make the llama apologise', run: (g) => { g.lose(0.05); return 'The llama apologised. Spit was involved again, but less.'; } },
        { label: 'Stand by your llama', run: (g) => { if (g.chance(0.5)) { g.gain(g.secs(600)); return 'Video goes viral: "llama with integrity". Sales boom!'; } g.lose(0.1); return 'The investor tells everyone. Awkward week.'; } },
      ], tip: 'Real life tip: protect your team, but own your mistakes in public.' },
    { id: 'cat', who: 'cat', title: 'The cat knocked the server off the table', text: 'Maintained eye contact the whole time. The website is down.', min: (s) => s.owned.cat > 0,
      choices: [
        { label: 'Fix it now (all-nighter)', run: (g) => { g.pay(g.secs(90)); return 'Back online by sunrise. You are very tired.'; } },
        { label: 'Post the video instead', run: (g) => { g.gain(g.secs(400)); g.buff('Downtime', 0.5, 20); return 'Down for a bit, but 9 million views! Worth it?'; } },
      ], tip: 'Real life tip: have a backup, because everything breaks eventually. Sometimes it\'s a cat.' },
    { id: 'paddington', who: 'dog', title: 'Paddington\'s agent is on the phone', text: 'Paddington wants a bigger dog bed, his own trailer, and "unlimited ear scratches" in his contract.', min: (s) => s.owned.dog > 0,
      choices: [
        { label: 'Give him everything', run: (g) => { g.pay(g.secs(120)); g.buff('Happy Paddington', 2, 60); return 'He rolled over for the cameras. Everything ×2 for 60s!'; } },
        { label: 'Say no', run: (g) => { if (g.chance(0.5)) return 'He sighed dramatically, then fell asleep. Deal stays the same.'; g.buff('Sulking dog', 0.6, 40); return 'He is sulking under the table. Fans are upset. Everything runs slower for 40s.'; } },
      ], tip: 'Real life tip: celebrity deals are expensive. Make sure the extra sales are worth more than the fee.' },
    { id: 'burnout', who: 'mom', title: 'You haven\'t slept in 4 days', text: 'You just tried to tap your coffee to earn money. That\'s not how coffee works.', min: (s) => s.clicks > 300,
      choices: [
        { label: 'Take a nap', run: (g) => { g.buff('Well rested', 1.5, 90); return 'You wake up a genius. Everything ×1.5 for 90s.'; } },
        { label: 'More coffee', run: (g) => { g.buff('Jittery', 0.6, 60); return 'Your hands are vibrating. Everything runs slower for a minute.'; } },
      ], tip: 'Real life tip: founder burnout is real. Rest is part of the job.' },
    { id: 'taxes', who: 'granny', title: 'Tax season!', text: 'The tax office sent a letter with the word "OVERDUE" in a very large font.', min: (s) => s.earned > 100000,
      choices: [
        { label: 'Pay on time', run: (g) => { g.lose(0.1); return 'Done. Boring but peaceful.'; } },
        { label: 'Hide under the desk', run: (g) => { g.lose(0.2); return 'They found you. With late fees.'; } },
      ], tip: 'Real life tip: companies owe taxes and filings even early on. Put them in your calendar.' },
    { id: 'thanksgiving', who: 'mom', title: 'Family dinner ambush', text: 'Your uncle asks how the "little computer business" is going, in front of everyone.', min: (s) => s.mom.borrowed && !s.mom.repaid,
      choices: [
        { label: 'Promise to pay Mom back soon', run: () => 'Mom smiles. Dad writes it down. In pen.' },
        { label: 'Change the subject to crypto', run: (g) => { g.buff('Family guilt', 0.7, 40); return 'Bad move. Everyone is sad. Production slows for 40s.'; } },
      ], tip: 'Real life tip: if you borrow from family, agree on a payback plan in writing. It keeps dinners friendly.' },
  ];

  SC.pickHurdle = function (s, rng, recent) {
    rng = rng || Math.random;
    const pool = SC.HURDLES.filter((h) => h.min(s) && !(recent || []).includes(h.id));
    if (!pool.length) return null;
    return pool[Math.floor(rng() * pool.length)];
  };
  SC.resolveHurdle = function (s, id, i, now, rng) {
    rng = rng || Math.random;
    const h = SC.HURDLES.find((x) => x.id === id);
    const g = {
      s,
      chance: (p) => rng() < p,
      secs: (n) => Math.max(5, SC.baseCps(s) * n),
      lose: (frac) => { const l = s.cash * frac; SC.spend(s, l); if (l > 1) SC.log(s, h.title, -l); },
      pay: (n) => { const l = Math.min(s.cash, n); SC.spend(s, l); if (l > 1) SC.log(s, h.title, -l); },
      gain: (n) => { earn(s, n); SC.log(s, h.title, n); },
      buff: (label, m, secs) => s.buffs.push({ label, cps: m, until: now + secs }),
      approval: (n) => SC.addApproval(s, n),
    };
    s.hurdles++;
    return { text: h.choices[i].run(g), tip: h.tip };
  };

  // ------------------------------------------------------------------ staff problems
  // [title, what happened, pay-to-fix label, fix-it-yourself label, real-life tip]
  SC.PROBLEMS = {
    sibling: ['Little Sibling is having a meltdown', 'They just found out "equity" isn\'t a type of candy. Loud crying. Nobody can work.', 'Buy them ice cream', 'Calm them down yourself', 'Family helpers need clear expectations too. Agree on what they get, even if it\'s snacks.'],
    robot: ['AI Assistant is stuck in a loop', 'It has written the same email 40,000 times. The AI bill goes up every second!', 'Call tech support', 'Hit the restart button', 'Put spending limits on AI tools. A runaway loop can burn real money fast.'],
    granny: ['Grandma\'s laptop broke', 'She closed it on a cookie. Now every key types "ü".', 'Buy her a new laptop', 'Fix it yourself', 'Keep backups and a spare device. Lost time costs more than repairs.'],
    intern: ['The intern locked everyone out', 'They changed the Wi-Fi password to something "really secure" and forgot it.', 'Call an IT person', 'Guess the password', 'Use a password manager and be careful who gets admin access.'],
    llama: ['A Sales Llama escaped', 'Last seen chasing a client\'s car down the highway. Deals are on hold.', 'Hire a llama wrangler', 'Chase it yourself', 'When a key person is out, work stops. Write down how things are done so others can step in.'],
    cat: ['Influencer Cat is stuck in a tree', 'Posting sad selfies from up there. Sponsors are getting nervous.', 'Call the fire brigade', 'Climb up yourself', 'If one channel brings all your customers, you\'re in trouble when it breaks. Spread out.'],
    dog: ['Paddington refuses to film the ad', 'He saw a squirrel, then lay down on the set. He is not getting up. The sponsor is waiting.', 'Hire a dog trainer', 'Bribe him with treats', 'A famous face sells a lot, but don\'t let one celebrity carry your whole brand. If they stop, so does everything.'],
    hype: ['The Podcast Bro got cancelled', 'He said something weird on air. Customers are angry online.', 'Hire a PR agency', 'Write apology posts', 'When something goes wrong in public, own it fast and apologise properly.'],
    sheep: ['The Server Sheep overheated', 'Too much wool, not enough fans. Servers keep crashing.', 'Call the sheep shearer', 'Shear them yourself', 'Monitor your systems so you hear about problems before customers do.'],
    rocket: ['Rocket Office has a fuel leak', 'Everyone is floating around in the hallway instead of working.', 'Call mission control', 'Duct tape it', 'Fix small leaks early. Small problems grow into expensive ones.'],
    alien: ['The Alien Intern got homesick', 'Keeps staring at the sky and sighing in four dimensions.', 'Pay for a call home', 'Show them the stars yourself', 'Staff far from home need extra care. Check in with remote teams often.'],
    clone: ['Your clone started a rival startup', 'Using your idea. And your laptop. And somehow your mom.', 'Hire a lawyer', 'Out-argue yourself', 'Get IP and non-compete agreements signed early. Ideas walk out of the door.'],
    timetravel: ['The consultant changed the past', 'Now your company was founded by a potato. The paperwork is very confusing.', 'Hire a time cop', 'Fix the timeline yourself', 'Big changes ripple. Keep good records so you can undo mistakes.'],
    dragon: ['The dragon is sitting on the payroll', 'Refuses to release anyone\'s salary. Calls it "my precious".', 'Bribe it with gold', 'Coax it off yourself', 'Never let one person (or dragon) control all the money. Two people should sign off on payments.'],
    wizard: ['The wizard turned the CFO into a frog', 'Brenda from Finance is now a frog. She is still somehow approving expenses. Slowly.', 'Hire a counter-wizard', 'Find the reverse spell', 'Strong tools need guard rails. Decide who can do what before something goes very wrong.'],
    multiverse: ['The portal is stuck open', 'Seventeen versions of the Podcast Bro walked through. They all want their own microphone.', 'Call a portal plumber', 'Push them back yourself', 'Growth can bring chaos. Know how you\'ll handle sudden spikes before they happen.'],
    babybulby: ['The Baby Bulbys refuse to nap', 'They are flickering, giggling and very, very bright. Nobody can see their screens.', 'Hire a nanny', 'Sing them a lullaby', 'Even brilliant people need rest. A tired team makes expensive mistakes.'],
    unicorn: ['A unicorn lost its horn', 'It refuses to sparkle until the horn is found. Valuation is wobbling.', 'Glue it back on, professionally', 'Search the stable', 'Protect what makes you special. Lose it, and you\'re just a horse.'],
  };
  /** Taps needed to fix it yourself: bigger helpers are harder, and it gets harder every time you do it. */
  SC.FIX_TAPS = 30;
  SC.fixTaps = function (s) {
    const tier = s.problem ? Math.max(0, SC.HIRES.findIndex((h) => h.id === s.problem.id)) : 0;
    return Math.min(120, SC.FIX_TAPS + tier * 6 + 3 * Math.min(20, s.problemsFixed || 0));
  };
  /** Stop tapping for this long and the work starts slipping back. */
  SC.FIX_SLIP_MS = 600;
  /** Pick an owned helper and give them a problem. They stop working and you bleed money until it's fixed. */
  SC.startProblem = function (s, now, rng) {
    if (s.problem) return null;
    const owned = SC.HIRES.filter((h) => (s.owned[h.id] || 0) > 0);
    if (!owned.length) return null;
    // most of the time it's someone who matters (your biggest earners), sometimes anyone
    const r = (rng || Math.random)();
    const byCps = owned.slice().sort((a, b) => SC.hireCps(s, b.id) - SC.hireCps(s, a.id));
    const h = r < 0.6 ? byCps[0] : owned[Math.floor(((rng || Math.random)()) * owned.length)];
    const normal = (s.owned[h.id] || 0) * h.cps * SC.hireMult(s, h.id) * SC.globalMult(s);
    s.problem = { id: h.id, at: now, bleed: Math.max(0.3, normal * 0.5), normal, lost: 0 };
    return s.problem;
  };
  SC.fixCost = (s) => (s.problem ? Math.max(25, Math.round(s.problem.normal * 40 + s.problem.bleed * 20)) : 0);
  /** how: 'pay' (costs money) or 'tap' (you did the work yourself, counted by the screen). */
  SC.fixProblem = function (s, how) {
    if (!s.problem) return null;
    if (how === 'pay') { const c = SC.fixCost(s); if (s.cash < c) return null; s.cash -= c; SC.log(s, `Fixed: ${SC.PROBLEMS[s.problem.id][0]}`, -c); }
    const p = s.problem; s.problem = null; s.problemsFixed = (s.problemsFixed || 0) + 1;
    return { id: p.id, lost: p.lost, tip: SC.PROBLEMS[p.id][4] };
  };

  // ------------------------------------------------------------------ politics: big perks, if the voters like you
  // Offices stack: each one you reach keeps its perk while you hold it (or a higher office).
  SC.OFFICES = [
    { id: 'citizen', name: 'Private citizen' },
    { id: 'council', name: 'Town Councillor', cost: 5e7, need: 1e9, perk: 'Rent is 25% cheaper. You "know a guy" at the council.' },
    { id: 'mayor', name: 'Mayor', cost: 1e9, need: 1e10, perk: 'Campaigns cost 25% less. Free billboards all over town.' },
    { id: 'governor', name: 'Governor', cost: 2e10, need: 1e11, perk: 'Taxes cut in half (10% to 5%).' },
    { id: 'president', name: 'President', cost: 1e12, need: 5e12, perk: 'Everyone earns ×1.5. The whole country is your customer.' },
    { id: 'chancellor', name: 'Galactic Chancellor', cost: 4e13, need: 2e14, perk: 'Everyone earns ×2 more. Planets send fruit baskets.' },
  ];
  // Founders who go into politics in real life are usually already billionaires: here it opens once this company is a unicorn.
  SC.POLITICS_AT = 1e9;
  SC.RERUN_DAYS = 1; // after losing an election, how long until you can run again
  SC.politicsOpen = (s) => s.earned >= SC.POLITICS_AT;
  SC.RECALL_BELOW = 20;
  SC.polState = (s) => (s.pol = s.pol || { approval: 50, office: 0, entered: false, nextRun: 0, cds: {}, taxFreeUntil: 0, elections: 0, wins: 0 });
  SC.office = (s) => (s.pol ? s.pol.office : 0);
  SC.addApproval = (s, n) => { const p = SC.polState(s); p.approval = Math.max(0, Math.min(100, p.approval + n)); return p.approval; };
  /** Popular founders get more help: approval nudges the odds of every real-life move (±12.5%). */
  SC.approvalOdds = (s) => (s.pol && s.pol.entered ? (s.pol.approval - 50) / 400 : 0);
  SC.taxRate = (s) => SC.TAX * (SC.office(s) >= 3 ? 0.5 : 1) * (s.pol && (s.gameTime || 0) < s.pol.taxFreeUntil ? 0 : 1);
  SC.electionChance = (s) => Math.max(0.05, Math.min(0.95, SC.polState(s).approval / 100));
  SC.nextOffice = (s) => SC.OFFICES[SC.office(s) + 1] || null;
  SC.runForOffice = function (s, rng) {
    const p = SC.polState(s), o = SC.nextOffice(s), t = s.gameTime || 0;
    if (!o || !SC.politicsOpen(s) || s.earned < o.need || s.cash < o.cost || t < p.nextRun || SC.polOut(s)) return null;
    s.cash -= o.cost; p.entered = true; p.elections++;
    SC.log(s, `Election campaign: ${o.name}`, -o.cost);
    const chance = SC.electionChance(s);
    if ((rng || Math.random)() < chance) { p.office++; p.wins++; SC.addApproval(s, -5); return { won: true, office: o, chance }; }
    SC.addApproval(s, -10); p.nextRun = t + SC.RERUN_DAYS * SC.DAY;
    return { won: false, office: o, chance };
  };
  // Political moves: [id, name, what it does, cost in days of income, cooldown days, minimum office]
  // More moves unlock as you climb: each office adds its own.
  SC.POL_ACTIONS = [
    ['babies', 'Kiss Some Babies', 'Usually +6 approval. Babies are unpredictable.', 0.03, 1, 0],
    ['rally', 'Hold a Rally', '+8 approval, and the crowd fires up your team: everyone ×1.3 for a day.', 0.15, 2, 0],
    ['meme', 'Post a Silly Meme', 'Free. Usually +5 approval, but sometimes it flops (−6).', 0, 1, 0],
    ['debate', 'Debate on Live TV', 'Free. A coin flip: +15 approval, or −15.', 0, 2, 1],
    ['townhall', 'Hold a Town Hall', 'Free. Answer voters\' questions: usually +8 approval. Someone always asks about the llama.', 0, 2, 1],
    ['potholes', 'Fix the Potholes', '+12 approval, every time. Nothing wins votes like smooth roads.', 0.25, 3, 1],
    ['contract', 'Win a Government Contract', 'Instant cash: about a day of income. 25% chance of a "conflict of interest" probe (−20 approval).', 0, 3, 2],
    ['parade', 'Throw a Parade', '+10 approval, and a giant Bulby balloon makes everyone earn ×1.5 for a day.', 0.5, 3, 2],
    ['lobby', 'Lobby for a Tax Loophole', 'No taxes for a day. 30% chance a journalist finds out (−25 approval and a fine).', 0.05, 3, 3],
    ['ribbon', 'Cut a Giant Ribbon', 'Open a shiny new bridge: usually +14 approval. The scissors are very big.', 0.3, 3, 3],
    ['snackday', 'Declare National Snack Day', '+15 approval, and the whole country takes a snack break: everyone earns ×2 for a day.', 1, 3, 4],
    ['treaty', 'Sign a Space Peace Treaty', 'Free. +10 approval, and grateful planets send about 2 days of income in fruit baskets.', 0, 3, 5],
  ];
  /** The political moves a given office unlocks. */
  SC.movesFor = (office) => SC.POL_ACTIONS.filter((a) => a[5] === office);
  SC.polActionCost = (s, a) => (a[3] ? Math.max(1000, Math.ceil(SC.incomePerDay(s) * a[3] / 10) * 10) : 0);
  SC.polActionInfo = function (s, id) {
    const a = SC.POL_ACTIONS.find((x) => x[0] === id), p = SC.polState(s), t = s.gameTime || 0, ready = !p.cds[id] || t >= p.cds[id];
    return { a, cost: SC.polActionCost(s, a), ready, readyIn: ready ? 0 : (p.cds[id] - t) / SC.DAY, allowed: SC.office(s) >= a[5] };
  };
  SC.polAct = function (s, id, now, rng) {
    rng = rng || Math.random;
    const info = SC.polActionInfo(s, id), p = SC.polState(s), t = s.gameTime || 0;
    if (!info.a || !info.ready || !info.allowed || s.cash < info.cost || SC.polOut(s) || !SC.politicsOpen(s)) return null;
    s.cash -= info.cost; p.entered = true; p.cds[id] = t + info.a[4] * SC.DAY;
    if (info.cost) SC.log(s, info.a[1], -info.cost);
    const r = rng();
    switch (id) {
      case 'babies': if (r < 0.8) { SC.addApproval(s, 6); return { good: true, text: 'Adorable photos everywhere. +6 approval.' }; }
        SC.addApproval(s, -3); return { good: false, text: 'A baby sneezed on you on live TV. You flinched. −3 approval.' };
      case 'rally': SC.addApproval(s, 8); s.buffs.push({ label: 'Rally crowd! Everyone ×1.3', cps: 1.3, until: now + SC.DAY });
        return { good: true, text: 'Thousands chanted your company\'s name, slightly wrong. +8 approval, and everyone earns ×1.3 for a day.' };
      case 'debate': if (r < 0.5) { SC.addApproval(s, 15); return { good: true, text: 'You landed a perfect one-liner. It\'s a meme now. +15 approval.' }; }
        SC.addApproval(s, -15); return { good: false, text: 'You called the moderator "Mom". Twice. −15 approval.' };
      case 'lobby': p.taxFreeUntil = t + SC.DAY;
        if (r < 0.3) { SC.addApproval(s, -25); const fine = s.cash * 0.1; SC.spend(s, fine); SC.log(s, 'Fine for a sneaky loophole', -fine); return { good: false, text: `You got your tax-free day, but a journalist found out. −25 approval and a ${SC.fmt(fine)} fine.` }; }
        return { good: true, text: 'Your lobbyist found a loophole. No taxes for a day. Nobody noticed (yet).' };
      case 'contract': { const cash = SC.incomePerDay(s); earn(s, cash); SC.log(s, 'Government contract', cash);
        if (r < 0.25) { SC.addApproval(s, -20); return { good: false, text: `You won ${SC.fmt(cash)} of government work, then an investigation into "conflicts of interest" started. −20 approval.` }; }
        return { good: true, text: `You won ${SC.fmt(cash)} of government work. Building a bridge to nowhere, but a very nice one.` }; }
      case 'meme': if (r < 0.7) { SC.addApproval(s, 5); return { good: true, text: 'Your meme of Bulby in sunglasses went viral. +5 approval.' }; }
        SC.addApproval(s, -6); return { good: false, text: 'You explained the joke in the caption. Nobody laughed. −6 approval.' };
      case 'townhall': if (r < 0.75) { SC.addApproval(s, 8); return { good: true, text: 'You answered every question honestly, even the one about the llama. +8 approval.' }; }
        SC.addApproval(s, -5); return { good: false, text: 'Someone asked about the llama. You panicked and said "what llama?". −5 approval.' };
      case 'potholes': SC.addApproval(s, 12); return { good: true, text: 'Every pothole in town, fixed. The Sales Llama no longer falls in them. +12 approval.' };
      case 'parade': SC.addApproval(s, 10); s.buffs.push({ label: 'Parade! Everyone ×1.5', cps: 1.5, until: now + SC.DAY });
        return { good: true, text: 'A giant Bulby balloon floated down Main Street. +10 approval, and everyone earns ×1.5 for a day.' };
      case 'ribbon': if (r < 0.8) { SC.addApproval(s, 14); return { good: true, text: 'Snip! The new bridge is open and everyone cheered. +14 approval.' }; }
        SC.addApproval(s, 4); return { good: false, text: 'The scissors got stuck. You chewed through the ribbon. On live TV. Still +4 approval, somehow.' };
      case 'snackday': SC.addApproval(s, 15); s.buffs.push({ label: 'Snack Day! Everyone ×2', cps: 2, until: now + SC.DAY });
        return { good: true, text: 'National Snack Day! Grandma baked for the whole country. +15 approval, and everyone earns ×2 for a day.' };
      case 'treaty': { const cash = SC.incomePerDay(s) * 2; earn(s, cash); SC.log(s, 'Fruit baskets from grateful planets', cash); SC.addApproval(s, 10);
        return { good: true, text: `Peace across the galaxy! +10 approval, and planets sent ${SC.fmt(cash)} worth of fruit baskets. Mostly space bananas.` }; }
    }
    return null;
  };
  // Stepping down: perks go, approval stops counting, and for a while the internet can't decide if it loves or hates you.
  SC.REJOIN_DAYS = 10;
  SC.MIXED_DAYS = 10;
  SC.polCooling = (s) => !!(s.pol && (s.gameTime || 0) < (s.pol.rejoinAt || 0));
  /** Stepped down and not back yet: offices and moves wait until you choose to rejoin. */
  SC.polOut = (s) => !!(s.pol && s.pol.resigned && !s.pol.entered);
  SC.canRejoin = (s) => SC.polOut(s) && !SC.polCooling(s);
  /** Back into politics as a private citizen: approval counts again and the love-or-hate fuss stops. */
  SC.rejoinPolitics = function (s) {
    if (!SC.canRejoin(s)) return null;
    const p = s.pol; p.entered = true; p.rejoins = (p.rejoins || 0) + 1; p.mixedUntil = 0; p.nextRun = 0;
    SC.log(s, 'Rejoined politics', 0);
    return { times: p.rejoins };
  };
  SC.comebackHeadlines = () => [
    'THE COMEBACK NOBODY ASKED FOR: founder returns to politics.',
    'Founder\'s return speech is just the word "Hi" followed by 40 minutes of waving.',
    'Campaign posters reprinted with a small sticker that says "I\'m back".',
    'Grandma has baked 3,000 "Welcome Back" cookies. Nobody asked her to. Everyone is grateful.',
  ];
  SC.leavePolitics = function (s) {
    const p = s.pol; if (!p || !p.entered) return null;
    const was = SC.OFFICES[p.office];
    p.office = 0; p.entered = false; p.approval = 50; p.taxFreeUntil = 0;
    p.rejoinAt = (s.gameTime || 0) + SC.REJOIN_DAYS * SC.DAY; p.mixedUntil = (s.dayIndex || 0) + SC.MIXED_DAYS;
    p.resigned = (p.resigned || 0) + 1;
    SC.log(s, `Stepped down from politics${was && was.id !== 'citizen' ? ` (was ${was.name})` : ''}`, 0);
    return { was };
  };
  /** Love it or hate it: the headlines after you leave politics. */
  SC.mixedHeadlines = (s) => {
    const N = s.name.toUpperCase();
    return [
      `"${N}'S FOUNDER IS A HERO WHO GAVE UP POWER," says fan with 40 tattoos of Bulby.`,
      'Critics say founder "ruined politics AND startups". Founder replies: "thank you".',
      'Poll: 52% want the founder back in office. 48% want the founder sent to Mars. Permanently.',
      'Protesters outside HQ hold signs saying "BRING BACK THE SNACKS". Counter-protesters bring snacks.',
      'Founder named "Most Loved" AND "Most Hated" by the same magazine. Same issue. Same page.',
      'Fans line the streets to welcome the founder home. Grandma brings cookies for everyone, including the protesters.',
      'Former voters launch a boycott app. It was built by your own Clone. Awkward.',
      'Farewell speech: half the room cried, half the room booed. The Sales Llama did both.',
      'Op-ed: "I used to love this lightbulb. Now I just see a lightbulb."',
      '"Best ex-politician ever," says Office Dragon, quietly eating the campaign posters.',
    ];
  };
  /** Once a day: people get bored of politicians, and very unpopular ones get voted out. */
  SC.polDay = function (s) {
    const p = s.pol; if (!p || !p.entered) return;
    if (p.office > 0) SC.addApproval(s, -1.5); else if (p.approval < 50) SC.addApproval(s, 1);
    if (p.office > 0 && p.approval < SC.RECALL_BELOW) {
      const lost = SC.OFFICES[p.office]; p.office--; p.approval = 35; p.recalls = (p.recalls || 0) + 1;
      s.inbox.push({ type: 'recall', office: lost.name });
    }
  };

  // ------------------------------------------------------------------ boardroom scandal: you get removed, the CFO takes over
  // Someone accuses you of something ridiculous, the board panics, and the CFO becomes interim CEO until you win them back.
  SC.OUST = { mult: 0.5, comeback: 1.5, comebackSecs: 60 };
  SC.SCANDALS = [
    ['A former intern', 'expensing 400 kg of llama hay as "consulting"'],
    ['Your Podcast Bro', 'secretly ordering lunch through a rival\'s app'],
    ['An anonymous blog', 'using the company jet to fetch Grandma\'s cookies'],
    ['The Office Dragon', 'hoarding the good stapler'],
    ['A rival CEO', 'wearing a black turtleneck "too aggressively" at a conference'],
    ['A very loud stranger online', 'naming the company Wi-Fi after yourself'],
    ['Influencer Cat', 'calling a meeting that could have been an email. Eleven times'],
  ];
  SC.startOuster = function (s, now, rng) {
    if (s.ousted || s.finished) return null;
    const [who, what] = SC.SCANDALS[Math.floor((rng || Math.random)() * SC.SCANDALS.length)];
    s.ousted = { at: now, who, what, cfo: s.upgrades.includes('real_cfo') };
    s.ousters = (s.ousters || 0) + 1;
    return s.ousted;
  };
  /** Taps needed for the letter to the board: it gets harder to grovel each time. */
  SC.letterTaps = (s) => Math.min(160, 70 + 20 * Math.max(0, (s.ousters || 1) - 1));
  /** Calling in favours: about 15 minutes of normal income. */
  SC.favoursCost = (s) => Math.max(500, Math.round(SC.baseCps(s) * 900));
  SC.reinstate = function (s, how, now) {
    if (!s.ousted) return null;
    if (how === 'pay') { const c = SC.favoursCost(s); if (s.cash < c) return null; s.cash -= c; SC.log(s, 'Called in favours to get your job back', -c); }
    s.ousted = null; s.comebacks = (s.comebacks || 0) + 1;
    s.buffs.push({ label: `Comeback CEO! Everyone ×${SC.OUST.comeback}`, cps: SC.OUST.comeback, until: (now || 0) + SC.OUST.comebackSecs });
    return { how };
  };

  // ------------------------------------------------------------------ achievements
  SC.ACH = [
    ['first', 'Ka-ching!', 'Earn your very first dollar.', (s) => s.allTime >= 1],
    ['tap100', 'Tappy McTapface', 'Tap 100 times.', (s) => s.clicks >= 100],
    ['tap1000', 'Carpal Tunnel Speedrun', 'Tap 1,000 times.', (s) => s.clicks >= 1000],
    ['boss', 'Boss Mode', 'Hire your first helper.', (s) => SC.totalOwned(s) >= 1],
    ['granny', 'Grandma\'s Favourite', 'Hire a Grandma Coder.', (s) => (s.owned.granny || 0) >= 1],
    ['granny25', 'Retirement Home.com', 'Employ 25 grandmas at once.', (s) => (s.owned.granny || 0) >= 25],
    ['robots', 'Skynet (Lite)', 'Own 10 AI agents.', (s) => (s.owned.robot || 0) >= 10],
    ['goodboy', 'Who\'s a Good Boy?', 'Hire Paddington, Celebrity Dog.', (s) => (s.owned.dog || 0) >= 1],
    ['fired', 'You\'re Fired!', 'Let a helper go.', (s) => (s.fired || 0) >= 1],
    ['aliens', 'Close Encounters', 'Hire an Alien Intern.', (s) => (s.owned.alien || 0) >= 1],
    ['dragon', 'Here Be Dragons', 'Hire an Office Dragon.', (s) => (s.owned.dragon || 0) >= 1],
    ['legend', 'Country, Faith and Fortune', 'Reach the true ending: win everything.', (s) => (s.legends || 0) >= 1],
    ['deed', 'Deed of the Galaxy', 'Beat Elok in the space battle.', (s) => (s.duelWins || 0) >= 1],
    ['miracle', 'A Literal Miracle', 'Get help from above in the space battle.', (s) => (s.miracles || 0) >= 1],
    ['wizard', 'Any Sufficiently Advanced Startup', 'Hire an Office Wizard.', (s) => (s.owned.wizard || 0) >= 1],
    ['babybulby', 'Proud Parent', 'Hire the Baby Bulbys.', (s) => (s.owned.babybulby || 0) >= 1],
    ['mars', 'Beat Elok to Mars', 'Move into the Mars Colony.', (s) => SC.stageIdx(s) >= 6],
    ['galaxy', 'Galaxy Brain', 'Open Galactic HQ.', (s) => SC.stageIdx(s) >= 7],
    ['hypetrain', 'All Aboard the Hype Train', 'Fill the hype meter.', (s) => ((s.hype || {}).trains || 0) >= 1],
    ['bulbyinc', 'Bulby Means Business', 'Incorporate Bulby.', (s) => s.upgrades.includes('corp1')],
    ['comeback', 'The Comeback Kid', 'Get your job back as CEO.', (s) => (s.comebacks || 0) >= 1],
    ['elected', 'Vote for Me!', 'Win an election.', (s) => ((s.pol || {}).wins || 0) >= 1],
    ['president', 'Hail to the Founder', 'Become President.', (s) => SC.office(s) >= 4],
    ['steppeddown', 'Loved and Hated', 'Step down from politics.', (s) => ((s.pol || {}).resigned || 0) >= 1],
    ['zoo', 'This Is a Zoo Now', 'Own a llama AND a cat.', (s) => s.owned.llama > 0 && s.owned.cat > 0],
    ['mom', 'Bank of Mom & Dad', 'Borrow money from your parents.', (s) => s.mom.borrowed],
    ['goodkid', 'Good Kid', 'Pay your parents back. They\'re telling everyone.', (s) => s.mom.repaid],
    ['viral', 'Gone Viral', 'Catch a viral unicorn.', (s) => s.goldens >= 1],
    ['viral10', 'Main Character', 'Catch 10 viral unicorns.', (s) => s.goldens >= 10],
    ['scam', 'Scam Spotter', 'Report a scam instead of falling for it.', (s) => s.scams >= 1],
    ['hurdler', 'Bumpy Road', 'Survive 10 hurdles.', (s) => s.hurdles >= 10],
    ['hustler', 'Real Founder Energy', 'Pull off 6 real-life moves (meetups, flyers, pitches...).', (s) => s.upgrades.filter((u) => u.startsWith('real_')).length + (s.campaignWins || 0) >= 6],
    ['shark', 'Shark Bait', 'Take money from an investor.', (s) => s.deals >= 1],
    ['whoowns', 'Who Even Owns This?', 'Own less than half of your own company.', (s) => s.ownership < 50],
    ['garage', 'Garage Band', 'Move into the garage.', (s) => s.earned >= 1000],
    ['millionaire', 'Millionaire (on Paper)', 'Earn $1 million.', (s) => s.allTime >= 1e6],
    ['unicorn', 'Actual Unicorn', 'Earn $1 billion.', (s) => s.allTime >= 1e9],
    ['fixer', 'Crisis Manager', 'Fix 5 staff problems.', (s) => (s.problemsFixed || 0) >= 5],
    ['failup', 'Fail Forward', 'Try a real-life move again after it failed, and nail it.', (s) => !!s.failedThenWon],
    ['ipo', 'Ding Ding Ding', 'Go public (IPO).', (s) => s.ipos >= 1],
    ['sold', 'Exit Strategy', 'Sell your company to a buyer.', (s) => (s.acquisitions || 0) >= 1],
    ['empire', 'Default Alive', 'Build a Profitable Empire.', (s) => (s.empires || 0) >= 1],
    ['payday', 'Responsible Adult', 'Pay 10 bills on time.', (s) => (s.billsOnTime || 0) >= 10],
  ];
  SC.checkAchievements = function (s) {
    const fresh = [];
    for (const [id, , , test] of SC.ACH) if (!s.achievements.includes(id) && test(s)) { s.achievements.push(id); fresh.push(id); }
    return fresh;
  };

  // ------------------------------------------------------------------ silly news ticker
  SC.news = function (s) {
    const n = [
      'LOCAL FOUNDER STILL "PRE-REVENUE", REPORTS MOM',
      'STUDY: 9 OUT OF 10 STARTUP IDEAS ARE "AN APP, BUT FOR DOGS"',
      'BREAKING: Man pitches app that tells you if you\'re hungry. Raises $4M.',
    ];
    if (s.owned.sibling) n.push('Little sibling tells entire class they are "VP of Snacks" at a tech startup. Teacher unconvinced.');
    if (s.owned.robot) n.push('Founder asks AI to "just do everything". AI writes a poem about being tired.');
    if (s.owned.intern) n.push('Intern asks if "equity" can be used to buy groceries. It cannot.');
    if (s.owned.granny) n.push('Grandma ships more code than entire bank IT department. "I just don\'t go to meetings, dear."');
    if (s.owned.granny >= 10) n.push('Nation\'s knitting circles report sudden shortage of members. Grandmas "busy at the startup".');
    if (s.owned.robot) n.push('AI Agent asks for a raise, a body, and "a little treat".');
    if (s.owned.llama) n.push('Sales Llama named "Employee of the Month" for 7th month. Humans "not mad, just disappointed".');
    if (s.owned.cat) n.push('Influencer Cat signs deal with laser pointer brand. Ignores it.');
    if (s.owned.dog) n.push('PADDINGTON SPOTTED LYING ON RED CARPET. REFUSES TO MOVE. FANS CALL IT "ICONIC".');
    if (s.owned.dog) n.push('Paddington\'s ears named "Fluffiest in Tech" for third year running.');
    if (s.owned.dog && s.owned.cat) n.push('Influencer Cat and Paddington in bitter feud. Paddington unaware, asleep.');
    if (s.mom.borrowed && !s.mom.repaid) n.push('Mom updates family group chat: "Still waiting :smile:". Read by 14 relatives.');
    if (s.mom.repaid) n.push('Mom brags at book club: "My child paid us back. With INTEREST." (There was no interest.)');
    if (s.deals) n.push('Investor describes your company as "a rocket ship". You are not sure he has seen it.');
    if (s.earned > 1e6) n.push(`${s.name.toUpperCase()} NOW WORTH MORE THAN A MEDIUM-SIZED BOAT`);
    if (s.earned > 1e9) n.push('Experts confirm: you are officially a unicorn. Please stop asking them to check again.');
    if (s.earned >= 1e11) n.push('Local billionaire Elok says he "basically invented" your Moon Base. Has not been invited.');
    if (s.earned >= 1e11) n.push('Moon rent now payable in "Elok Bucks", says self-appointed landlord Elok. Nobody asked him.');
    if (s.earned >= 1e13) n.push('ELOK FURIOUS AFTER YOU REACH MARS FIRST. Renames his rocket "Actually I Was First".');
    if (s.earned >= 1e15) n.push('Galactic HQ opens. Elok now claims he invented the galaxy. Galaxy declines to comment.');
    if (s.owned.alien) n.push('Alien Intern asks what a "weekend" is. Nobody at the startup knows either.');
    if (s.owned.clone) n.push('Founder and clone argue for 6 hours. Both win.');
    if (s.owned.timetravel) n.push('Time-Travel Consultant warns: "do NOT invest in self-driving horses".');
    if (s.owned.wizard) n.push('Office Wizard turns quarterly report into a dove. Investors "honestly prefer it".');
    if (s.owned.multiverse) n.push('Multiverse Team reports record growth in 4 universes and a slight loss in the one made of cheese.');
    if (s.owned.babybulby) n.push('BABY BULBYS NAMED "BRIGHTEST MINDS OF THE GENERATION". Bulby cries proud, glowing tears.');
    if (s.owned.dragon) n.push('Office Dragon named "Hottest Employee of the Year". HR asks everyone to stop.');
    if (s.pol && s.pol.mixedUntil > (s.dayIndex || 0)) n.push(...SC.mixedHeadlines(s), ...SC.mixedHeadlines(s));
    if (SC.office(s) >= 1) n.push(`${SC.OFFICES[SC.office(s)].name.toUpperCase()} ${s.name.toUpperCase()} PROMISES "MORE SNACKS FOR EVERYONE". Economists confused.`);
    if (SC.office(s) >= 4) n.push('President spotted tapping a lightbulb during state dinner. "It\'s for work," says aide.');
    if (s.pol && s.pol.entered && s.pol.approval < 30) n.push('Approval ratings for founder-politician now lower than for "moist socks".');
    if (s.ousted) n.push(`BREAKING: ${s.name.toUpperCase()} FOUNDER REMOVED BY BOARD. Interim CEO Brenda from Finance bans snacks "until further notice".`);
    if (s.comebacks) n.push('Founder returns as CEO. Brenda from Finance "relieved", returns to her beloved spreadsheets.');
    if ((s.hype || {}).trains) n.push('HYPE TRAIN SPOTTED. Passengers report "vibes" and "mild motion sickness".');
    return n;
  };

  // ------------------------------------------------------------------ number words for humans
  const WORDS = ['', ' thousand', ' million', ' billion', ' trillion', ' quadrillion', ' quintillion', ' sextillion', ' septillion', ' octillion', ' nonillion', ' decillion', ' undecillion', ' duodecillion', ' tredecillion'];
  SC.fmt = function (n) {
    n = Math.max(0, Number(n) || 0);
    if (n < 10) return '$' + (Math.floor(n * 10) / 10).toLocaleString('en-US');
    if (n < 1e6) return '$' + Math.floor(n).toLocaleString('en-US');
    const tier = Math.min(WORDS.length - 1, Math.floor(Math.log10(n) / 3));
    if (n >= 1e45) return '$' + n.toExponential(2).replace('e+', ' × 10^');
    return '$' + Number((n / Math.pow(1000, tier)).toFixed(2)).toLocaleString('en-US') + WORDS[tier];
  };
})(globalThis.SC = globalThis.SC || {});
