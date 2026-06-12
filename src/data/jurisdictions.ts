/**
 * Simulated slice of neimo's regulatory knowledge base.
 * Values are illustrative for the prototype, not legal guidance.
 */
export interface JurisdictionInfo {
  code: string;
  name: string;
  flag: string;
  regulation: string;
  consentAge: number;
  note: string;
  /** permission keys this market typically tightens, with the floor age */
  tightens: Record<string, number>;
}

export const JURISDICTIONS: Record<string, JurisdictionInfo> = {
  GB: {
    code: "GB",
    name: "United Kingdom",
    flag: "🇬🇧",
    regulation: "UK OSA / AADC",
    consentAge: 13,
    note: "Age-appropriate design code applies; high-privacy defaults for under-18s and proportionate age assurance under the Online Safety Act.",
    tightens: { "targeted-ads": 18, "loot-boxes": 18 },
  },
  BR: {
    code: "BR",
    name: "Brazil",
    flag: "🇧🇷",
    regulation: "ECA Digital / LGPD",
    consentAge: 12,
    note: "ECA Digital requires verifiable parental consent and restricts loot-box style mechanics for minors.",
    tightens: { "loot-boxes": 18, chat: 13 },
  },
  AU: {
    code: "AU",
    name: "Australia",
    flag: "🇦🇺",
    regulation: "SMMA / Privacy Act",
    consentAge: 16,
    note: "Social media minimum age framework restricts social features for under-16s; age assurance expectations are rising.",
    tightens: { chat: 16, "ugc-sharing": 16 },
  },
  US: {
    code: "US",
    name: "United States",
    flag: "🇺🇸",
    regulation: "COPPA / state laws",
    consentAge: 13,
    note: "COPPA requires verifiable parental consent under 13; several state codes add teen protections for ads and algorithmic feeds.",
    tightens: { "targeted-ads": 16 },
  },
  DE: {
    code: "DE",
    name: "Germany",
    flag: "🇩🇪",
    regulation: "GDPR / JuSchG",
    consentAge: 16,
    note: "GDPR digital consent age of 16; youth-protection law adds rating and interaction-risk obligations.",
    tightens: { chat: 16, "targeted-ads": 16 },
  },
  CA: {
    code: "CA",
    name: "Canada",
    flag: "🇨🇦",
    regulation: "PIPEDA",
    consentAge: 13,
    note: "Meaningful-consent guidance treats under-13 data collection as requiring parental involvement.",
    tightens: {},
  },
  KR: {
    code: "KR",
    name: "South Korea",
    flag: "🇰🇷",
    regulation: "PIPA / Youth Protection",
    consentAge: 14,
    note: "Parental consent under 14; gaming time and spending protections for minors.",
    tightens: { "loot-boxes": 19 },
  },
  JP: {
    code: "JP",
    name: "Japan",
    flag: "🇯🇵",
    regulation: "APPI",
    consentAge: 15,
    note: "APPI guidance treats under-15 data collection as requiring guardian involvement; platform self-regulation tightens paid mechanics.",
    tightens: { "loot-boxes": 18 },
  },
  FR: {
    code: "FR",
    name: "France",
    flag: "🇫🇷",
    regulation: "GDPR / CNIL",
    consentAge: 15,
    note: "France sets the GDPR digital consent age at 15; CNIL guidance expects parental control surfaces and restraint on profiling minors.",
    tightens: { "targeted-ads": 18 },
  },
};

export interface PermissionDef {
  name: string;
  description: string;
  defaultAge: number;
  managedBy: "guardian" | "user";
  category: "Social" | "Communication" | "Commerce" | "Advertising";
}

/** Mirrors the k-ID permission catalog; descriptions use the trusted-adult wording. */
export const PERMISSION_LIBRARY: Record<string, PermissionDef> = {
  chat: {
    name: "Text & voice chat",
    description: "Your child can communicate with other players by text and voice",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Communication",
  },
  "online-multiplayer": {
    name: "Online multiplayer",
    description: "Your child can interact with one or more other users online",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  leaderboards: {
    name: "Leaderboards & rankings",
    description: "Your child can appear on competitive leaderboards, where their username may be visible to others",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  "join-groups": {
    name: "Join groups",
    description: "Your child can join persistent user groups, such as guilds or clans",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  "public-profile": {
    name: "Public profile",
    description: "Your child can create a profile visible to others, which may include personal information",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  "custom-avatar": {
    name: "Custom avatar",
    description: "Your child can create an avatar to represent themselves to others",
    defaultAge: 8,
    managedBy: "guardian",
    category: "Social",
  },
  "custom-username": {
    name: "Custom username",
    description: "Your child can create a unique username visible to others",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  "ugc-sharing": {
    name: "UGC sharing",
    description: "Your child can publish their own creations for others to see",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  friends: {
    name: "Friends & social graph",
    description: "Your child can add friends and see who is online",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Social",
  },
  "loot-boxes": {
    name: "Paid loot boxes",
    description: "Your child can buy randomized reward mechanics with real money",
    defaultAge: 18,
    managedBy: "guardian",
    category: "Commerce",
  },
  purchases: {
    name: "In-app purchases",
    description: "Your child can make purchases inside the product",
    defaultAge: 13,
    managedBy: "guardian",
    category: "Commerce",
  },
  "targeted-ads": {
    name: "Targeted advertising",
    description: "Your child may see ads personalized to their behavior",
    defaultAge: 16,
    managedBy: "guardian",
    category: "Advertising",
  },
};

export const PERMISSION_CATEGORIES = ["Social", "Communication", "Commerce", "Advertising"] as const;

/** Data elements a product can declare it collects (Data Notices). */
export const DATA_ELEMENTS: Record<string, string> = {
  username: "Username",
  email: "Email address",
  "device-id": "Device ID",
  "gameplay-activity": "Gameplay activity",
  "precise-location": "Precise location",
  "photos-videos": "Photos & videos",
  "voice-recordings": "Voice recordings",
  contacts: "Contacts",
  "payment-info": "Payment information",
};
