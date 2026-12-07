export interface StoryRoom {
  id: string;
  name: string;
  subtitle: string;
  x: number; // percentage on 2D floor plan (0-100)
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
  tamperedSummary: string; // Shown if the Culprit uses their 1 Tamper Action on this clue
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
  /** Maps characterId -> canonical solution when that character is chosen as Culprit */
  culpritSolutions: Record<
    string,
    {
      methodId: string;
      smokingGunClueId: string;
      explanation: string;
    }
  >;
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
      headline: "LATE FORENSIC REPORT: DELAYED TOXIN",
      detail:
        "Toxicology confirms the bitter almond compound takes exactly 15 minutes to induce paralysis. The Maestro drank the poison at 9:30 PM—NOT 9:45 PM—and bolted the door himself right before collapsing!",
      crucialTimeSlot: "9:30",
    },
    rooms: [
      {
        id: "dressing-room",
        name: "Dressing Room B",
        subtitle: "Crime Scene",
        x: 22,
        y: 28,
        description: "Velvet curtains, shattered vanity mirror, and the half-empty crystal brandy decanter.",
      },
      {
        id: "orchestra-pit",
        name: "Orchestra Pit",
        subtitle: "Below Stage",
        x: 52,
        y: 68,
        description: "Music stands, rosin dust, and a narrow spiral iron staircase leading backstage.",
      },
      {
        id: "vip-box",
        name: "Royal VIP Box",
        subtitle: "Upper Balcony",
        x: 78,
        y: 26,
        description: "Gold-trimmed velvet seating overlooking the stage with private bar service.",
      },
      {
        id: "prop-vault",
        name: "Prop & Alchemy Vault",
        subtitle: "Backstage East",
        x: 76,
        y: 72,
        description: "Stage fog chemicals, theatrical breakaway glass, and locked apothecary cabinets.",
      },
      {
        id: "foyer",
        name: "Grand Foyer",
        subtitle: "Main Lobby",
        x: 24,
        y: 74,
        description: "Marble columns, coat check counter, and intermission champagne tables.",
      },
    ],
    characters: [
      {
        id: "violinist",
        name: "Elena Rostova",
        roleTitle: "First Violinist",
        color: "#f59e0b",
        alibiTimeline: {
          "9:15": "Tuning my Stradivarius in the Orchestra Pit.",
          "9:30": "Still in the Orchestra Pit rehearsing the Act II cadenza.",
          "9:45": "Walked to the Grand Foyer for sparkling water.",
        },
        witnessSnippet: "At 9:30 PM, I saw the Stage Manager hurrying down the spiral stairs from Dressing Room B.",
        innocentPettySecret:
          "You secretly swapped the Maestro's conductor baton with a cheap replica at 9:15 to ruin his tempo.",
        culpritMotiveSecret:
          "The Maestro was about to publicly expose that your prized Stradivarius was stolen from the Prague Conservatory.",
      },
      {
        id: "stage-manager",
        name: "Marcus Thorne",
        roleTitle: "Stage Manager",
        color: "#38bdf8",
        alibiTimeline: {
          "9:15": "Checking rigging ropes above the Orchestra Pit.",
          "9:30": "Inventorying fog canisters inside the Prop Vault.",
          "9:45": "Standing outside Dressing Room B when the body fell.",
        },
        witnessSnippet: "At 9:15 PM, the Patron slipped a folded envelope under Dressing Room B's door.",
        innocentPettySecret:
          "You were siphoning petty cash from the Prop Vault budget to pay off racing debts.",
        culpritMotiveSecret:
          "Maestro Vance discovered your embezzlement ledger and scheduled an audit for tomorrow morning.",
      },
      {
        id: "patron",
        name: "Lady Vivienne",
        roleTitle: "Wealthy Patron",
        color: "#f43f5e",
        alibiTimeline: {
          "9:15": "Sipping champagne in the Royal VIP Box.",
          "9:30": "Powdered my nose in the Grand Foyer lounge.",
          "9:45": "Returned to the Royal VIP Box before the bell.",
        },
        witnessSnippet: "At 9:30 PM, I heard the First Violinist's distinctive silver bracelet clinking near the Prop Vault.",
        innocentPettySecret:
          "You slipped a love letter under the Maestro's door at 9:15 begging him not to cancel your niece's solo.",
        culpritMotiveSecret:
          "The Maestro threatened to reveal you forged the endowment deed for the Opera House.",
      },
      {
        id: "understudy",
        name: "Julian Reed",
        roleTitle: "Assistant Conductor",
        color: "#a855f7",
        alibiTimeline: {
          "9:15": "Reviewing score notes in the Grand Foyer.",
          "9:30": "Delivering fresh brandy to Dressing Room B, then left immediately.",
          "9:45": "Warming up the brass section in the Orchestra Pit.",
        },
        witnessSnippet: "At 9:45 PM, Lady Vivienne's velvet glove was lying on the floor outside the Prop Vault.",
        innocentPettySecret:
          "You diluted the Maestro's brandy with cheap tea at 9:30 hoping he'd get a stomach ache so you could conduct Act II.",
        culpritMotiveSecret:
          "The Maestro blacklisted you from every symphony in Europe after you leaked his unfinished score.",
      },
      {
        id: "archivist",
        name: "Dr. Aris Thorne",
        roleTitle: "Opera Archivist",
        color: "#10b981",
        alibiTimeline: {
          "9:15": "Cataloging rare manuscripts in the Prop Vault.",
          "9:30": "Examining acoustic angles from the Royal VIP Box.",
          "9:45": "Chatting with ushers in the Grand Foyer.",
        },
        witnessSnippet: "At 9:30 PM, the Assistant Conductor had purple chemical stains on his cuff in the corridor.",
        innocentPettySecret:
          "You stole an original 1890 Mozart autograph sheet from the VIP Box display case.",
        culpritMotiveSecret:
          "Maestro Vance realized the 'priceless' manuscripts you sold him were modern forgeries.",
      },
      {
        id: "soprano",
        name: "Camille Laurent",
        roleTitle: "Lead Soprano",
        color: "#fb7185",
        alibiTimeline: {
          "9:15": "Vocal warmups in the Grand Foyer green room.",
          "9:30": "Resting privately in the Royal VIP Box.",
          "9:45": "Waiting in the wings beside the Orchestra Pit.",
        },
        witnessSnippet: "At 9:15 PM, the Archivist unlocked the restricted poison cabinet in the Prop Vault.",
        innocentPettySecret:
          "You hid a throat-numbing lozenge tin inside the VIP Box cushions because unauthorized meds violate your contract.",
        culpritMotiveSecret:
          "The Maestro was replacing you with your 19-year-old understudy for the recorded gala broadcast.",
      },
    ],
    clues: [
      {
        id: "clue-rosin-vial",
        roomId: "prop-vault",
        title: "Uncapped Bitter-Almond Vial",
        summary: "Found behind Stage Fog crate #4. Smudged with violin rosin dust and a 9:30 PM sign-out smudge.",
        forensicTag: "TOXICOLOGY",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "violinist",
        isRedHerring: false,
        tamperedSummary: "Found behind Stage Fog crate #4. Label is scratched off; timestamp smudged beyond reading.",
      },
      {
        id: "clue-spiral-mud",
        roomId: "orchestra-pit",
        title: "Boot Print on Spiral Iron Stairs",
        summary: "Stagehand grease boot print heading UP toward Dressing Room B at 9:30 PM—contradicting Marcus's Prop Vault claim.",
        forensicTag: "TIMELINE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "stage-manager",
        isRedHerring: false,
        tamperedSummary: "Faint scuff mark on the spiral iron stairs. Too smeared to match any shoe size or time.",
      },
      {
        id: "clue-monogram-stopper",
        roomId: "dressing-room",
        title: "Crystal Decanter Stopper",
        summary: "Coated in imported French rose perfume worn only by Lady Vivienne—proving she entered Dressing Room B at 9:30 PM.",
        forensicTag: "FORENSICS",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "patron",
        isRedHerring: false,
        tamperedSummary: "Crystal decanter stopper wiped clean with a silk handkerchief; faint trace of cologne remains.",
      },
      {
        id: "clue-tea-stain",
        roomId: "foyer",
        title: "Coat-Check Apothecary Receipt",
        summary: "Receipt timed 9:28 PM in Julian Reed's coat pocket for concentrated bitter-almond extract.",
        forensicTag: "DOCUMENT",
        timestampHint: "9:28 PM",
        implicatesCharacterId: "understudy",
        isRedHerring: false,
        tamperedSummary: "Torn coat-check stub from the Grand Foyer; the ink is water-damaged and unreadable.",
      },
      {
        id: "clue-vip-residue",
        roomId: "vip-box",
        title: "Silver Measuring Spoon",
        summary: "Tucked under the VIP Box velvet rail at 9:30 PM with fresh crystallization matching the decanter poison.",
        forensicTag: "TRACE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "archivist",
        isRedHerring: false,
        tamperedSummary: "A tarnished silver spoon found under the VIP Box seat; appears to be from intermission dessert.",
      },
      {
        id: "clue-glove-fiber",
        roomId: "prop-vault",
        title: "Crimson Opera Glove Thread",
        summary: "Snagged on the Prop Vault apothecary latch at 9:30 PM—matching Camille's Act I gown.",
        forensicTag: "FIBER",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "soprano",
        isRedHerring: false,
        tamperedSummary: "A loose red thread caught on the Prop Vault door; could belong to any stage curtain.",
      },
    ],
    methods: [
      {
        id: "method-brandy-drop",
        label: "Laced the Crystal Brandy Decanter at 9:30 PM",
        description: "Slipped delayed-onset toxin into the Maestro's intermission decanter before he locked his door.",
      },
      {
        id: "method-rim-powder",
        label: "Coated the Glass Rim with Contact Powder",
        description: "Applied odorless crystalline powder to the glass rim so the toxin activated on his second sip.",
      },
      {
        id: "method-decoy-tonic",
        label: "Swapped His Throat Tonic Bottle",
        description: "Replaced his vocal-rest tonic with an identical bottle containing concentrated extract.",
      },
    ],
    culpritSolutions: {
      violinist: {
        methodId: "method-brandy-drop",
        smokingGunClueId: "clue-rosin-vial",
        explanation:
          "Elena left the Orchestra Pit at 9:30 PM, took the toxin from the Prop Vault leaving violin rosin on the vial, and laced the Maestro's brandy.",
      },
      "stage-manager": {
        methodId: "method-rim-powder",
        smokingGunClueId: "clue-spiral-mud",
        explanation:
          "Marcus claimed to be in the Prop Vault at 9:30 PM, but his grease boot print proves he climbed the spiral stairs into Dressing Room B.",
      },
      patron: {
        methodId: "method-brandy-drop",
        smokingGunClueId: "clue-monogram-stopper",
        explanation:
          "Lady Vivienne wasn't in the Foyer at 9:30 PM—her signature French rose perfume on the decanter stopper places her at the crime scene.",
      },
      understudy: {
        methodId: "method-decoy-tonic",
        smokingGunClueId: "clue-tea-stain",
        explanation:
          "Julian admitted visiting Dressing Room B at 9:30 PM, and the 9:28 PM apothecary receipt proves he carried the lethal extract, not harmless tea.",
      },
      archivist: {
        methodId: "method-rim-powder",
        smokingGunClueId: "clue-vip-residue",
        explanation:
          "Dr. Aris measured the dose in the VIP Box at 9:30 PM before slipping next door to coat the Maestro's glass rim.",
      },
      soprano: {
        methodId: "method-decoy-tonic",
        smokingGunClueId: "clue-glove-fiber",
        explanation:
          "Camille wasn't resting in the VIP Box at 9:30 PM—crimson fibers from her gown snagged on the Prop Vault poison cabinet.",
      },
    },
  },
  "express-car-4": {
    id: "express-car-4",
    title: "Express Car #4",
    genre: "1920s Sleeper Train Heist",
    difficulty: "Tricky",
    settingIntro: "Trans-Alpine Midnight Express • Snowstorm Pass, 9:45 PM",
    incidentReport:
      "The Star of Geneva diamond vanished from the Diplomat's chained briefcase in Sleeper Car #4 during the 15-minute tunnel blackout.",
    timeSlots: ["9:15", "9:30", "9:45"],
    midpointTwist: {
      headline: "CONDUCTOR LOG: COUPLING LOCKED AT 9:30 PM",
      detail:
        "The conductor's emergency brake log proves the iron bulkhead between the Dining Car and Sleeper Car #4 jammed shut at 9:30 PM—nobody could cross between the front and rear cars at 9:45 PM!",
      crucialTimeSlot: "9:30",
    },
    rooms: [
      {
        id: "sleeper-4",
        name: "Sleeper Car #4",
        subtitle: "Vault Compartment",
        x: 20,
        y: 35,
        description: "Mahogany berths, pried brass luggage locks, and frosted window latches.",
      },
      {
        id: "dining-car",
        name: "Velvet Dining Car",
        subtitle: "Center Carriage",
        x: 50,
        y: 35,
        description: "White tablecloths, silver cloches, and the jammed bulkhead door.",
      },
      {
        id: "observation-deck",
        name: "Observation Deck",
        subtitle: "Rear Caboose",
        x: 80,
        y: 35,
        description: "Open-air iron railing lashed by freezing alpine wind and soot.",
      },
      {
        id: "luggage-hold",
        name: "Baggage & Mail Car",
        subtitle: "Forward Carriage",
        x: 35,
        y: 72,
        description: "Stacked steamer trunks, postal sacks, and spare conductor lanterns.",
      },
      {
        id: "engine-coal",
        name: "Coal Tender & Boiler",
        subtitle: "Locomotive Front",
        x: 68,
        y: 72,
        description: "Roaring furnace doors, coal dust, and pressure gauges.",
      },
    ],
    characters: [
      {
        id: "diplomat",
        name: "Countess Vera",
        roleTitle: "Envoy Courier",
        color: "#f59e0b",
        alibiTimeline: {
          "9:15": "Guarding my briefcase inside Sleeper Car #4.",
          "9:30": "Having late supper in the Velvet Dining Car.",
          "9:45": "Returned to Sleeper Car #4 and discovered the theft.",
        },
        witnessSnippet: "At 9:30 PM, the Inspector was rummaging through postal sacks in the Baggage Car.",
        innocentPettySecret:
          "You were carrying counterfeit diplomatic passports inside the false bottom of your briefcase.",
        culpritMotiveSecret:
          "You already pawned the real diamond in Vienna and staged the train heist to collect the insurance payout.",
      },
      {
        id: "inspector",
        name: "Inspector Vance",
        roleTitle: "Rail Detective",
        color: "#38bdf8",
        alibiTimeline: {
          "9:15": "Patrolling the Observation Deck.",
          "9:30": "Checking manifests in the Baggage & Mail Car.",
          "9:45": "Questioning staff in the Velvet Dining Car.",
        },
        witnessSnippet: "At 9:30 PM, the Mechanic emerged from Sleeper Car #4 wiping oil off a skeleton key.",
        innocentPettySecret:
          "You were secretly reading Countess Vera's private diplomatic telegrams in the Baggage Car.",
        culpritMotiveSecret:
          "Your pension was frozen, and one fenced diamond would let you retire in Monte Carlo.",
      },
      {
        id: "mechanic",
        name: "Viktor Kroll",
        roleTitle: "Chief Engineer",
        color: "#f43f5e",
        alibiTimeline: {
          "9:15": "Stoking pressure in the Coal Tender & Boiler.",
          "9:30": "Inspecting brake lines near the Baggage & Mail Car.",
          "9:45": "Warming up in the Velvet Dining Car.",
        },
        witnessSnippet: "At 9:30 PM, Countess Vera tossed a small velvet pouch toward the Observation Deck.",
        innocentPettySecret:
          "You were smuggling untaxed Swiss watches inside the Coal Tender toolbox.",
        culpritMotiveSecret:
          "You built the custom lock on the diplomat's briefcase and knew its exact bypass pin.",
      },
    ],
    clues: [
      {
        id: "clue-wax-seal",
        roomId: "observation-deck",
        title: "Broken Royal Wax Seal",
        summary: "Found wedged in the Observation Deck railing at 9:30 PM with Countess Vera's personal signet imprint.",
        forensicTag: "SIGNET",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "diplomat",
        isRedHerring: false,
        tamperedSummary: "Crushed red wax fragment frozen to the rear railing; crest is illegible.",
      },
      {
        id: "clue-badge-scratch",
        roomId: "sleeper-4",
        title: "Brass Rail-Badge Scratch",
        summary: "Fresh brass metal shavings inside the pried briefcase clasp matching Inspector Vance's badge pin.",
        forensicTag: "TOOLMARK",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "inspector",
        isRedHerring: false,
        tamperedSummary: "Scratch marks around the briefcase lock; consistent with any metal pry-bar.",
      },
      {
        id: "clue-coal-fingerprint",
        roomId: "sleeper-4",
        title: "Anthracite Coal Thumbprint",
        summary: "Oily locomotive coal smudge pressed onto the inside of Sleeper Car #4's frosted window latch at 9:30 PM.",
        forensicTag: "TRACE",
        timestampHint: "9:30 PM",
        implicatesCharacterId: "mechanic",
        isRedHerring: false,
        tamperedSummary: "Soot smudge near the window frame; likely blown in from the tunnel.",
      },
    ],
    methods: [
      {
        id: "method-skeleton-key",
        label: "Picked the Briefcase with a Master Rail Key",
        description: "Opened the chained briefcase cleanly during the 9:30 PM tunnel blackout without tripping the alarm.",
      },
      {
        id: "method-window-drop",
        label: "Dropped the Diamond to an Accomplice via Window",
        description: "Unlatched Sleeper Car #4's frosted window at 9:30 PM to drop the weighted pouch at the tunnel marker.",
      },
      {
        id: "method-decoy-swap",
        label: "Swapped the Diamond with Cut Quartz",
        description: "Replaced the stone inside the velvet pouch before the bulkhead jammed at 9:30 PM.",
      },
    ],
    culpritSolutions: {
      diplomat: {
        methodId: "method-decoy-swap",
        smokingGunClueId: "clue-wax-seal",
        explanation:
          "Countess Vera broke her own signet seal at 9:30 PM to swap the stone before claiming she returned at 9:45 PM—which was impossible after the bulkhead jammed.",
      },
      inspector: {
        methodId: "method-skeleton-key",
        smokingGunClueId: "clue-badge-scratch",
        explanation:
          "Inspector Vance used his rail badge pin to shim the briefcase lock in Sleeper Car #4 at 9:30 PM while claiming to be in the Baggage Car.",
      },
      mechanic: {
        methodId: "method-window-drop",
        smokingGunClueId: "clue-coal-fingerprint",
        explanation:
          "Viktor left an anthracite coal thumbprint on Sleeper Car #4's window latch at 9:30 PM when he dropped the diamond out into the snowbank.",
      },
    },
  },
};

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
