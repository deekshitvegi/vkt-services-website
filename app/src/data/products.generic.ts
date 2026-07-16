/* Hand-written detail for the catalog's GENERIC entries — the Antenna & RF
 * components and Accessories that are product *categories* rather than a single
 * named model (there is no one manufacturer datasheet for "Cables" or
 * "Duplexers"). Without this they fall back to boilerplate, so the detail view
 * had nothing useful to say.
 *
 * Rule: describe what the part DOES and what VKT supplies. Never invent figures
 * (frequencies, gain, power) — those are specified per site, and the copy says
 * so rather than guessing. */
import type { Product } from "./products";

const RF = "Site Infrastructure | Antenna & RF";
const ACC = "Accessory | Fleet Support";

/** Shared closing line for RF parts: VKT specifies the part to your system. */
const rfSupply = {
  label: "Supplied by VKT",
  value: "Surveyed, specified to your band, installed and tuned on site",
};

export const GENERIC_INFO: Record<string, Partial<Product>> = {
  /* ----------------------------- Antenna & RF ---------------------------- */

  duplexers: {
    tagline: "Share one antenna between transmit and receive",
    classification: RF,
    description:
      "A duplexer lets a repeater's transmitter and receiver share a single antenna at the same time, by isolating the two frequencies so the transmitter does not deafen the receiver. It is what makes a one-antenna repeater site possible, and getting its tuning right is the difference between clean coverage and a site that hears nothing while it talks.",
    highlights: [
      { title: "One antenna, both directions", description: "Lets transmit and receive share a single antenna and feedline, saving tower space and cost." },
      { title: "Protects the receiver", description: "Provides the isolation that stops your own transmitter from desensitising the receiver beside it." },
      { title: "Tuned to your site", description: "VKT tunes the cavities to your exact transmit and receive frequencies as part of commissioning." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Isolates TX from RX so both share one antenna" },
          { label: "Typical use", value: "Repeater and base station sites" },
          { label: "Bands", value: "VHF and UHF — specified to your system" },
          rfSupply,
        ],
      },
    ],
  },

  "expandable-multicoupler": {
    tagline: "Feed many receivers from one antenna",
    classification: RF,
    description:
      "An expandable multicoupler splits one antenna's received signal across several receivers with low-noise amplification, so each receiver still hears weak signals. Being expandable, it grows as you add channels rather than forcing a rebuild of the rack.",
    highlights: [
      { title: "One antenna, many receivers", description: "Removes the need for a separate antenna per receiver on a crowded tower." },
      { title: "Amplified, not just split", description: "Low-noise amplification compensates for splitting loss so sensitivity is preserved." },
      { title: "Grows with the site", description: "Ports can be added as channels are added, protecting the original investment." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Distributes one antenna feed to multiple receivers" },
          { label: "Typical use", value: "Multi-channel repeater and base station racks" },
          { label: "Expandable", value: "Ports added as the site grows" },
          rfSupply,
        ],
      },
    ],
  },

  "fiberglass-antenna": {
    tagline: "Omnidirectional base station antenna",
    classification: RF,
    description:
      "A fibreglass omnidirectional antenna radiates evenly in all directions from a mast, making it the standard choice for a base or repeater site that has to cover a whole area. The fibreglass radome seals the elements against weather, so performance holds up outdoors year after year.",
    highlights: [
      { title: "All-round coverage", description: "Radiates a 360-degree pattern, covering a site or town from a single mast." },
      { title: "Weather sealed", description: "The fibreglass radome protects the elements from rain, dust and UV for long outdoor life." },
      { title: "Mast mounted", description: "Designed for tower and rooftop mounting with standard clamps." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Pattern", value: "Omnidirectional (360 degrees)" },
          { label: "Typical use", value: "Base station / repeater site coverage" },
          { label: "Construction", value: "Sealed fibreglass radome for outdoor use" },
          rfSupply,
        ],
      },
    ],
  },

  "filter-bandpass-cavity": {
    tagline: "Pass your channel, reject the rest",
    classification: RF,
    description:
      "A bandpass cavity filter passes a narrow slice of spectrum around your channel and attenuates everything outside it. On a shared tower crowded with other services, it is what keeps neighbouring transmitters out of your system.",
    highlights: [
      { title: "Cleans up crowded sites", description: "Rejects strong out-of-band signals from other services sharing the tower." },
      { title: "High-Q cavity", description: "A resonant cavity gives sharp selectivity with low loss in the passband." },
      { title: "Tuned on site", description: "VKT tunes the cavity to your channel during installation." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Passes the wanted channel, attenuates out-of-band signals" },
          { label: "Typical use", value: "Shared / high-RF tower sites" },
          { label: "Bands", value: "VHF and UHF — tuned to your channel" },
          rfSupply,
        ],
      },
    ],
  },

  "filter-bandpass-reject": {
    tagline: "Pass one frequency, notch out another",
    classification: RF,
    description:
      "A band-pass / band-reject cavity does two jobs at once: it passes your wanted frequency while placing a deep notch on a specific unwanted one nearby. That combination is what makes closely-spaced transmit and receive frequencies live together on one site.",
    highlights: [
      { title: "Deep notch where you need it", description: "Places sharp rejection on a specific interfering frequency rather than a whole band." },
      { title: "Close frequency spacing", description: "Allows transmit and receive channels to sit close together without desensitisation." },
      { title: "Configured per site", description: "The pass and reject frequencies are set to your plan by VKT." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Bandpass plus a tuned notch on an unwanted frequency" },
          { label: "Typical use", value: "Duplexed sites with close TX/RX spacing" },
          { label: "Bands", value: "VHF and UHF — tuned to your plan" },
          rfSupply,
        ],
      },
    ],
  },

  "filter-bandwidth-pip": {
    tagline: "Bandpass filtering for the RF chain",
    classification: RF,
    description:
      "A bandpass filter module used to control which slice of spectrum reaches the rest of the RF chain, keeping unwanted energy out of sensitive equipment. VKT selects and configures the filter to the frequencies and equipment on your site.",
    highlights: [
      { title: "Controls the passband", description: "Defines which frequencies are allowed through to the equipment behind it." },
      { title: "Protects sensitive stages", description: "Keeps out-of-band energy away from receivers and amplifiers." },
      { title: "Specified per system", description: "VKT matches the filter to your band plan and hardware during the site survey." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Bandpass filtering within the RF chain" },
          { label: "Typical use", value: "Repeater and base station RF racks" },
          { label: "Bands", value: "Specified to your system" },
          rfSupply,
        ],
      },
    ],
  },

  "filter-preselector": {
    tagline: "Protect the receiver front end",
    classification: RF,
    description:
      "A preselector sits ahead of a receiver and filters everything before the first amplifier stage, so strong nearby signals never get the chance to overload it. On sites near broadcast or paging transmitters it is often the single component that makes a receiver usable.",
    highlights: [
      { title: "Stops desensitisation", description: "Blocks strong out-of-band signals before they can overload the receiver front end." },
      { title: "Ahead of the first stage", description: "Filters at the antenna input, where it does the most good for weak-signal performance." },
      { title: "Tunable", description: "Set to your receive frequency by VKT during commissioning." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Front-end filtering ahead of the receiver" },
          { label: "Typical use", value: "Sites with strong nearby transmitters" },
          { label: "Bands", value: "Tuned to your receive frequency" },
          rfSupply,
        ],
      },
    ],
  },

  "gp-antenna": {
    tagline: "Ground plane base antenna",
    classification: RF,
    description:
      "A ground plane antenna is a simple, rugged vertical with radials that form its counterpoise. It is a dependable, cost-effective omnidirectional choice for base and repeater sites where a straightforward all-round pattern is what the job needs.",
    highlights: [
      { title: "Simple and dependable", description: "Few parts and a proven design make it reliable and easy to maintain." },
      { title: "All-round pattern", description: "Omnidirectional coverage from a mast or rooftop." },
      { title: "Cost effective", description: "Delivers solid base-site coverage without the cost of a gain array." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Pattern", value: "Omnidirectional (360 degrees)" },
          { label: "Typical use", value: "Base and repeater sites" },
          { label: "Construction", value: "Vertical element with ground-plane radials" },
          rfSupply,
        ],
      },
    ],
  },

  "high-gain-collinear-antenna": {
    tagline: "Extended range, omnidirectional",
    classification: RF,
    description:
      "A collinear antenna stacks several elements in line to concentrate radiation toward the horizon instead of wasting it into the sky. The result is more usable range from the same transmitter, while still covering all directions — the usual choice when a site has to reach further.",
    highlights: [
      { title: "More range, same power", description: "Focuses energy toward the horizon for greater usable distance without more transmit power." },
      { title: "Still omnidirectional", description: "Keeps 360-degree coverage while adding gain." },
      { title: "Best on flat terrain", description: "The flattened pattern suits wide, level coverage areas — VKT advises on suitability." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Pattern", value: "Omnidirectional with gain toward the horizon" },
          { label: "Typical use", value: "Extending base station range" },
          { label: "Construction", value: "Stacked collinear elements in a sealed radome" },
          rfSupply,
        ],
      },
    ],
  },

  "hybrid-couplers": {
    tagline: "Combine or split RF with isolation",
    classification: RF,
    description:
      "A hybrid coupler splits or combines RF power between ports while keeping those ports isolated from each other. That isolation is what lets multiple transmitters share an antenna without pushing power into one another and generating intermodulation.",
    highlights: [
      { title: "Port-to-port isolation", description: "Keeps combined transmitters from feeding power into each other." },
      { title: "Combine or split", description: "Works in both directions — combining transmitters or splitting to loads." },
      { title: "Part of the combiner chain", description: "Designed into the site's RF chain by VKT alongside filters and combiners." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Splits/combines RF power with port isolation" },
          { label: "Typical use", value: "Multi-transmitter combining systems" },
          { label: "Bands", value: "Specified to your system" },
          rfSupply,
        ],
      },
    ],
  },

  "mobile-antenna-magnetic-antenna": {
    tagline: "Magnetic-mount vehicle antenna",
    classification: RF,
    description:
      "A magnetic-mount antenna gives a vehicle a proper external antenna without drilling a hole in the roof. It fits in seconds, moves between vehicles, and uses the roof itself as the ground plane — ideal for hire fleets, pool cars and temporary installs.",
    highlights: [
      { title: "No drilling", description: "Mounts on the roof magnetically, leaving the vehicle unmodified." },
      { title: "Moves between vehicles", description: "Transfers to another vehicle in seconds — good for pool and hire fleets." },
      { title: "Proper external antenna", description: "Far better range than a handheld used inside a metal vehicle body." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Mounting", value: "Magnetic roof mount, no drilling" },
          { label: "Typical use", value: "Vehicle-mounted mobile radios" },
          { label: "Bands", value: "VHF and UHF — matched to your radio" },
          rfSupply,
        ],
      },
    ],
  },

  "mobile-antenna-whip-antenna": {
    tagline: "Permanent whip vehicle antenna",
    classification: RF,
    description:
      "A whip antenna is the permanent, hard-mounted answer for vehicles that live on the radio. Fixed through the bodywork, it will not shift on rough ground or at speed, and it gives the most consistent range of any vehicle antenna.",
    highlights: [
      { title: "Permanent and secure", description: "Hard-mounted so it will not move at speed or on rough ground." },
      { title: "Consistent performance", description: "A solid body ground connection gives the most repeatable range." },
      { title: "Fitted by VKT", description: "VKT handles the drilling, routing and weather sealing of the install." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Mounting", value: "Permanent through-body mount" },
          { label: "Typical use", value: "Vehicle-mounted mobile radios" },
          { label: "Bands", value: "VHF and UHF — matched to your radio" },
          rfSupply,
        ],
      },
    ],
  },

  "receiver-multicoupler": {
    tagline: "One antenna, many receivers",
    classification: RF,
    description:
      "A receiver multicoupler takes a single antenna feed and distributes it to several receivers, amplifying to make up for the split so no receiver loses sensitivity. It keeps tower space and feedline count down as a site grows.",
    highlights: [
      { title: "Saves antennas and feedline", description: "One antenna serves the whole receiver rack instead of one each." },
      { title: "Sensitivity preserved", description: "Low-noise amplification compensates for the splitting loss." },
      { title: "Filtered input", description: "Usually paired with preselection so the amplifier is not overloaded — designed in by VKT." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Distributes one antenna feed to multiple receivers" },
          { label: "Typical use", value: "Multi-channel base station sites" },
          { label: "Bands", value: "Specified to your system" },
          rfSupply,
        ],
      },
    ],
  },

  "transmitter-combiners": {
    tagline: "Many transmitters, one antenna",
    classification: RF,
    description:
      "A transmitter combiner merges several transmitters onto a single antenna while keeping each isolated from the others. Without that isolation, transmitters mix and generate intermodulation products that interfere across the site — combining properly is what keeps a multi-channel site clean.",
    highlights: [
      { title: "One antenna for the site", description: "Removes the need for a separate antenna per transmitter on the tower." },
      { title: "Prevents intermodulation", description: "Isolation stops transmitters mixing and generating interference." },
      { title: "Engineered per site", description: "VKT designs the combiner chain around your channel plan and power levels." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Combines multiple transmitters onto one antenna" },
          { label: "Typical use", value: "Multi-channel repeater sites" },
          { label: "Bands", value: "Specified to your channel plan" },
          rfSupply,
        ],
      },
    ],
  },

  "yagi-antenna": {
    tagline: "Directional, focused coverage",
    classification: RF,
    description:
      "A Yagi concentrates the pattern into one direction, trading all-round coverage for reach and rejection of everything behind it. Use it to shoot a link between two sites, or to push coverage into one valley or building without lighting up the whole area.",
    highlights: [
      { title: "Focused range", description: "Directional gain reaches much further than an omni for the same power." },
      { title: "Rejects behind it", description: "Front-to-back ratio helps ignore interference coming from the opposite direction." },
      { title: "Links and infill", description: "Ideal for point-to-point site links or filling one problem coverage area." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Pattern", value: "Directional (beam)" },
          { label: "Typical use", value: "Point-to-point links and targeted infill" },
          { label: "Bands", value: "VHF and UHF — specified to your link" },
          rfSupply,
        ],
      },
    ],
  },

  /* ------------------------------- Tier-III ------------------------------ */

  "ds-6310-dmr-simulcast-system": {
    tagline: "DMR Simulcast Trunking System",
    classification: "Infrastructure | DMR | Tier III Simulcast",
    description:
      "A DMR simulcast system transmits the same call from several sites on the same frequency at the same instant, so a large area behaves like one seamless cell with no channel changing as users move. It is the approach used to blanket wide areas — campuses, cities, industrial belts — with consistent coverage and spectrum efficiency.",
    highlights: [
      { title: "One frequency, many sites", description: "Multiple transmitters cover a wide area on the same channel, using spectrum efficiently." },
      { title: "Seamless for users", description: "Teams move across the whole area without switching channels or losing a call." },
      { title: "Tier III trunking", description: "Channels are assigned on demand, so a large fleet shares capacity efficiently." },
      { title: "Engineered end to end", description: "VKT handles the survey, timing, RF design, installation and commissioning." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Architecture", value: "DMR Tier III simulcast trunking" },
          { label: "Typical use", value: "Wide-area coverage across multiple sites" },
          { label: "Benefit", value: "Seamless roaming on a single channel" },
          { label: "Supplied by VKT", value: "Surveyed, designed, installed and commissioned" },
        ],
      },
    ],
  },

  /* ------------------------------ Accessories ---------------------------- */

  battery: {
    tagline: "Genuine replacement batteries",
    classification: ACC,
    description:
      "Batteries are the part of a radio fleet that wears out first, and a tired battery is the usual reason a radio dies mid-shift. VKT supplies genuine Li-ion and Li-polymer batteries matched to your exact radio model, including higher-capacity options where a longer shift demands it.",
    highlights: [
      { title: "Genuine cells", description: "Manufacturer batteries with proper protection circuitry and warranty support." },
      { title: "Matched to your model", description: "Batteries are model-specific — tell VKT the radio and we supply the right pack." },
      { title: "Capacity options", description: "Standard and extended-capacity packs where shifts run long." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Chemistry", value: "Li-ion / Li-polymer" },
          { label: "Compatibility", value: "Model-specific — confirmed against your radio" },
          { label: "Options", value: "Standard and extended capacity" },
          { label: "Supplied by VKT", value: "Genuine parts with warranty support" },
        ],
      },
    ],
  },

  cables: {
    tagline: "Programming, data and RF cables",
    classification: ACC,
    description:
      "The cables that keep a fleet serviceable: programming leads for configuring radios, data cables for dispatch and accessory connections, and RF feedline for site work. VKT supplies the correct lead for your model rather than a generic one that half-works.",
    highlights: [
      { title: "Programming leads", description: "The correct interface cable for configuring your radio model." },
      { title: "RF feedline", description: "Coaxial cable and jumpers for antenna and site installations." },
      { title: "Right lead, first time", description: "Cables are model-specific — VKT confirms the right one against your equipment." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Types", value: "Programming, data and RF/coaxial" },
          { label: "Compatibility", value: "Model-specific — confirmed against your radio" },
          { label: "Supplied by VKT", value: "Genuine leads, cut and fitted for site work" },
        ],
      },
    ],
  },

  "carry-case": {
    tagline: "Cases, holsters and carry solutions",
    classification: ACC,
    description:
      "A radio that is awkward to carry gets left behind. Leather and nylon carry cases, holsters and belt solutions keep the radio on the user, protect it from knocks, and keep the controls and display reachable through the case.",
    highlights: [
      { title: "Keeps the radio on the user", description: "Belt and shoulder carry options mean the radio is there when it is needed." },
      { title: "Protects the finish", description: "Absorbs the daily knocks and abrasion that wear a fleet down." },
      { title: "Controls stay usable", description: "Cut for the model so display, keypad and PTT remain accessible." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Materials", value: "Leather and nylon options" },
          { label: "Compatibility", value: "Cut to the specific radio model" },
          { label: "Supplied by VKT", value: "Matched to your fleet" },
        ],
      },
    ],
  },

  chargers: {
    tagline: "Single-unit desktop chargers",
    classification: ACC,
    description:
      "A desktop charger for a single radio or battery, giving each user a dependable place to dock at the end of a shift. Intelligent charging looks after the cell, so batteries reach their rated life instead of dying early.",
    highlights: [
      { title: "Per-user docking", description: "A dedicated charge point so radios start every shift full." },
      { title: "Looks after the cell", description: "Intelligent charging protects battery health and extends usable life." },
      { title: "Model matched", description: "Chargers are model-specific — VKT supplies the right one for your radio." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Capacity", value: "Single unit (radio or battery)" },
          { label: "Compatibility", value: "Model-specific" },
          { label: "Supplied by VKT", value: "Genuine chargers with warranty support" },
        ],
      },
    ],
  },

  connectors: {
    tagline: "RF connectors and adapters",
    classification: ACC,
    description:
      "Connectors are where most RF problems start. VKT supplies proper N, BNC, SMA and TNC connectors and adapters, correctly specified for the cable and equipment, so joins stay low-loss and weather-tight instead of quietly degrading a site.",
    highlights: [
      { title: "Correct type and fit", description: "Specified to the cable and equipment so the join is low-loss and reliable." },
      { title: "Full range", description: "N, BNC, SMA, TNC and the adapters between them." },
      { title: "Fitted properly", description: "VKT terminates and weatherproofs connections as part of site work." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Types", value: "N, BNC, SMA, TNC and adapters" },
          { label: "Typical use", value: "Antenna, feedline and equipment connections" },
          { label: "Supplied by VKT", value: "Specified, terminated and weatherproofed" },
        ],
      },
    ],
  },

  earphones: {
    tagline: "Earpieces and covert earphones",
    classification: ACC,
    description:
      "Earpieces keep radio traffic private and audible — whether that is a discreet covert earpiece for security and front-of-house work, or a simple earpiece and mic that lets a user hear calls clearly in noise without holding the radio up.",
    highlights: [
      { title: "Discreet", description: "Covert options keep radio traffic private in customer-facing and security roles." },
      { title: "Hear it in noise", description: "Audio at the ear cuts through noisy environments where a speaker cannot." },
      { title: "Hands free", description: "Inline PTT and mic let users work with the radio on the belt." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Styles", value: "Covert, earpiece with inline mic/PTT" },
          { label: "Compatibility", value: "Connector is model-specific" },
          { label: "Supplied by VKT", value: "Genuine accessories matched to your fleet" },
        ],
      },
    ],
  },

  "helical-antenna": {
    tagline: "Short stubby handheld antenna",
    classification: ACC,
    description:
      "A short helical antenna trades a little range for a lot of practicality on a handheld — it will not snag, catch in a vehicle, or dig into the user. The usual choice where radios are worn all shift and coverage is comfortable.",
    highlights: [
      { title: "Compact and snag-free", description: "Short body stays out of the way when worn on a belt or in a vehicle." },
      { title: "Comfortable to carry", description: "Nothing long to catch or press against the user through a shift." },
      { title: "Model matched", description: "Antennas are band and connector specific — VKT supplies the correct one." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Style", value: "Short helical (stubby)" },
          { label: "Typical use", value: "Handheld radios in good coverage" },
          { label: "Bands", value: "VHF and UHF — matched to your radio" },
          { label: "Supplied by VKT", value: "Genuine antennas matched to your fleet" },
        ],
      },
    ],
  },

  "in-line-surge-protection": {
    tagline: "Lightning and surge arrestors",
    classification: RF,
    description:
      "An antenna on a mast is a direct path for lightning and static straight into your base station. An in-line surge arrestor sits in the feedline and diverts that energy to earth before it reaches the equipment — cheap insurance against losing a whole site to one strike.",
    highlights: [
      { title: "Protects the whole site", description: "Diverts strike and static energy to earth before it reaches your radio equipment." },
      { title: "In the feedline", description: "Fits in-line between antenna and equipment with minimal signal loss." },
      { title: "Earthed correctly", description: "Protection only works with a proper earth — VKT installs and bonds it correctly." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Diverts lightning/static energy to earth" },
          { label: "Typical use", value: "Between mast antenna and base equipment" },
          { label: "Bands", value: "Specified to your system" },
          rfSupply,
        ],
      },
    ],
  },

  "multi-unit-chargers": {
    tagline: "Fleet charging, six at a time",
    classification: ACC,
    description:
      "A multi-unit charger docks a whole shift's radios in one place — typically six at once — so handover is simply drop-and-collect. It removes the scatter of individual chargers and the radios that never make it back to one.",
    highlights: [
      { title: "Whole shift in one place", description: "Charges six radios at once so shift handover is drop-and-collect." },
      { title: "One power point", description: "Replaces a bank of individual chargers and their cabling." },
      { title: "Protects the batteries", description: "Intelligent charging on every bay keeps the fleet's batteries healthy." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Capacity", value: "Typically 6 units" },
          { label: "Typical use", value: "Shift handover and fleet charging points" },
          { label: "Compatibility", value: "Model-specific" },
          { label: "Supplied by VKT", value: "Genuine chargers with warranty support" },
        ],
      },
    ],
  },

  "power-supply-units": {
    tagline: "DC supplies for base equipment",
    classification: ACC,
    description:
      "Base stations and repeaters run on regulated DC, and they are only as reliable as the supply behind them. VKT specifies power supplies with the headroom and regulation your equipment needs, so the site does not fall over the moment every channel keys up at once.",
    highlights: [
      { title: "Sized with headroom", description: "Specified for peak draw, not just average, so the site holds up under load." },
      { title: "Clean regulation", description: "Stable DC keeps transmitters on-spec and avoids noise on the air." },
      { title: "Backup ready", description: "VKT can design in battery backup so the site rides through mains failures." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Function", value: "Regulated DC supply for base/repeater equipment" },
          { label: "Typical use", value: "Repeater sites and control rooms" },
          { label: "Rating", value: "Specified to your equipment's peak draw" },
          { label: "Supplied by VKT", value: "Specified, installed and commissioned" },
        ],
      },
    ],
  },

  "radio-spares": {
    tagline: "Genuine spare parts",
    classification: ACC,
    description:
      "The small parts that keep a fleet on the air: belt clips, antennas, knobs, housings, seals and the other pieces that break or wear out long before the radio does. Keeping genuine spares on the shelf turns a dead radio into a five-minute fix instead of a replacement.",
    highlights: [
      { title: "Keeps radios in service", description: "A broken clip or antenna is a quick fix, not a reason to retire a radio." },
      { title: "Genuine parts", description: "Manufacturer spares that fit correctly and preserve the radio's sealing and rating." },
      { title: "Stocked for your fleet", description: "VKT advises which spares are worth holding for the models you run." },
    ],
    specs: [
      {
        group: "Overview",
        items: [
          { label: "Includes", value: "Belt clips, antennas, knobs, housings, seals" },
          { label: "Compatibility", value: "Model-specific" },
          { label: "Supplied by VKT", value: "Genuine spares with warranty support" },
        ],
      },
    ],
  },
};
