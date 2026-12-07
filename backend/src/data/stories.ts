export interface StoryRoom {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  description: string;
}

export interface StoryClue {
  id: string;
  roomId: string;
  title: string;
  summary: string;
  forensicTag: string;
  timestampHint: string;
  implicatesCharacterId: string;
  isRedHerring: boolean;
  tamperedSummary: string;
}

export interface StoryCharacter {
  id: string;
  name: string;
  roleTitle: string;
  color: string;
  alibiTimeline: {
    "9:15": string;
    "9:30": string;
    "9:45": string;
  };
  witnessSnippet: string;
  innocentPettySecret: string;
  culpritMotiveSecret: string;
}

export interface StoryMethod {
  id: string;
  label: string;
  description: string;
}

export interface CulpritSolution {
  methodId: string;
  smokingGunClueId: string;
  requiredTwist: string;
  explanation: string;
}

export interface StoryPack {
  id: string;
  title: string;
  genre: string;
  difficulty: "Classic" | "Tricky" | "Mastermind";
  settingIntro: string;
  incidentReport: string;
  timeSlots: ["9:15", "9:30", "9:45"];
  midpointTwist: {
    headline: string;
    detail: string;
    crucialTimeSlot: "9:15" | "9:30" | "9:45";
  };
  rooms: StoryRoom[];
  characters: StoryCharacter[];
  clues: StoryClue[];
  methods: StoryMethod[];
  culpritSolutions: Record<string, CulpritSolution>;
}

export const STORY_PACKS: Record<string, StoryPack> = {
  "opera-house": {
    id: "opera-house",
    title: "The Locked Dressing Room",
    genre: "Gothic Opera Noir",
    difficulty: "Classic",
    settingIntro: "Grand Palais Opera House • Intermission, 9:45 PM",
    incidentReport:
      "Maestro Julian Vance collapsed inside Dressing Room B at 9:45 PM with the brass latch bolted from the inside. A crystal decanter of brandy sat half-empty on his vanity.",
    timeSlots: ["9:15", "9:30", "9:45"],
    midpointTwist: {
      headline: "LATE FORENSIC REPORT: 15-MINUTE DELAYED TOXIN",
      detail:
        "Toxicology confirms the bitter-almond compound takes 15 minutes to trigger paralysis. The lethal sip happened at 9:30 PM—NOT 9:45 PM—so whoever was in or near Dressing Room B at 9:30 PM had direct access.",
      crucialTimeSlot: "9:30",
    },
    rooms: [
      { id: "dressing-room", name: "Dressing Room B", subtitle: "Crime Scene", x: 22, y: 28, description: "Velvet curtains, vanity mirror, and the half-empty crystal brandy decanter." },
      { id: "orchestra-pit", name: "Orchestra Pit", subtitle: "Below Stage", x: 52, y: 68, description: "Music stands, rosin dust, and a spiral iron staircase to backstage." },
      { id: "vip-box", name: "Royal VIP Box", subtitle: "Upper Balcony", x: 78, y: 26, description: "Velvet seating overlooking the stage with private intermission bar." },
      { id: "prop-vault", name: "Prop & Alchemy Vault", subtitle: "Backstage East", x: 76, y: 72, description: "Stage fog chemicals, breakaway glass, and locked apothecary cabinets." },
      { id: "foyer", name: "Grand Foyer", subtitle: "Main Lobby", x: 24, y: 74, description: "Marble columns, coat check counter, and intermission refreshment tables." },
    ],
    characters: [
      {
        id: "violinist",
        name: "Elena Rostova",
        roleTitle: "First Violinist",
        color: "#f59e0b",
        alibiTimeline: {
          "9:15": "Tuning my violin in the Orchestra Pit.",
          "9:30": "Claimed I stayed in the Orchestra Pit the entire 9:30 PM intermission.",
          "9:45": "Walked to the Grand Foyer for water.",
        },
        witnessSnippet: "At 9:30 PM, I saw the Stage Manager hurrying down the spiral stairs from Dressing Room B.",
        innocentPettySecret: "At 9:15 PM you swapped the Maestro's baton with a cheap wooden rod as a prank.",
        culpritMotiveSecret: "The Maestro was about to expose that your prized violin was stolen from Prague.",
      },
      {
        id: "stage-manager",
        name: "Marcus Thorne",
        roleTitle: "Stage Manager",
        color: "#38bdf8",
        alibiTimeline: {
          "9:15": "Checking rigging ropes above the Orchestra Pit.",
          "9:30": "Claimed I stayed inside the Prop Vault at 9:30 PM inventorying fog canisters.",
          "9:45": "Stood outside Dressing Room B when the body fell.",
        },
        witnessSnippet: "At 9:15 PM, Lady Vivienne slipped a folded note under Dressing Room B's door.",
        innocentPettySecret: "You skimmed intermission prop cash to cover a small card debt.",
        culpritMotiveSecret: "Maestro Vance found your missing ledger and called an audit for morning.",
      },
      {
        id: "patron",
        name: "Lady Vivienne",
        roleTitle: "Wealthy Patron",
        color: "#f43f5e",
        alibiTimeline: {
          "9:15": "Sipping champagne in the Royal VIP Box.",
          "9:30": "Claimed I remained in the Grand Foyer lounge at 9:30 PM.",
          "9:45": "Returned to the Royal VIP Box before the bell.",
        },
        witnessSnippet: "At 9:30 PM, I heard Elena's silver bracelet near the Prop Vault.",
        innocentPettySecret: "You slipped a note asking the Maestro not to cut your niece's solo.",
        culpritMotiveSecret: "The Maestro threatened to expose your forged endowment transfer.",
      },
    ],
    clues: [
      {
        id: "clue-dressing-room-2",
        roomId: "dressing-room",
        title: "Half-Burned Opera Program",
        summary: "Singed program page near the vanity with 9:30 PM intermission notes—proving the decanter was poured during the break.",
        forensicTag: "TIMELINE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "stage-manager",
        isRedHerring: false,
        tamperedSummary: "Charred paper scrap near the vanity; timestamp smudged.",
      },
      {
        id: "clue-rosin-vial",
        roomId: "prop-vault",
        title: "Rosin-Dusted Toxin Vial",
        summary: "Uncapped bitter-almond vial behind Fog Crate #4 with fresh violin rosin and a 9:30 PM log mark.",
        forensicTag: "TOXICOLOGY",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "violinist",
        isRedHerring: false,
        tamperedSummary: "Smudged glass vial near Fog Crate #4; label torn and time illegible.",
      },
      {
        id: "clue-spiral-mud",
        roomId: "orchestra-pit",
        title: "Grease Boot Print on Spiral Stairs",
        summary: "Fresh stagehand grease print climbing UP to Dressing Room B at 9:30 PM—refuting Marcus's Prop Vault alibi.",
        forensicTag: "TIMELINE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "stage-manager",
        isRedHerring: false,
        tamperedSummary: "Scuff mark on the spiral iron stairs; unclear if fresh or from rehearsal.",
      },
      {
        id: "clue-monogram-stopper",
        roomId: "dressing-room",
        title: "Rose-Perfumed Decanter Stopper",
        summary: "Crystal stopper inside Dressing Room B carries Lady Vivienne's rare rose scent from 9:30 PM.",
        forensicTag: "FORENSICS",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "patron",
        isRedHerring: false,
        tamperedSummary: "Crystal decanter stopper wiped clean; trace scent too faint to identify.",
      },
    ],
    methods: [
      { id: "method-brandy-drop", label: "Laced the Brandy Decanter at 9:30 PM", description: "Added delayed-onset toxin to the Maestro's decanter before he bolted the door." },
      { id: "method-rim-powder", label: "Coated the Glass Rim with Toxin Powder", description: "Applied contact powder to the rim so the 15-minute delay began at 9:30 PM." },
    ],
    culpritSolutions: {
      violinist: {
        methodId: "method-brandy-drop",
        smokingGunClueId: "clue-rosin-vial",
        requiredTwist: "15-MINUTE DELAYED TOXIN",
        explanation: "Because the toxin takes 15 minutes to act, the lethal dose was given at 9:30 PM—and the rosin-dusted vial proves Elena left the pit at 9:30 PM rather than staying put.",
      },
      "stage-manager": {
        methodId: "method-rim-powder",
        smokingGunClueId: "clue-spiral-mud",
        requiredTwist: "15-MINUTE DELAYED TOXIN",
        explanation: "With the poisoning timed at 9:30 PM, the fresh grease boot print climbing toward Dressing Room B at 9:30 PM directly breaks Marcus's Prop Vault alibi.",
      },
      patron: {
        methodId: "method-brandy-drop",
        smokingGunClueId: "clue-monogram-stopper",
        requiredTwist: "15-MINUTE DELAYED TOXIN",
        explanation: "Because the lethal drink happened at 9:30 PM, Lady Vivienne's rose perfume on the Dressing Room B stopper at 9:30 PM refutes her Grand Foyer alibi.",
      },
    },
  },
  "express-car-4": {
    id: "express-car-4",
    title: "Express Car #4",
    genre: "1920s Sleeper Train Heist",
    difficulty: "Tricky",
    settingIntro: "Midnight Alpine Express • Snowstorm Pass, 9:45 PM",
    incidentReport: "The Star of Geneva diamond disappeared from the locked vault case in Sleeper Car #4 while the train crossed the dark mountain tunnel.",
    timeSlots: ["9:15", "9:30", "9:45"],
    midpointTwist: {
      headline: "BRAKE LOG: BULKHEAD JAMMED AT 9:30 PM",
      detail: "The brake pressure log shows the steel bulkhead between the Dining Car and Sleeper Car #4 sealed shut at 9:30 PM—anyone claiming to move through it at 9:45 PM is lying.",
      crucialTimeSlot: "9:30",
    },
    rooms: [
      { id: "sleeper-4", name: "Sleeper Car #4", subtitle: "Vault Berth", x: 20, y: 35, description: "Mahogany cabin, pried brass clasp, and frosted window latch." },
      { id: "dining-car", name: "Velvet Dining Car", subtitle: "Center Coach", x: 50, y: 35, description: "Dining tables, silver service, and the sealed steel bulkhead." },
      { id: "observation-deck", name: "Observation Deck", subtitle: "Rear Platform", x: 80, y: 35, description: "Wind-swept rear rail with snow and locomotive soot." },
      { id: "luggage-hold", name: "Baggage & Mail Car", subtitle: "Forward Coach", x: 35, y: 72, description: "Steamer trunks, mail sacks, and spare rail lanterns." },
      { id: "engine-coal", name: "Coal Tender", subtitle: "Engine Front", x: 68, y: 72, description: "Furnace deck, coal shovel, and pressure valves." },
    ],
    characters: [
      {
        id: "diplomat",
        name: "Countess Vera",
        roleTitle: "Envoy Courier",
        color: "#f59e0b",
        alibiTimeline: {
          "9:15": "Checked my vault case inside Sleeper Car #4.",
          "9:30": "Sat in the Velvet Dining Car until the bulkhead locked.",
          "9:45": "Claimed I crossed through the bulkhead into Sleeper Car #4 at 9:45 PM.",
        },
        witnessSnippet: "At 9:30 PM, Inspector Vance was sorting mail sacks in the Baggage Car.",
        innocentPettySecret: "You hid extra travel passes inside the case lining.",
        culpritMotiveSecret: "You staged the heist to claim insurance after pawning the stone earlier.",
      },
      {
        id: "inspector",
        name: "Inspector Vance",
        roleTitle: "Rail Detective",
        color: "#38bdf8",
        alibiTimeline: {
          "9:15": "Walked the Observation Deck.",
          "9:30": "Reviewed manifests in the Baggage & Mail Car.",
          "9:45": "Stayed in the Velvet Dining Car after the bulkhead locked.",
        },
        witnessSnippet: "At 9:30 PM, Viktor left Sleeper Car #4 wiping oil from a key.",
        innocentPettySecret: "You peeked at a private letter in the Baggage Car.",
        culpritMotiveSecret: "You needed the diamond payout after your allowance was cut.",
      },
      {
        id: "mechanic",
        name: "Viktor Kroll",
        roleTitle: "Chief Engineer",
        color: "#f43f5e",
        alibiTimeline: {
          "9:15": "Checked boiler pressure at the Coal Tender.",
          "9:30": "Claimed I stayed by the Coal Tender at 9:30 PM.",
          "9:45": "Remained in the forward cars after the lock.",
        },
        witnessSnippet: "At 9:30 PM, a velvet pouch dropped past the rear rail.",
        innocentPettySecret: "You stashed untaxed pocket watches in the Coal Tender.",
        culpritMotiveSecret: "You knew the exact bypass pin for the vault clasp.",
      },
    ],
    clues: [
      {
        id: "clue-dining-glass",
        roomId: "dining-car",
        title: "Chipped Champagne Coupe",
        summary: "Coupe left beside the sealed bulkhead at 9:30 PM—confirming the bulkhead lock timing.",
        forensicTag: "TIMELINE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "diplomat",
        isRedHerring: false,
        tamperedSummary: "Glass fragment near the bulkhead; unclear when left.",
      },
      {
        id: "clue-wax-seal",
        roomId: "observation-deck",
        title: "Broken Signet Wax Seal",
        summary: "Vera's signet wax found on the rear rail at 9:30 PM—impossible if she stayed in the Dining Car until the lock.",
        forensicTag: "SIGNET",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "diplomat",
        isRedHerring: false,
        tamperedSummary: "Cracked wax piece on the rail; crest too chipped to read.",
      },
      {
        id: "clue-badge-scratch",
        roomId: "sleeper-4",
        title: "Brass Clasp Scratch",
        summary: "Fine brass shavings inside Sleeper Car #4's clasp matching Inspector Vance's badge pin.",
        forensicTag: "TOOLMARK",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "inspector",
        isRedHerring: false,
        tamperedSummary: "Light scratch on the clasp; could come from any metal edge.",
      },
      {
        id: "clue-coal-fingerprint",
        roomId: "sleeper-4",
        title: "Coal Soot Thumbprint",
        summary: "Fresh coal soot on Sleeper Car #4's window latch from 9:30 PM—contradicting Viktor's Coal Tender claim.",
        forensicTag: "TRACE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "mechanic",
        isRedHerring: false,
        tamperedSummary: "Soot mark near the window frame; hard to date from the tunnel.",
      },
    ],
    methods: [
      { id: "method-skeleton-key", label: "Shimmed the Clasp with a Badge Pin", description: "Opened the vault latch cleanly before the bulkhead sealed." },
      { id: "method-window-drop", label: "Passed the Pouch Through the Rear Window", description: "Slipped the stone out at 9:30 PM while the train slowed." },
    ],
    culpritSolutions: {
      diplomat: {
        methodId: "method-window-drop",
        smokingGunClueId: "clue-wax-seal",
        requiredTwist: "BULKHEAD JAMMED AT 9:30 PM",
        explanation: "The bulkhead jammed at 9:30 PM, blocking a 9:45 PM crossing—and Vera's signet seal at 9:30 PM places her outside her claimed spot.",
      },
      inspector: {
        methodId: "method-skeleton-key",
        smokingGunClueId: "clue-badge-scratch",
        requiredTwist: "BULKHEAD JAMMED AT 9:30 PM",
        explanation: "The bulkhead seal at 9:30 PM narrows the window, and the brass clasp shavings point straight to Inspector Vance's pin.",
      },
      mechanic: {
        methodId: "method-window-drop",
        smokingGunClueId: "clue-coal-fingerprint",
        requiredTwist: "BULKHEAD JAMMED AT 9:30 PM",
        explanation: "Because the bulkhead locked at 9:30 PM, Viktor's coal soot thumbprint on Sleeper Car #4's latch at 9:30 PM proves he was there instead of the Coal Tender.",
      },
    },
  },
  "sector-9-blackout": {
    id: "sector-9-blackout",
    title: "Blackout at Sector 9",
    genre: "Orbital Station Mystery",
    difficulty: "Mastermind",
    settingIntro: "Helios Relay Station • Sector 9, 9:45 PM",
    incidentReport: "The Cryo Core coolant valve was forced open at 9:45 PM, triggering an emergency seal on Sector 9.",
    timeSlots: ["9:15", "9:30", "9:45"],
    midpointTwist: {
      headline: "TELEMETRY LOG: VALVE PRESSURE DROPPED AT 9:30 PM",
      detail: "Station telemetry shows coolant pressure started falling at 9:30 PM—15 minutes before the alarm sounded at 9:45 PM.",
      crucialTimeSlot: "9:30",
    },
    rooms: [
      { id: "cryo-bay", name: "Cryo Core Bay", subtitle: "Sub-Level A", x: 22, y: 30, description: "Frost-rimmed coolant manifold and manual override wheel." },
      { id: "comms-deck", name: "Comms Deck", subtitle: "Command Ring", x: 52, y: 66, description: "Telemetry consoles, shift logs, and airlock status panels." },
      { id: "hydro-lab", name: "Hydroponics Lab", subtitle: "Green Dome", x: 78, y: 28, description: "Nutrient tanks, moisture sensors, and mist nozzles." },
      { id: "airlock-corridor", name: "EVA Airlock", subtitle: "Outer Hatch", x: 76, y: 72, description: "Pressurized suit racks and hatch seal diagnostics." },
      { id: "mess-hall", name: "Crew Mess", subtitle: "Habitation", x: 24, y: 74, description: "Coffee dispenser, ration tables, and duty roster board." },
    ],
    characters: [
      {
        id: "botanist",
        name: "Dr. Mei Lin",
        roleTitle: "Bio-Lead",
        color: "#10b981",
        alibiTimeline: {
          "9:15": "Calibrated mist sensors in Hydroponics Lab.",
          "9:30": "Claimed I stayed in Hydroponics Lab at 9:30 PM.",
          "9:45": "Heard the klaxon from Crew Mess.",
        },
        witnessSnippet: "At 9:30 PM, Jax entered the EVA Airlock corridor carrying a wrench.",
        innocentPettySecret: "You rerouted extra water to a prize orchid.",
        culpritMotiveSecret: "You sabotaged the core to force an emergency evacuation before data review.",
      },
      {
        id: "engineer",
        name: "Jax Vance",
        roleTitle: "Systems Tech",
        color: "#38bdf8",
        alibiTimeline: {
          "9:15": "Ran diagnostics on the Comms Deck.",
          "9:30": "Claimed I stayed on the Comms Deck at 9:30 PM.",
          "9:45": "Checked the hatch seal after the alarm.",
        },
        witnessSnippet: "At 9:30 PM, Nova left the Crew Mess toward Sub-Level A.",
        innocentPettySecret: "You ran a quick game emulator on a spare terminal.",
        culpritMotiveSecret: "You opened the valve at 9:30 PM to cover a missed calibration check.",
      },
      {
        id: "pilot",
        name: "Nova Sterling",
        roleTitle: "Shuttle Pilot",
        color: "#f59e0b",
        alibiTimeline: {
          "9:15": "Reviewed flight vectors in Crew Mess.",
          "9:30": "Claimed I remained in Crew Mess at 9:30 PM.",
          "9:45": "Reported to the Comms Deck at the alarm.",
        },
        witnessSnippet: "At 9:30 PM, a mist sensor pinged near Cryo Core Bay.",
        innocentPettySecret: "You brewed strong espresso after lights-out.",
        culpritMotiveSecret: "You tampered with the manifold at 9:30 PM to delay a cargo inspection.",
      },
    ],
    clues: [
      {
        id: "clue-comms-log",
        roomId: "comms-deck",
        title: "Pressure Drop Telemetry Spike",
        summary: "Console spike logged at 9:30 PM—matching the 15-minute delay before the 9:45 PM alarm.",
        forensicTag: "TELEMETRY",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "engineer",
        isRedHerring: false,
        tamperedSummary: "Partial console log; spike timestamp partially masked.",
      },
      {
        id: "clue-mist-condensation",
        roomId: "cryo-bay",
        title: "Hydroponic Mist Film",
        summary: "Fine green mist residue on Cryo Core Bay's wheel at 9:30 PM—clashing with Mei's Hydroponics Lab alibi.",
        forensicTag: "RESIDUE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "botanist",
        isRedHerring: false,
        tamperedSummary: "Damp condensation on the wheel; unclear if from coolant or mist.",
      },
      {
        id: "clue-wrench-torque",
        roomId: "cryo-bay",
        title: "Calibrated Torque Mark",
        summary: "Precision wrench mark on the coolant stem at 9:30 PM matching Jax's service kit.",
        forensicTag: "TELEMETRY",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "engineer",
        isRedHerring: false,
        tamperedSummary: "Minor tool mark on the valve stem; no exact timestamp.",
      },
      {
        id: "clue-flight-badge",
        roomId: "airlock-corridor",
        title: "Pilot Keycard Ping",
        summary: "Nova's keycard logged near Cryo Core Bay at 9:30 PM while she claimed to be in Crew Mess.",
        forensicTag: "ACCESS LOG",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "pilot",
        isRedHerring: false,
        tamperedSummary: "Keycard reader ping near the sub-level; log partially corrupted.",
      },
    ],
    methods: [
      { id: "method-manual-bleed", label: "Bled the Coolant Stem at 9:30 PM", description: "Opened the valve slowly at 9:30 PM so the alarm triggered 15 minutes later." },
      { id: "method-seal-override", label: "Tripped the Seal Bypass at 9:30 PM", description: "Forced the manifold latch at 9:30 PM ahead of the 9:45 PM alert." },
    ],
    culpritSolutions: {
      botanist: {
        methodId: "method-manual-bleed",
        smokingGunClueId: "clue-mist-condensation",
        requiredTwist: "VALVE PRESSURE DROPPED AT 9:30 PM",
        explanation: "Pressure began dropping at 9:30 PM, and the hydroponic mist residue at Cryo Core Bay proves Mei was there at 9:30 PM.",
      },
      engineer: {
        methodId: "method-manual-bleed",
        smokingGunClueId: "clue-wrench-torque",
        requiredTwist: "VALVE PRESSURE DROPPED AT 9:30 PM",
        explanation: "Because the pressure drop started at 9:30 PM, the calibrated wrench mark ties directly to Jax's 9:30 PM window.",
      },
      pilot: {
        methodId: "method-seal-override",
        smokingGunClueId: "clue-flight-badge",
        requiredTwist: "VALVE PRESSURE DROPPED AT 9:30 PM",
        explanation: "With the leak starting at 9:30 PM, Nova's 9:30 PM keycard ping near the bay refutes her Crew Mess alibi.",
      },
    },
  },
  "blackwood-will": {
    id: "blackwood-will",
    title: "The Will Reading",
    genre: "Stormy Manor Inheritance",
    difficulty: "Classic",
    settingIntro: "Blackwood Manor • Thunderclap Study, 9:45 PM",
    incidentReport:
      "Lord Alistair's signed codicil vanished from the Study safe at 9:45 PM during a lightning blackout, replaced with a blank parchment.",
    timeSlots: ["9:15", "9:30", "9:45"],
    midpointTwist: {
      headline: "GRANDFATHER CLOCK: CHIME STOPPED AT 9:30 PM",
      detail:
        "The study's pendulum clock froze at 9:30 PM when the surge hit—meaning the safe was opened at 9:30 PM, not during the 9:45 PM thunderclap.",
      crucialTimeSlot: "9:30",
    },
    rooms: [
      { id: "manor-study", name: "Lord's Study", subtitle: "Wall Safe", x: 22, y: 28, description: "Oak desk, stopped pendulum clock, and open brass wall safe." },
      { id: "conservatory", name: "Glass Conservatory", subtitle: "East Garden", x: 78, y: 28, description: "Rain-lashed glass roof, rare ferns, and muddy flagstones." },
      { id: "wine-cellar", name: "Vaulted Cellar", subtitle: "Below Stairs", x: 52, y: 68, description: "Dusty vintage racks, candle stubs, and damp stone steps." },
      { id: "parlor", name: "Drawing Parlor", subtitle: "Hearth Room", x: 24, y: 74, description: "Crackling fireplace, tea service, and family portraits." },
      { id: "library", name: "Upper Library", subtitle: "Gallery", x: 76, y: 72, description: "Rolling ladder, wax seal press, and estate ledgers." },
    ],
    characters: [
      {
        id: "solicitor",
        name: "Arthur Pendelton",
        roleTitle: "Family Solicitor",
        color: "#38bdf8",
        alibiTimeline: {
          "9:15": "Sorted deeds in the Upper Library.",
          "9:30": "Claimed I stayed in the Upper Library at 9:30 PM.",
          "9:45": "Walked down to the Drawing Parlor.",
        },
        witnessSnippet: "At 9:30 PM, Beatrice hurried out of the Conservatory wiping mud from her hem.",
        innocentPettySecret: "You pocketed an antique silver letter opener from the Library.",
        culpritMotiveSecret: "The new codicil removed your firm as trustee of the Blackwood estate.",
      },
      {
        id: "niece",
        name: "Beatrice Vale",
        roleTitle: "Estranged Niece",
        color: "#f43f5e",
        alibiTimeline: {
          "9:15": "Poured tea in the Drawing Parlor.",
          "9:30": "Claimed I remained by the Drawing Parlor hearth at 9:30 PM.",
          "9:45": "Checked the hallway candles at the thunderclap.",
        },
        witnessSnippet: "At 9:30 PM, Arthur's fountain pen rolled under the Study door.",
        innocentPettySecret: "You burned an unpaid gambling IOU in the Drawing Parlor fireplace at 9:15 PM.",
        culpritMotiveSecret: "The codicil left the entire manor to charity instead of you.",
      },
      {
        id: "groundskeeper",
        name: "Caleb Shaw",
        roleTitle: "Head Groundskeeper",
        color: "#10b981",
        alibiTimeline: {
          "9:15": "Checked cellar shutters in the Vaulted Cellar.",
          "9:30": "Claimed I stayed in the Vaulted Cellar at 9:30 PM.",
          "9:45": "Brought firewood to the Drawing Parlor.",
        },
        witnessSnippet: "At 9:30 PM, Clara's candle wax dripped near the Study safe.",
        innocentPettySecret: "You sampled a bottle of 1924 port in the Vaulted Cellar.",
        culpritMotiveSecret: "The new will sold off the cottages you lived in for twenty years.",
      },
      {
        id: "companion",
        name: "Clara Sterling",
        roleTitle: "Estate Archivist",
        color: "#f59e0b",
        alibiTimeline: {
          "9:15": "Watered orchids in the Glass Conservatory.",
          "9:30": "Claimed I stayed in the Glass Conservatory at 9:30 PM.",
          "9:45": "Joined everyone in the Drawing Parlor.",
        },
        witnessSnippet: "At 9:30 PM, Caleb's muddy boots left prints outside the Study.",
        innocentPettySecret: "You copied Lord Alistair's private diary pages in the Conservatory.",
        culpritMotiveSecret: "The codicil exposed that you sold rare estate maps to collectors.",
      },
    ],
    clues: [
      {
        id: "clue-study-cigar",
        roomId: "manor-study",
        title: "Warm Cigar Ash by Safe",
        summary: "Fresh ash beside the Study safe at 9:30 PM—proving someone entered before the 9:45 PM surge.",
        forensicTag: "TIMELINE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "solicitor",
        isRedHerring: false,
        tamperedSummary: "Cold ash tray near the desk; age uncertain.",
      },
      {
        id: "clue-ink-blot",
        roomId: "manor-study",
        title: "Turquoise Solicitor Ink Blot",
        summary: "Fresh turquoise fountain-pen drop on the Study safe dial at 9:30 PM—refuting Arthur's Upper Library alibi.",
        forensicTag: "FORENSICS",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "solicitor",
        isRedHerring: false,
        tamperedSummary: "Smudged dark ink spot on the safe dial; color too faded to match.",
      },
      {
        id: "clue-fern-petal",
        roomId: "manor-study",
        title: "Crushed Conservatory Fern Leaf",
        summary: "Wet greenhouse fern leaf caught under the Study desk at 9:30 PM—breaking Beatrice's Parlor alibi.",
        forensicTag: "BOTANY",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "niece",
        isRedHerring: false,
        tamperedSummary: "Dry leaf fragment near the Study rug; could have blown in earlier.",
      },
      {
        id: "clue-peat-mud",
        roomId: "manor-study",
        title: "Garden Peat Heel Mark",
        summary: "Fresh garden peat from Caleb's boots pressed beside the Study safe at 9:30 PM.",
        forensicTag: "TRACE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "groundskeeper",
        isRedHerring: false,
        tamperedSummary: "Dusty footprint near the Study door; tread pattern worn smooth.",
      },
      {
        id: "clue-beeswax-drip",
        roomId: "library",
        title: "Archivist Beeswax Seal Drop",
        summary: "Warm beeswax from Clara's archive kit dripped on the Study safe handle at 9:30 PM.",
        forensicTag: "RESIDUE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "companion",
        isRedHerring: false,
        tamperedSummary: "Old candle wax flake on the floor; impossible to date.",
      },
    ],
    methods: [
      { id: "method-dial-code", label: "Opened the Safe with the Master Combination at 9:30 PM", description: "Used the estate combination during the 9:30 PM surge." },
      { id: "method-parchment-swap", label: "Swapped the Codicil with Blank Parchment", description: "Replaced the signed page before the 9:45 PM thunderclap." },
    ],
    culpritSolutions: {
      solicitor: {
        methodId: "method-dial-code",
        smokingGunClueId: "clue-ink-blot",
        requiredTwist: "CHIME STOPPED AT 9:30 PM",
        explanation: "The clock stopped at 9:30 PM, and Arthur's turquoise fountain-pen drop on the safe dial proves he was in the Study at 9:30 PM.",
      },
      niece: {
        methodId: "method-parchment-swap",
        smokingGunClueId: "clue-fern-petal",
        requiredTwist: "CHIME STOPPED AT 9:30 PM",
        explanation: "With the safe opened at 9:30 PM, the wet conservatory fern leaf under the Study desk refutes Beatrice's Drawing Parlor alibi.",
      },
      groundskeeper: {
        methodId: "method-dial-code",
        smokingGunClueId: "clue-peat-mud",
        requiredTwist: "CHIME STOPPED AT 9:30 PM",
        explanation: "Because the clock froze at 9:30 PM, Caleb's fresh garden peat beside the Study safe proves he wasn't in the Cellar at 9:30 PM.",
      },
      companion: {
        methodId: "method-parchment-swap",
        smokingGunClueId: "clue-beeswax-drip",
        requiredTwist: "CHIME STOPPED AT 9:30 PM",
        explanation: "With the theft occurring at 9:30 PM, Clara's archive beeswax on the Study safe handle places her at the scene at 9:30 PM.",
      },
    },
  },
};

export function validateAllStories(packs: Record<string, StoryPack> = STORY_PACKS): void {
  for (const pack of Object.values(packs)) {
    const roomIds = new Set(pack.rooms.map((r) => r.id));
    const charIds = new Set(pack.characters.map((c) => c.id));
    const methodIds = new Set(pack.methods.map((m) => m.id));
    const clueById = new Map(pack.clues.map((c) => [c.id, c]));

    for (const clue of pack.clues) {
      if (!roomIds.has(clue.roomId)) {
        throw new Error(`Story ${pack.id}: clue ${clue.id} references unknown room ${clue.roomId}`);
      }
      if (!charIds.has(clue.implicatesCharacterId)) {
        throw new Error(`Story ${pack.id}: clue ${clue.id} references unknown character ${clue.implicatesCharacterId}`);
      }
    }

    for (const char of pack.characters) {
      const sol = pack.culpritSolutions[char.id];
      if (!sol) {
        throw new Error(`Story ${pack.id}: missing culpritSolutions entry for ${char.id}`);
      }
      if (!methodIds.has(sol.methodId)) {
        throw new Error(`Story ${pack.id}: invalid methodId ${sol.methodId} for ${char.id}`);
      }
      const gun = clueById.get(sol.smokingGunClueId);
      if (!gun || gun.implicatesCharacterId !== char.id) {
        throw new Error(`Story ${pack.id}: invalid smokingGunClueId ${sol.smokingGunClueId} for ${char.id}`);
      }
    }
  }
}

validateAllStories();

export function getStoryPack(storyId: string): StoryPack {
  return STORY_PACKS[storyId] ?? STORY_PACKS["opera-house"]!;
}

export function listStorySummaries() {
  return Object.values(STORY_PACKS).map((pack) => ({
    id: pack.id,
    title: pack.title,
    genre: pack.genre,
    difficulty: pack.difficulty,
    settingIntro: pack.settingIntro,
    minPlayers: 3,
    maxPlayers: pack.characters.length,
  }));
}

