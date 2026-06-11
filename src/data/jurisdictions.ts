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

export const PERMISSION_LIBRARY: Record<
  string,
  { name: string; description: string; defaultAge: number; managedBy: "guardian" | "user" }
> = {
  chat: {
    name: "Text & voice chat",
    description: "Open communication with other players",
    defaultAge: 13,
    managedBy: "guardian",
  },
  "ugc-sharing": {
    name: "UGC sharing",
    description: "Publish user-created content to others",
    defaultAge: 13,
    managedBy: "guardian",
  },
  "loot-boxes": {
    name: "Paid loot boxes",
    description: "Randomized paid reward mechanics",
    defaultAge: 18,
    managedBy: "guardian",
  },
  "targeted-ads": {
    name: "Targeted advertising",
    description: "Personalized ads based on behavior",
    defaultAge: 16,
    managedBy: "guardian",
  },
  purchases: {
    name: "In-app purchases",
    description: "Direct purchases inside the product",
    defaultAge: 13,
    managedBy: "guardian",
  },
  friends: {
    name: "Friends & social graph",
    description: "Add friends and see presence",
    defaultAge: 13,
    managedBy: "guardian",
  },
};
