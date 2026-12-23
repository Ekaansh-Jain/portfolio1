  const CASES = [
    {
      title: 'Multi-Agent UTM Drone Conflict Resolution',
      date: 'Jul 2026',
      stack: 'LangGraph, Python, LLM agents',
      headline: '100% collision-free across 145+ scenarios',
      shot: 'drone simulation view',
      image: 'uploads/proj-drone.jpg',
      slug: 'drone-utm',
      summary: "LLM agents decide who yields; a simulator checks every answer before anything flies.",
      stats: [["100%", "collision-free"], ["145+", "scenarios"], ["0.65s", "600 conflicts, 50 drones"]],
      repo: null,
      repoNote: 'Patent pending',
      problem: 'Unmanned traffic management has to keep many drones apart in shared airspace. Rule-based separation is rigid and treats every aircraft the same, so conflicts get resolved in ways that are safe but unfair, and the cost falls on whichever drone happens to be easiest to move.',
      approach: 'Architected a multi-agent LangGraph system where LLM agents assess drone flexibility to guide a cost-minimizing arbitrator. A simulation-based verifier re-checks every resolution for collisions and fairness, auto-retrying failures and escalating to a human only when needed.',
      result: '100% collision-free resolution across 145+ scenarios. The core arbitration engine was benchmarked at 50 drones — roughly 600 conflicts — resolving all of them algorithmically in under 0.65s, independent of LLM negotiation latency.'
    },
    {
      title: 'trifectaguard',
      date: 'Sep 2026',
      stack: 'Python, MCP, Claude Code hooks, LangGraph',
      headline: 'Information-flow control for AI agents',
      term: 'trifectaguard',
      image: 'uploads/proj-trifecta.jpg',
      slug: 'trifectaguard',
      summary: "Tracks what an AI agent has read and blocks it from sending sensitive data.",
      stats: [["3", "ways to ship: hooks, MCP proxy, library"], ["0", "credentials out of a tainted session"], ["PyPI", "published"]],
      repo: 'https://github.com/Ekaansh-Jain/trifectaguard',
      repoNote: null,
      problem: 'An agent that can read untrusted content, read your private data, and send things out can be turned against you by a single injected instruction: the "lethal trifecta". Detectors try to recognise the injection\'s wording, and wording can always be changed.',
      approach: 'Information-flow control instead of detection. Every tool result labels the session (untrusted, private, secret), and before any call that sends something, flow rules check what the session has read, where the call is sending it, and whether that destination came from the user or only from untrusted content. It ships as Claude Code hooks, as an MCP proxy in front of any server, and as a Python library for LangChain, LangGraph and the OpenAI Agents SDK.',
      result: 'Credentials cannot leave a session that has read untrusted input, even base64-, hex- or URL-encoded, and private data asks before it goes anywhere public, whatever the injected instruction says. Verified in a real Claude Code session, a real Claude Desktop chat and a live LangGraph agent, and published on PyPI.'
    },
    {
      title: 'Uncertainty-Aware P2P Energy Trading',
      date: 'Feb 2026',
      stack: 'SAC, CQR, CNN-LSTM, PyTorch',
      headline: '51.4% reduction in grid import',
      shot: 'forecast / trading dashboard',
      image: 'uploads/proj-energy.jpg',
      slug: 'p2p-energy',
      summary: "The agent trades less energy when its forecast is uncertain.",
      stats: [["51.4%", "less grid import"], ["90%", "coverage prediction intervals"], ["14", "real households"]],
      repo: null,
      repoNote: 'Research paper in progress',
      problem: 'Peer-to-peer energy trading in a microgrid depends on forecasts of household load. A point forecast hides how wrong it might be, so a trading agent that trusts it will overcommit exactly when the forecast is least reliable.',
      approach: 'Designed a peer-to-peer microgrid trading framework combining CNN-LSTM load forecasting with Conformal Quantile Regression to produce statistically valid 90% coverage prediction intervals. A Soft Actor-Critic RL agent takes the CQR interval width into its reward function as a dynamic risk penalty, making it conservative under forecast uncertainty.',
      result: '51.4% reduction in grid import versus a rule-based baseline, with zero Loss-of-Load Probability across 14 real households from the Pecan Street dataset.'
    },
    {
      title: 'disksage',
      date: 'Nov 2026',
      stack: 'Python, macOS APFS, local LLMs',
      headline: 'Duplicate local models stored once',
      term: 'disksage',
      image: 'uploads/proj-disksage.jpg',
      slug: 'disksage',
      summary: "Finds duplicate AI models on a Mac so they can share one copy on disk.",
      stats: [["4", "safety tiers"], ["1\u00d7", "each duplicate model, stored once"], ["0", "telemetry"]],
      repo: 'https://github.com/Ekaansh-Jain/disksage',
      repoNote: null,
      problem: 'A developer\'s Mac fills up with things its Storage screen hides: the same model downloaded by Ollama, LM Studio and Hugging Face, months-old virtualenvs and node_modules, Xcode and Docker leftovers. Generic cleaners either miss them or delete something you needed.',
      approach: 'A CLI that scans the home folder, matches known caches from a built-in list, and lets an optional AI (a cloud provider, or a local model through Ollama or LM Studio) explain unfamiliar folders from their paths and sizes alone, under a safety floor the AI cannot override. Duplicate model weights are matched by SHA-256 and turned into APFS clones, so every app keeps its file while the bytes are stored once.',
      result: 'Every item is explained and tiered (safe, duplicate, review, keep). Only caches that rebuild themselves start ticked, everything else goes to the Trash rather than being deleted, and the last line is the measured change in free space. Installs with pipx, with no telemetry.'
    },
    {
      title: 'Grant Evaluator AI',
      date: 'Sep 2025',
      stack: 'LangChain, RAG, Python, FastAPI',
      headline: '85% less manual review time',
      shot: 'evaluation report output',
      image: 'uploads/proj-grant.jpg',
      slug: 'grant-evaluator',
      summary: "Three agents review budgets, score proposals and make grant recommendations.",
      stats: [["85%", "less manual review"], ["50+", "submissions"], ["3", "agents: budget, scoring, decision"]],
      repo: 'https://github.com/Ekaansh-Jain/grant_evaluator_final',
      repoNote: null,
      problem: 'Grant submissions are read and scored by hand. The work is repetitive, the budget analysis and the qualitative scoring happen in sequence, and reviewer time scales linearly with the number of applications.',
      approach: 'Orchestrated a LangChain multi-agent pipeline for parallel budget analysis, scoring, and decision-making, with a FastAPI backend handling parallel agent execution, real-time status, and PDF report generation.',
      result: 'Reduced manual review time by 85% for 50+ submissions using the automated evaluation workflow.'
    }
  ];

  // What each project page says. Three steps, then what came of it.
  const PAGES = [
    {
      gist: 'Two drones want the same piece of sky. My agents work out who gives way.',
      steps: [
        ['Two paths <em>cross</em>', 'Fixed rules treat every drone the same, so the one that is easiest to move always pays for it.'],
        ['The agents <em>negotiate</em>', 'Each agent judges how flexible its drone is. An arbitrator then picks the way out that costs the least.'],
        ['A simulator <em>checks</em>', 'Every answer is flown in simulation first. If it isn’t safe and fair, the agents try again, and a person is only asked when they can’t settle it.']
      ],
      result: 'No collisions in over <em>145 scenarios.</em>',
      proof: 'The core engine also cleared about 600 conflicts between 50 drones in under 0.65 seconds.',
      made: 'LangGraph and Python, July 2026',
      note: 'Patent pending'
    },
    {
      gist: 'It stops hidden instructions from making an AI agent leak private data.',
      steps: [
        ['One hidden <em>line</em>', 'An agent reads a page with an instruction buried in it. If it can also see your files and send things out, that one line can turn it against you.'],
        ['Label what it <em>reads</em>', 'I don’t try to spot the bad wording, because wording can always change. Everything the agent reads is marked untrusted, private or secret.'],
        ['Guard the way <em>out</em>', 'Before anything is sent, it checks what the session has read and where it is going. Credentials stay in, even when they are encoded.']
      ],
      result: 'Whatever the hidden line says, <em>the keys stay home.</em>',
      proof: 'I tested it in a real Claude Code session, a Claude Desktop chat and a live LangGraph agent.',
      made: 'Python and MCP, September 2026',
      note: 'Published on PyPI'
    },
    {
      gist: 'My agent learns when to sell spare solar power to the neighbours.',
      steps: [
        ['A forecast can be <em>wrong</em>', 'Homes trade on a guess of how much power they will need. A single number hides how unsure that guess is.'],
        ['So it gives a <em>range</em>', 'My model predicts a range instead, built to hold the real value 90% of the time.'],
        ['Unsure? Sell <em>less</em>', 'A wide range counts against the agent while it learns, so it holds back when the forecast is shaky.']
      ],
      result: '51.4% less power bought <em>from the grid.</em>',
      proof: 'That is against a rule-based baseline, across 14 real households, and none of them ran short.',
      made: 'Reinforcement learning in PyTorch, February 2026',
      note: 'Research paper in progress'
    },
    {
      gist: 'It finds AI models saved twice on a Mac and stores them once.',
      steps: [
        ['The same model, <em>twice</em>', 'Ollama, LM Studio and Hugging Face each download their own copy, and the Mac’s storage screen doesn’t show it.'],
        ['Compare what’s <em>inside</em>', 'disksage checks the fingerprint of every model file, so it only pairs files that are exactly the same.'],
        ['Keep one <em>copy</em>', 'The duplicate becomes a clone. Each app still has its own file, but the data is on the disk once.']
      ],
      result: 'Every app keeps its file. <em>You get the space back.</em>',
      proof: 'It explains everything it finds first. Anything that can’t rebuild itself goes to the Trash instead of being deleted.',
      made: 'Python on macOS, November 2026',
      note: ''
    },
    {
      gist: 'Three agents review a grant proposal side by side.',
      steps: [
        ['One long <em>queue</em>', 'By hand, the budget comes first and the scoring comes after, one proposal at a time.'],
        ['Three agents <em>at once</em>', 'One checks the budget, one scores the proposal and one makes the decision, all in parallel.'],
        ['A report you can <em>read</em>', 'You can watch the agents’ progress live, and the result comes out as a PDF.']
      ],
      result: '85% less time spent <em>on manual review.</em>',
      proof: 'Measured on more than 50 submissions.',
      made: 'LangChain and FastAPI, September 2025',
      note: ''
    }
  ];

  // In the order they stand on the robot's screen.
  const TECH = {
    'Python': 'My drone simulator, energy trading agent and disksage are written in it.',
    'Java': 'My other main language, next to Python.',
    'SQL': 'Gets the right rows out before I model.',
    'FastAPI': 'The backend of Grant Evaluator, from live status to PDF.',
    'PyTorch': 'The neural networks in my energy trading agent run on it.',
    'TensorFlow': 'My second framework for neural networks.',
    'Whisper': 'Turns spoken questions into text for CAT Copilot.',
    'scikit-learn': 'For smaller models, when a neural network is too much.',
    'Hugging Face': 'Where I get pretrained models such as BERT.',
    'RL': 'Teaches my agent when to sell energy.',
    'LangChain': 'Runs the agents in Grant Evaluator side by side.',
    'LangGraph': 'Decides which agent acts next in Drone UTM and Urban Watch.',
    'RAG': 'Finds the right passage before CAT Copilot answers.',
    'Multi-Agent Systems': 'In Grant Evaluator, one agent checks the budget, one scores and one decides.',
    'LLMs': 'They help my drones decide who gives way.',
  };

  const AWARDS = [
    ['INNOAI','1st','2026','Urban <em>Watch</em>','Spots new construction in satellite images.','INNOAI 2026'],
    ['Samsung PRISM','1st','2025','Climb the <em>Corporate Ladder</em>','A 3D office for practising soft skills.','Samsung PRISM 2025'],
    ['Caterpillar','2nd','2026','CAT <em>Copilot</em>','Machine operators ask out loud and get a checked answer.','Caterpillar 2026'],
    ['Société Générale','3rd','2026','Nexus <em>AML</em>','Checks flagged accounts, with far fewer false alarms.','Société Générale 2026']
  ]
