/* Hand-written detail for the products where NO manufacturer datasheet can be
 * obtained, so that they stop serving a fabricated one.
 *
 * Three reasons a product lands here, all verified individually:
 *   1. It is an architecture, an operating mode or a product family rather than
 *      a single SKU (DMM, Standalone Analog & Digital, "Hytera Terminals").
 *   2. The maker publishes only a quote-gated product page with no downloadable
 *      datasheet (the Hytera TETRA/PoC infrastructure, DS-6250S, E-series).
 *   3. The brand publishes no technical documentation at all (the regional
 *      license-free brands).
 *
 * HARD RULE — the same one products.generic.ts follows: describe what the
 * product DOES and what VKT supplies. NEVER invent a figure. Frequencies, power
 * and capacity appear below only where the manufacturer's own product page
 * states them; everything else says VKT confirms it on quote rather than
 * guessing. Anything here that later gets a real datasheet should move OUT of
 * this file and into /brochures/researched with the 100% stamp.
 */
import type { Product } from "./products";

/** Closing line: honest about where the numbers come from. */
const supply = (what: string) => ({
  label: "Supplied by VKT",
  value: `${what} VKT specifies the exact variant, supplies, programmes and supports it, and provides the manufacturer's current datasheet with your quote.`,
});

const lf = (brand: string): Partial<Product> => ({
  classification: "License-Free | PMR446 Handheld",
  specs: [
    {
      group: "What it is",
      items: [
        {
          label: "Type",
          value: "License-free PMR446 handheld two-way radio for short-range site and venue use",
        },
        {
          label: "Licensing",
          value: "Operates on the license-free PMR446 band — no spectrum licence required",
        },
        supply(`${brand} does not publish a public datasheet for this model.`),
      ],
    },
  ],
});

export const NO_DATASHEET_INFO: Record<string, Partial<Product>> = {
  /* ---------------- DMR radios where the model name needs confirming ------ */
  "hytera-hm658": {
    classification: "DMR | Mobile Radio",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "DMR mobile (in-vehicle) radio for fleet and dispatch communication",
          },
          {
            label: "Fitment",
            value: "Dash or console mounted, powered from the vehicle supply, external roof or boot-lip antenna",
          },
          supply("Hytera's global catalogue lists this range under several model numbers."),
        ],
      },
    ],
  },
  "hytera-md658": {
    classification: "DMR | Mobile Radio",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "DMR mobile (in-vehicle) radio with display and keypad for fleet dispatch",
          },
          {
            label: "Fitment",
            value: "Dash or console mounted, powered from the vehicle supply, external antenna",
          },
          supply("Hytera's global catalogue lists this range under several model numbers."),
        ],
      },
    ],
  },
  "hytera-hr658": {
    classification: "DMR | Repeater",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "DMR repeater that extends handheld and mobile coverage across a site",
          },
          {
            label: "Deployment",
            value: "Rack or wall mounted at the site's high point, with duplexer and antenna specified per site",
          },
          supply("Hytera's global catalogue lists this range under several model numbers."),
        ],
      },
    ],
  },

  /* ---------------- DMR modes / configurations, not SKUs ------------------ */
  "hytera-dmm-dynamic-mixed-mode": {
    classification: "DMR | Repeater Operating Mode",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "An operating mode of a Hytera repeater, not a separate product — the repeater carries analogue and DMR traffic on the same channel and switches automatically according to the call it receives",
          },
          {
            label: "Why it is used",
            value:
              "It lets an existing analogue fleet keep working while DMR radios are introduced, so a migration can be staged instead of done in one cutover",
          },
          {
            label: "Enabling it",
            value: "Requires the mixed-mode entitlement to be applied to the repeater by the dealer",
          },
          supply("This is a repeater capability, so it has no datasheet of its own."),
        ],
      },
    ],
  },
  "hytera-standalone-analog-and-digital": {
    classification: "DMR | Single-Site Configuration",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "A single-site conventional configuration: one repeater covering one location, in analogue, DMR, or both",
          },
          {
            label: "Where it fits",
            value:
              "The starting point for most sites — a factory, warehouse, hotel or campus that needs reliable on-site voice without linking to other locations",
          },
          {
            label: "Growing from it",
            value:
              "Sites can later be linked over IP, or moved to trunking, without replacing the handhelds",
          },
          supply("This is a system configuration rather than a catalogue product."),
        ],
      },
    ],
  },
  "hytera-terminals": {
    classification: "DMR | Terminal Range",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "The range of handheld and mobile terminals that operate on a Hytera DMR Tier III trunking system, rather than one specific model",
          },
          {
            label: "Choosing one",
            value:
              "Selection follows the job: keypad or display-free, GPS, Bluetooth, intrinsic safety, and battery endurance for the shift length",
          },
          supply("Individual terminals in this range have their own datasheets."),
        ],
      },
    ],
  },

  /* ---------------- Hytera infrastructure: quote-gated -------------------- */
  "hytera-ds-6250s-dmr-trunking-cube-base-station": {
    classification: "DMR | Tier III Trunking Base Station",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "Compact DMR Tier III trunking base station built on software-defined radio",
          },
          {
            label: "Carriers",
            value:
              "Multi-carrier: Hytera states up to 8 carriers on UHF or 4 on VHF, with frequencies and carrier count configurable remotely in software",
          },
          { label: "Environment", value: "Hytera states an IP68 rating for indoor or outdoor mounting" },
          { label: "Output power", value: "Hytera states a maximum of 50 W, with diversity reception supported" },
          supply("Hytera has not released a public datasheet for this model yet."),
        ],
      },
    ],
  },
  "hytera-tetra-data-gateway-dgw": {
    classification: "TETRA | Data Gateway",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "Gateway between a SCADA master station and a Hytera TETRA network — it takes instructions from the master station, processes and packages them, and forwards them to TETRA modems in the field",
          },
          {
            label: "Data",
            value: "Hytera states support for both short data and packet data, with compression",
          },
          {
            label: "Interfaces",
            value: "Hytera states up to 10 serial ports (RS232 or RS485), and up to 16 TCP and 16 UDP connections",
          },
          { label: "Protocols", value: "Hytera states DNP3, Modbus RTU and other standard SCADA protocols" },
          supply("Hytera publishes this product behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },
  "hytera-tetra-ibs": {
    classification: "TETRA | Integrated Base Station",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "Integrated TETRA base station in a single enclosure, for indoor or outdoor operation",
          },
          {
            label: "Deployment",
            value:
              "Hytera states it is easily transported, flexibly mounted — including on a wall or at the top of an antenna mast — and quick to deploy, which reduces networking cost",
          },
          {
            label: "Where it fits",
            value: "Filling coverage at a site or standing up a small network quickly",
          },
          supply("Hytera publishes this product behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },
  "hytera-tetra-network-management-system-nms": {
    classification: "TETRA | Network Management",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "The management layer for a TETRA network — configuration, monitoring, fault and performance management of base stations and switches from one console",
          },
          {
            label: "Why it matters",
            value:
              "On a mission-critical network the ability to see a degrading site before users report it is the difference between maintenance and an outage",
          },
          supply("Hytera publishes this product behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },

  /* ---------------- Ad-hoc / emergency response --------------------------- */
  "hytera-e-pole-200": {
    classification: "Ad-Hoc | DMR Dual-Channel Repeater",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "DMR ad-hoc dual-channel repeater for fixed installation — it repeats voice on two channels at once",
          },
          {
            label: "Networking",
            value:
              "Hytera states repeaters interconnect wirelessly by cascading, with no fibre or microwave link required, and that the loss of one unit does not stop the network",
          },
          { label: "Scale", value: "Hytera states up to 31 repeaters can interconnect automatically" },
          {
            label: "Power",
            value: "Hytera states it can run from battery, solar, or a −48 V trunking base station supply",
          },
          { label: "Mounting", value: "Pole or wall mounted" },
          supply("Hytera publishes this product behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },
  "hytera-e-mesh580p": {
    classification: "Ad-Hoc | Broadband Mesh Device",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "Portable broadband wireless ad-hoc (mesh) device",
          },
          {
            label: "Why it is used",
            value:
              "Hytera states it establishes a reliable network quickly when the public network is down, giving wider coverage for public safety, major events, emergency response and field operations",
          },
          supply("Hytera publishes this product behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },
  "hytera-e-centre": {
    classification: "Ad-Hoc | On-Site Dispatch Console",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "On-site dispatch console for an ad-hoc deployment — the control point an incident commander works from",
          },
          {
            label: "Where it fits",
            value:
              "Paired with ad-hoc repeaters and mesh devices so a temporary network has proper dispatch rather than handheld-to-handheld working",
          },
          supply("Hytera publishes this product behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },

  /* ---------------- PoC / evidence platforms ------------------------------ */
  "hytera-hytalk-pro": {
    classification: "MCS & PoC | Convergence Platform",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "Push-to-talk platform that bridges narrowband radio and broadband cellular, so radio users and app users share the same talkgroups",
          },
          {
            label: "Services",
            value:
              "Hytera states it carries voice, video and data, and provides mobility management, call control, resource allocation and multimedia dispatch",
          },
          {
            label: "Where it fits",
            value:
              "Sites with an existing DMR or TETRA fleet that need to extend coverage nationwide without replacing the radios",
          },
          supply("Hytera publishes this platform behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },
  "hytera-hytalk-lite": {
    classification: "MCS & PoC | Push-to-Talk Service",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value:
              "Entry tier of the HyTalk push-to-talk-over-cellular service — instant group voice over 4G/LTE and Wi-Fi with nationwide reach",
          },
          {
            label: "Where it fits",
            value:
              "Teams spread too widely for a radio site, or a fleet that needs to be reachable outside its own coverage",
          },
          supply("Hytera publishes this service behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },
  "hytera-smartdems": {
    classification: "Body Worn Cameras | Cloud Evidence Management",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "Cloud-hosted digital evidence management for body-worn cameras",
          },
          {
            label: "How footage arrives",
            value:
              "Hytera states supported body cameras upload automatically to the cloud over Wi-Fi from any pre-approved network",
          },
          {
            label: "Where it fits",
            value:
              "Lone and remote workers, and organisations that want central administration without running their own evidence server",
          },
          {
            label: "Related",
            value:
              "Distinct from the on-premise Digital Evidence Management platform, which has its own datasheet",
          },
          supply("Hytera publishes this service behind an enquiry page with no downloadable datasheet."),
        ],
      },
    ],
  },

  /* ---------------- License-free regional brands -------------------------- */
  "access-p3": lf("Access"),
  "access-p5": lf("Access"),
  "airmob-a10": lf("Airmob"),
  "airmob-a11": lf("Airmob"),
  "kenwee-k100": lf("The manufacturer"),
  "kenwee-k50": lf("The manufacturer"),
  "iu-20sr": lf("I-Comm"),
  "skyfone-s-550": lf("Skyfone"),
  "skyfone-s111": lf("Skyfone"),
  "skyfone-sdr5188": lf("Skyfone"),
  "aspera-sfr-2500-sfr": {
    classification: "License-Free & Accessories | Aspera",
    specs: [
      {
        group: "What it is",
        items: [
          { label: "Type", value: "Aspera two-way radio equipment supplied and supported by VKT" },
          supply("Aspera does not list this model on its public catalogue."),
        ],
      },
    ],
  },
  "aspera-vm-81": {
    classification: "License-Free & Accessories | Aspera",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "Aspera VM-81 base station radio, listed by Aspera under its licensed radio range",
          },
          {
            label: "Where it fits",
            value: "A fixed base position — a gate house, control room or site office — talking to handhelds in the field",
          },
          supply("Aspera's datasheet page marks this model as having no datasheet available."),
        ],
      },
    ],
  },
  "kenwood-tk-2000-lf": {
    classification: "License-Free & Accessories | Kenwood",
    specs: [
      {
        group: "What it is",
        items: [
          {
            label: "Type",
            value: "Kenwood ProTalk business handheld, compact and rated to the MIL-STD 810 series",
          },
          {
            label: "Where it fits",
            value: "General business use — surveyors, contractors, road crews, golf courses, site teams",
          },
          supply(
            "Kenwood publishes user and service manuals for this range but no marketing datasheet, and the licensing variant should be confirmed for your site.",
          ),
        ],
      },
    ],
  },
};
