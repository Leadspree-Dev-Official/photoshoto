import type { WebsiteSectionType, WebsiteTemplate } from "@/lib/types";

const BASE_SECTIONS: WebsiteSectionType[] = [
  "hero",
  "intro",
  "portfolio",
  "packages",
  "about",
  "process",
  "testimonials",
  "faq",
  "inquiry",
  "footer",
];

export const WEBSITE_TEMPLATES: WebsiteTemplate[] = [
  {
    id: "editorial-wedding",
    name: "Editorial Wedding",
    category: "wedding",
    categoryLabel: "Weddings",
    tagline: "Full-bleed romance with a magazine's restraint.",
    description:
      "A serif-led canvas for large celebrations and destination weddings. Big imagery, quiet type, generous white space.",
    previewImageUrl: "",
    palette: ["#f7f1e7", "#1d1a16", "#a9562b"],
    font: "editorial",
    heroLayout: "full",
    sections: BASE_SECTIONS,
    sample: {
      eyebrow: "Mumbai · Destination",
      headline: "The quiet moments are the ones you keep.",
      subheadline:
        "Documentary wedding photography for people who want to remember how it felt.",
      about:
        "I photograph weddings the way they actually feel — the lull before the ceremony, a grandmother's hands, the last song of the night.",
    },
  },
  {
    id: "documentary-wedding",
    name: "Documentary Wedding",
    category: "wedding",
    categoryLabel: "Weddings",
    tagline: "Reportage, film grain and honest colour.",
    description:
      "For photographers who work like a documentary crew. Full-width sequences, captions and a filmic palette.",
    previewImageUrl: "",
    palette: ["#efe9df", "#24211c", "#68765f"],
    font: "editorial",
    heroLayout: "split",
    sections: BASE_SECTIONS,
    sample: {
      eyebrow: "Delhi NCR · Film & Digital",
      headline: "A wedding should look like the people in it.",
      subheadline:
        "Warm, honest wedding photography — shot on digital and medium-format film.",
      about:
        "Northlight is a small team of three photographers who believe a wedding album should feel like a family heirloom, not a trend.",
    },
  },
  {
    id: "minimal-portrait",
    name: "Minimal Portrait",
    category: "portrait",
    categoryLabel: "Portraits",
    tagline: "Skin, light and nothing else.",
    description:
      "A stripped-back portrait template with oversized images, small captions and a single accent colour.",
    previewImageUrl: "",
    palette: ["#f5f2ed", "#171513", "#7c7167"],
    font: "minimal",
    heroLayout: "centered",
    sections: [
      "hero",
      "intro",
      "portfolio",
      "packages",
      "about",
      "testimonials",
      "faq",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Bengaluru · Portrait Studio",
      headline: "Portraits of people becoming themselves.",
      subheadline:
        "Slow, unhurried sessions in natural light. Families, newborns and women in transition.",
      about:
        "Sessions are led by the person in front of the lens. The studio is a converted 1970s home with north-facing light all day.",
    },
  },
  {
    id: "fine-art",
    name: "Fine Art",
    category: "portrait",
    categoryLabel: "Fine Art",
    tagline: "Gallery walls, museum labels, radical calm.",
    description:
      "A gallery-style template for fine-art and editorial photographers, with framed images and minimal navigation.",
    previewImageUrl: "",
    palette: ["#fbfaf7", "#111111", "#8a7a63"],
    font: "editorial",
    heroLayout: "centered",
    sections: [
      "hero",
      "intro",
      "portfolio",
      "about",
      "process",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Limited editions",
      headline: "Light, held still.",
      subheadline:
        "Fine-art photography and limited edition prints from a studio practice in Goa.",
      about:
        "Each series is printed by hand in small editions. The work is about attention — what remains when the noise stops.",
    },
  },
  {
    id: "commercial-studio",
    name: "Commercial Studio",
    category: "commercial",
    categoryLabel: "Commercial",
    tagline: "Bold grids for brands that mean business.",
    description:
      "A confident, grid-led template for commercial, product and fashion studios. Built for case studies and client logos.",
    previewImageUrl: "",
    palette: ["#f2f0eb", "#141414", "#c29a57"],
    font: "bold",
    heroLayout: "split",
    sections: [
      "hero",
      "intro",
      "portfolio",
      "packages",
      "about",
      "process",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Kolkata · Commercial Production",
      headline: "Images with a point of view.",
      subheadline:
        "Campaigns, product and fashion for brands that care how they are seen.",
      about:
        "We build sets, direct talent and shoot campaigns across India — with a producer's discipline and a director's eye.",
    },
  },
  {
    id: "newborn-family",
    name: "Newborn & Family",
    category: "newborn",
    categoryLabel: "Newborn",
    tagline: "Soft light, softer pace.",
    description:
      "A warm, gentle template for newborn and family photographers, with room for session details and safety notes.",
    previewImageUrl: "",
    palette: ["#f8f1ea", "#3b2f28", "#b98b6e"],
    font: "minimal",
    heroLayout: "split",
    sections: [
      "hero",
      "intro",
      "portfolio",
      "packages",
      "about",
      "process",
      "faq",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Bengaluru · In-home sessions",
      headline: "The first days, kept gently.",
      subheadline:
        "Newborn and family sessions at home, with time for feeds, naps and everything in between.",
      about:
        "Sessions are baby-led and unhurried. I bring a small kit, a soft blanket and no expectations — the best frames happen between the poses.",
    },
  },
  {
    id: "event-concert",
    name: "Event & Concert",
    category: "event",
    categoryLabel: "Events",
    tagline: "Dark, loud and alive.",
    description:
      "A high-contrast template for event, concert and festival photographers with bold headlines and fast galleries.",
    previewImageUrl: "",
    palette: ["#111114", "#f4f1ea", "#e05a2b"],
    font: "bold",
    heroLayout: "full",
    sections: [
      "hero",
      "portfolio",
      "intro",
      "packages",
      "about",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Goa · Festivals & Launches",
      headline: "The room, the noise, the night.",
      subheadline:
        "Documentary coverage for festivals, launches and private events — delivered while the energy is still fresh.",
      about:
        "A reporter's eye, a colourist's patience. Sneak peeks within 48 hours, full gallery inside a week.",
    },
  },
  {
    id: "destination-travel",
    name: "Destination & Travel",
    category: "travel",
    categoryLabel: "Travel",
    tagline: "Wide horizons, slow storytelling.",
    description:
      "An immersive template for destination wedding and travel photographers, with full-bleed landscapes and a journal section.",
    previewImageUrl: "",
    palette: ["#f3efe6", "#1c2a2a", "#3f6b63"],
    font: "editorial",
    heroLayout: "full",
    sections: [
      "hero",
      "intro",
      "portfolio",
      "journal",
      "packages",
      "about",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Goa · India · Sri Lanka",
      headline: "Go somewhere worth remembering.",
      subheadline:
        "Destination weddings and travel stories shot with a documentary eye.",
      about:
        "We travel light and stay long enough to see what a place is really like — then photograph the wedding inside it.",
    },
  },
  {
    id: "real-estate",
    name: "Real Estate & Architecture",
    category: "real_estate",
    categoryLabel: "Property",
    tagline: "Clean lines, precise light.",
    description:
      "A structured template for architecture, interiors and real-estate photographers, built around project case studies.",
    previewImageUrl: "",
    palette: ["#f4f3ef", "#20201d", "#7c8a7a"],
    font: "minimal",
    heroLayout: "split",
    sections: [
      "hero",
      "intro",
      "portfolio",
      "packages",
      "about",
      "process",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Mumbai · Architecture & Interiors",
      headline: "Space, photographed properly.",
      subheadline:
        "Architectural and interior photography for developers, studios and hospitality.",
      about:
        "We shoot at the hour the building wants, with a tilt-shift lens and a floor plan in hand. No fisheye, no guesswork.",
    },
  },
  {
    id: "fashion-editorial",
    name: "Fashion Editorial",
    category: "fashion",
    categoryLabel: "Fashion",
    tagline: "Magazine energy, digital speed.",
    description:
      "A high-fashion template with split-screen heroes, editorial spreads and a lookbook grid.",
    previewImageUrl: "",
    palette: ["#f7f4ee", "#101010", "#b23a48"],
    font: "bold",
    heroLayout: "split",
    sections: [
      "hero",
      "portfolio",
      "intro",
      "about",
      "process",
      "testimonials",
      "inquiry",
      "footer",
    ],
    sample: {
      eyebrow: "Mumbai · Editorial & Campaign",
      headline: "Clothes with a story to tell.",
      subheadline:
        "Fashion editorials, lookbooks and campaign imagery for independent labels.",
      about:
        "We build the world around the clothes — casting, set, light and a point of view that survives the scroll.",
    },
  },
];

export function getWebsiteTemplate(templateId: string): WebsiteTemplate {
  return (
    WEBSITE_TEMPLATES.find((template) => template.id === templateId) ??
    WEBSITE_TEMPLATES[0]
  );
}
