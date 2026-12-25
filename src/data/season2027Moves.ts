export interface MoveSource {
  label: string;
  url: string;
}

export interface Car2027MoveInfo {
  carNumber: string;
  teamName: string;
  category: 'HYPERCAR' | 'LMGT3';
  /** Short factual summary of roster, car, or team-identity changes from 2026 to 2027. */
  summary: string;
  /** Signed drivers confirmed for the programme whose specific car number is not yet official. */
  unassignedDrivers?: string[];
  /** Official sources supporting the entry and moves. */
  sources: MoveSource[];
}

export const OFFICIAL_2027_ENTRY_LIST_URL =
  'https://www.fiawec.com/umbrella_media/fia-wec-2027-season-entry-list-full-6b17d2d0cb891531498673.pdf';

export const OFFICIAL_2027_ENTRY_LIST_NEWS_URL =
  'https://www.fiawec.com/en/news/new-manufacturers-and-models-highlight-2027-fia-wec-entry-list/13993';

const ENTRY_LIST_PDF: MoveSource = {
  label: 'FIA WEC 2027 Entry List PDF (8 Dec 2026)',
  url: OFFICIAL_2027_ENTRY_LIST_URL,
};

const DSC_BREAKDOWN: MoveSource = {
  label: 'Dailysportscar 2027 Entry List Breakdown',
  url: 'https://www.dailysportscar.com/2026/12/08/2027-fia-wec-entry-list-whats-new.html',
};

const WRT_84_RELEASE: MoveSource = {
  label: 'FIA WEC: Team WRT #84 Line-Up (18 Dec 2026)',
  url: 'https://www.fiawec.com/en/news/team-wrt-rings-the-changes-with-new-look-84-bmw-line-up/14001',
};

const TOYOTA_ESTRE_RELEASE: MoveSource = {
  label: 'Toyota Racing: Estre Joins #7 (20 Nov 2026)',
  url: 'https://global.toyota/en/newsroom/corporate/45024788.html',
};

const BMW_HYPERCAR_RELEASE: MoveSource = {
  label: 'FIA WEC: BMW 2027 Line-Ups (4 Dec 2026)',
  url: 'https://www.fiawec.com/en/news/bmw-confirms-2027-hypercar-line-ups-and-lmgt3-pro-drivers/13988',
};

const GENESIS_RELEASE: MoveSource = {
  label: 'FIA WEC: Genesis 2027 Continuity (21 Oct 2026)',
  url: 'https://www.fiawec.com/en/news/genesis-prioritises-continuity-in-2027-driver-line-up/13895',
};

const FERRARI_RELEASE: MoveSource = {
  label: 'Ferrari: 499 P2 First Three Drivers (8 Dec 2026)',
  url: 'https://www.ferrari.com/en-EN/hypercar/articles/2027-FIA-WEC-Ferrari-499-P2-drivers',
};

const MCLAREN_RELEASE: MoveSource = {
  label: 'Pit Debrief: McLaren 2027 Six-Driver Line-Up',
  url: 'https://www.pitdebrief.com/post/mclaren-confirms-six-driver-line-up-for-2027-fia-wec-hypercar-return/',
};

const ASTON_MARTINS_RELEASE: MoveSource = {
  label: '24h Le Mans: Victor Martins Joins Aston Martin THOR',
  url: 'https://www.24h-lemans.com/en/news/victor-martins-joins-aston-martin-thor-team-for-the-2027-fia-wec-61238',
};

export const SEASON_2027_DEPARTURES = [
  'Alpine Endurance Team exited Hypercar after 2026 (A424 programme wound down).',
  'Peugeot TotalEnergies exited Hypercar after 2026 (Stellantis factory motorsport closure).',
  'Racing Team Turkey by TF partnership (#34 Corvette in 2026) ended; DK Engineering moved from Manthey #91 to TF Sport #4.',
];

export const SEASON_2027_MOVES: Record<string, Car2027MoveInfo> = {
  // HYPERCAR (17 cars, 8 manufacturers)
  '007': {
    carNumber: '007',
    teamName: 'Aston Martin THOR Team',
    category: 'HYPERCAR',
    summary: 'Harry Tincknell named on the initial list; remaining seats unconfirmed. Victor Martins signed from Alpine for 2027 with car assignment TBC.',
    unassignedDrivers: ['Victor Martins (signed from Alpine; car #007/#009 TBC)'],
    sources: [ENTRY_LIST_PDF, ASTON_MARTINS_RELEASE, DSC_BREAKDOWN],
  },
  '009': {
    carNumber: '009',
    teamName: 'Aston Martin THOR Team',
    category: 'HYPERCAR',
    summary: 'Marco Sørensen named on the initial list; remaining seats unconfirmed. Victor Martins signed from Alpine for 2027 with car assignment TBC.',
    unassignedDrivers: ['Victor Martins (signed from Alpine; car #007/#009 TBC)'],
    sources: [ENTRY_LIST_PDF, ASTON_MARTINS_RELEASE, DSC_BREAKDOWN],
  },
  '7': {
    carNumber: '7',
    teamName: 'Toyota Gazoo Racing',
    category: 'HYPERCAR',
    summary: 'Kévin Estre joins from Porsche in place of the retiring Mike Conway alongside Kamui Kobayashi and Nyck de Vries. (Listed as TOYOTA RACING on the official 2027 PDF.)',
    sources: [ENTRY_LIST_PDF, TOYOTA_ESTRE_RELEASE],
  },
  '8': {
    carNumber: '8',
    teamName: 'Toyota Gazoo Racing',
    category: 'HYPERCAR',
    summary: 'Unchanged line-up: reigning champions Sébastien Buemi, Brendon Hartley and Ryō Hirakawa return. (Listed as TOYOTA RACING on the official 2027 PDF.)',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '12': {
    carNumber: '12',
    teamName: 'Cadillac Hertz Team JOTA',
    category: 'HYPERCAR',
    summary: 'António Félix da Costa joins from Alpine to replace Alex Lynn (departed to McLaren), joining Will Stevens and Norman Nato.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '15': {
    carNumber: '15',
    teamName: 'BMW M Team WRT',
    category: 'HYPERCAR',
    summary: 'Unchanged line-up: Kevin Magnussen, Raffaele Marciello and Dries Vanthoor continue.',
    sources: [ENTRY_LIST_PDF, BMW_HYPERCAR_RELEASE],
  },
  '17': {
    carNumber: '17',
    teamName: 'Genesis Magma Racing',
    category: 'HYPERCAR',
    summary: 'Unchanged line-up: André Lotterer, Luis Felipe Derani and Mathys Jaubert return.',
    sources: [ENTRY_LIST_PDF, GENESIS_RELEASE],
  },
  '19': {
    carNumber: '19',
    teamName: 'Genesis Magma Racing',
    category: 'HYPERCAR',
    summary: 'Unchanged line-up: Mathieu Jaminet, Paul-Loup Chatin and Daniel Juncadella return.',
    sources: [ENTRY_LIST_PDF, GENESIS_RELEASE],
  },
  '20': {
    carNumber: '20',
    teamName: 'BMW M Team WRT',
    category: 'HYPERCAR',
    summary: 'Unchanged line-up: Robin Frijns, René Rast and Sheldon van der Linde continue.',
    sources: [ENTRY_LIST_PDF, BMW_HYPERCAR_RELEASE],
  },
  '38': {
    carNumber: '38',
    teamName: 'Cadillac Hertz Team JOTA',
    category: 'HYPERCAR',
    summary: 'Ricky Taylor joins in place of Sébastien Bourdais alongside Jack Aitken and Earl Bamber.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '50': {
    carNumber: '50',
    teamName: 'Ferrari AF Corse',
    category: 'HYPERCAR',
    summary: 'Upgraded Ferrari 499 P2. Nicklas Nielsen is the first driver named on the initial entry list; co-drivers unconfirmed pending Ferrari announcement.',
    sources: [ENTRY_LIST_PDF, FERRARI_RELEASE],
  },
  '51': {
    carNumber: '51',
    teamName: 'Ferrari AF Corse',
    category: 'HYPERCAR',
    summary: 'Upgraded Ferrari 499 P2. Antonio Giovinazzi is the first driver named on the initial entry list; co-drivers unconfirmed pending Ferrari announcement.',
    sources: [ENTRY_LIST_PDF, FERRARI_RELEASE],
  },
  '59': {
    carNumber: '59',
    teamName: 'McLaren United AS',
    category: 'HYPERCAR',
    summary: 'New Hypercar entry (MCL-HY). Mikkel Jensen and Malthe Jakobsen arrive from Peugeot, joined by Grégoire Saucy.',
    sources: [ENTRY_LIST_PDF, MCLAREN_RELEASE],
  },
  '66': {
    carNumber: '66',
    teamName: 'Ford Racing',
    category: 'HYPERCAR',
    summary: 'New Hypercar entry (GT41). Logan Sargeant promoted from Proton Ford LMGT3; other car splits between #66 and #67 are not yet officially assigned.',
    unassignedDrivers: ['Tom Blomqvist, Matt Campbell, Mike Rockenfeller, Nick Yelloly (car #66/#67 TBC)'],
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '67': {
    carNumber: '67',
    teamName: 'Ford Racing',
    category: 'HYPERCAR',
    summary: 'New Hypercar entry (GT41). Sebastian Priaulx promoted from Proton Ford LMGT3; other car splits between #66 and #67 are not yet officially assigned.',
    unassignedDrivers: ['Tom Blomqvist, Matt Campbell, Mike Rockenfeller, Nick Yelloly (car #66/#67 TBC)'],
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '83': {
    carNumber: '83',
    teamName: 'AF Corse',
    category: 'HYPERCAR',
    summary: 'Upgraded Ferrari 499 P2. Philip Hanson returns as first confirmed driver; Robert Kubica exits after 2026; remaining seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, FERRARI_RELEASE, DSC_BREAKDOWN],
  },
  '95': {
    carNumber: '95',
    teamName: 'McLaren United AS',
    category: 'HYPERCAR',
    summary: 'New Hypercar entry (MCL-HY). Laurens Vanthoor (ex-Porsche), Alex Lynn (ex-Cadillac) and Leonardo Fornaroli form the full crew.',
    sources: [ENTRY_LIST_PDF, MCLAREN_RELEASE],
  },

  // LMGT3 (18 cars, 9 manufacturers)
  '4': {
    carNumber: '4',
    teamName: 'TF Sport DK Engineering',
    category: 'LMGT3',
    summary: 'Renumbered from TF Sport #33; DK Engineering partnership shifts from Manthey #91. James Cottingham joins from Manthey alongside returning champion Jonny Edgar; third seat unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '11': {
    carNumber: '11',
    teamName: 'TF Sport',
    category: 'LMGT3',
    summary: 'Replaces #34 Racing Team Turkey by TF entry (Turkey naming partnership ended). Blake McDonald and Charlie Eastwood confirmed; third seat unconfirmed. Ben Keating and Nicky Catsburg exit.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '21': {
    carNumber: '21',
    teamName: 'Vista AF Corse',
    category: 'LMGT3',
    summary: 'Unchanged line-up: François Hériau, Simon Mann and Alessio Rovera return.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '23': {
    carNumber: '23',
    teamName: 'Heart of Racing Team',
    category: 'LMGT3',
    summary: 'Gray Newell returns as confirmed Bronze driver; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '27': {
    carNumber: '27',
    teamName: 'Heart of Racing Team',
    category: 'LMGT3',
    summary: 'Ian James returns as confirmed Bronze driver; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '54': {
    carNumber: '54',
    teamName: 'Vista AF Corse',
    category: 'LMGT3',
    summary: 'Unchanged line-up: Thomas Flohr, Francesco Castellacci and Davide Rigon return.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '58': {
    carNumber: '58',
    teamName: 'Garage 59',
    category: 'LMGT3',
    summary: 'Tom Fleming switches over from the sister #10 entry; remaining two seats unconfirmed. Marvin Kirchhöfer and Benjamin Goethe exit.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '62': {
    carNumber: '62',
    teamName: 'Team Qatar by Iron Lynx',
    category: 'LMGT3',
    summary: 'Renumbered from #61 Iron Lynx with Team Qatar partnership. Abdulla Al-Khelaifi and Timur Boguslavskiy (ex-Manthey #91) join returning Maxime Martin in place of Martin Berry and Rui Andrade.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '69': {
    carNumber: '69',
    teamName: 'Team WRT',
    category: 'LMGT3',
    summary: 'Max Hesse replaces Dan Harper (promoted to BMW IMSA GTP) alongside returning Anthony McIntosh and Parker Thompson.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '74': {
    carNumber: '74',
    teamName: 'Garage 59',
    category: 'LMGT3',
    summary: 'Renumbered from #10. Dennis Marschall joins as first confirmed driver; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '77': {
    carNumber: '77',
    teamName: 'Proton Competition',
    category: 'LMGT3',
    summary: 'Ben Tuck returns as first confirmed driver; remaining two seats unconfirmed. Sebastian Priaulx moved up to Ford Hypercar.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '78': {
    carNumber: '78',
    teamName: 'Akkodis ASP Team',
    category: 'LMGT3',
    summary: 'Switches from Lexus RC F to new GR LMGT3. Tom Van Rompuy returns as confirmed Bronze driver; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '79': {
    carNumber: '79',
    teamName: 'Iron Lynx',
    category: 'LMGT3',
    summary: 'Unchanged line-up: Johannes Zelger, Matteo Cressoni and Lin Hodenius return.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '84': {
    carNumber: '84',
    teamName: 'Team WRT',
    category: 'LMGT3',
    summary: 'Renumbered from #32 with all-new crew: Jens Klingmann joined by Andrew Gilbert and Fran Rueda (confirmed 18 Dec 2026). Darren Leung and Augusto Farfus exit.',
    sources: [ENTRY_LIST_PDF, WRT_84_RELEASE],
  },
  '87': {
    carNumber: '87',
    teamName: 'Akkodis ASP Team',
    category: 'LMGT3',
    summary: 'Switches from Lexus RC F to new GR LMGT3. Bo Yuan replaces Petru Umbrarescu as Bronze driver; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '88': {
    carNumber: '88',
    teamName: 'Proton Competition',
    category: 'LMGT3',
    summary: 'Giammarco Levorato returns as first confirmed driver; remaining two seats unconfirmed. Logan Sargeant moved up to Ford Hypercar.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '91': {
    carNumber: '91',
    teamName: 'Manthey',
    category: 'LMGT3',
    summary: 'Drops DK Engineering naming (moved to TF Sport #4). Klaus Bachler joins as first confirmed driver; James Cottingham, Timur Boguslavskiy and Ayhancan Güven exit; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
  '92': {
    carNumber: '92',
    teamName: 'Manthey The Bend',
    category: 'LMGT3',
    summary: 'Richard Lietz returns as first confirmed driver; Riccardo Pera exits; remaining two seats unconfirmed.',
    sources: [ENTRY_LIST_PDF, DSC_BREAKDOWN],
  },
};

export function get2027CarMove(carNumber: string): Car2027MoveInfo | undefined {
  const key = carNumber.replace(/^#+/, '');
  return SEASON_2027_MOVES[key];
}
