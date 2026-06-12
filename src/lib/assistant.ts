import type { Audience, AssuranceMethod, ConsentMethod } from "../data/types";
import { JURISDICTIONS, PERMISSION_LIBRARY } from "../data/jurisdictions";

export interface ParsedBrief {
  name: string;
  category: string;
  audience: Audience;
  markets: string[];
  permissionKeys: string[];
  ageAssurance: "declared" | "verified";
  assuranceMethod: AssuranceMethod;
  assuranceConfidence: number;
  consentMethod: ConsentMethod;
  defaultConsentAge: number;
  dataNotices: string[];
  /** false when the brief named no markets and the assistant should ask */
  marketsExplicit: boolean;
}

const MARKET_PATTERNS: [RegExp, string][] = [
  [/\b(uk|united kingdom|britain|england)\b/i, "GB"],
  [/\bbrazil\b/i, "BR"],
  [/\baustralia\b/i, "AU"],
  [/\bgermany\b/i, "DE"],
  [/\b(us|usa|united states|america)\b/i, "US"],
  [/\bcanada\b/i, "CA"],
  [/\b(korea|south korea)\b/i, "KR"],
  [/\bjapan\b/i, "JP"],
  [/\bfrance\b/i, "FR"],
];

const PERMISSION_PATTERNS: [RegExp, string][] = [
  [/\b(chat|voice|messaging|talk)\b/i, "chat"],
  [/\b(multiplayer|online play|pvp|co-?op)\b/i, "online-multiplayer"],
  [/\b(leaderboard|ranking|rankings)\b/i, "leaderboards"],
  [/\b(guild|clan|groups?)\b/i, "join-groups"],
  [/\b(profile)\b/i, "public-profile"],
  [/\b(avatar)\b/i, "custom-avatar"],
  [/\b(username)\b/i, "custom-username"],
  [/\bloot\s?box/i, "loot-boxes"],
  [/\b(targeted ads|advertis|ad-supported|ads)\b/i, "targeted-ads"],
  [/\b(ugc|sharing|share|user-generated|publish)\b/i, "ugc-sharing"],
  [/\b(purchase|in-app|iap|shop|spend|paid)\b/i, "purchases"],
  [/\b(friend|social|feed|follow)\b/i, "friends"],
];

/** Data elements implied by the permission set, for the Data Notices write. */
export function deriveDataNotices(permissionKeys: string[]): string[] {
  const out = new Set<string>(["username", "device-id", "gameplay-activity"]);
  if (permissionKeys.includes("chat")) out.add("voice-recordings");
  if (permissionKeys.includes("ugc-sharing")) out.add("photos-videos");
  if (permissionKeys.includes("purchases") || permissionKeys.includes("loot-boxes")) out.add("payment-info");
  if (permissionKeys.includes("targeted-ads")) out.add("email");
  return [...out];
}

export function parseMarketCodes(text: string): string[] {
  return MARKET_PATTERNS.filter(([re]) => re.test(text)).map(([, code]) => code);
}

export function parsePermissionKeys(text: string): string[] {
  return [...new Set(PERMISSION_PATTERNS.filter(([re]) => re.test(text)).map(([, k]) => k))];
}

/** "set chat to 16" / "raise loot boxes to 18" style age requests */
export function parseAgeRequest(text: string): { permissionKey: string; age: number } | null {
  const age = text.match(/\b(1[0-9]|[6-9])\b/);
  if (!age) return null;
  const perm = PERMISSION_PATTERNS.find(([re]) => re.test(text));
  if (!perm) return null;
  return { permissionKey: perm[1], age: parseInt(age[1], 10) };
}

/**
 * Returns null when the text doesn't read as a product brief at all
 * (a question, a greeting) so the caller can answer instead of
 * configuring a junk product.
 */
export function parseBrief(text: string): ParsedBrief | null {
  const markets = parseMarketCodes(text);
  const permissionKeys = parsePermissionKeys(text);

  const mentionsKids = /\b(kid|kids|children|child|under\s?13)\b/i.test(text);
  const mentionsTeens = /\bteen/i.test(text);
  const mentionsAdults = /\badult/i.test(text);
  let audience: Audience = "mixed";
  if (mentionsKids && !mentionsTeens && !mentionsAdults) audience = "children";
  else if (mentionsTeens && !mentionsKids && !mentionsAdults) audience = "teens";
  else if (mentionsAdults && !mentionsKids && !mentionsTeens) audience = "adults";

  // Name: leading capitalized token(s) before "is"/"-"/":".
  const nameMatch = text.match(/^\s*([A-Z][\w'']*(?:\s+[A-Z][\w'']*)?)\s*(?:is|are|:|,|-)/);
  if (!nameMatch && markets.length === 0 && permissionKeys.length === 0) return null;
  const name = nameMatch ? nameMatch[1] : "Untitled product";

  const catMatch = text.match(/\bis\s+an?\s+([^,.]+?)(?:\s+(?:for|with|that|launching)\b|[,.]|$)/i);
  let category = catMatch ? catMatch[1].trim() : "Product";
  category = category.charAt(0).toUpperCase() + category.slice(1);

  const risky = permissionKeys.some((k) => k === "loot-boxes" || k === "targeted-ads" || k === "chat");
  const ageAssurance: "declared" | "verified" =
    audience === "children" || audience === "teens" || risky ? "verified" : "declared";

  const keys = permissionKeys.length ? permissionKeys : ["friends"];
  return {
    name,
    category,
    audience,
    markets: markets.length ? markets : ["GB", "US"],
    permissionKeys: keys,
    ageAssurance,
    // Children-heavy audiences get the stronger guardian proof by default.
    assuranceMethod: "facial-estimation",
    assuranceConfidence: 85,
    consentMethod: audience === "children" ? "email-id" : risky ? "email-id" : "email-only",
    defaultConsentAge: 13,
    dataNotices: deriveDataNotices(keys),
    marketsExplicit: markets.length > 0,
  };
}

export function listNames(codes: string[]): string {
  const names = codes.map((c) => JURISDICTIONS[c].name);
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function planMessage(brief: ParsedBrief): string {
  const perms = brief.permissionKeys.map((k) => PERMISSION_LIBRARY[k].name.toLowerCase());
  const permText =
    perms.length > 1 ? `${perms.slice(0, -1).join(", ")} and ${perms[perms.length - 1]}` : perms[0];
  const strictest = brief.markets
    .map((c) => JURISDICTIONS[c])
    .reduce((a, b) => (b.consentAge > a.consentAge ? b : a));
  const assuranceText =
    brief.ageAssurance === "verified"
      ? `verified age assurance (facial estimation at ${brief.assuranceConfidence}% confidence)`
      : "declared-age";
  return (
    `${brief.name} reads as a ${brief.audience === "mixed" ? "mixed-audience" : brief.audience} ` +
    `${brief.category.toLowerCase()} launching in ${listNames(brief.markets)}. ` +
    `I'll write a ${assuranceText} baseline, ` +
    `register ${permText}, and add overrides where a market is stricter. ` +
    `${strictest.name} sets the highest digital consent age in your set at ${strictest.consentAge} (${strictest.regulation}). ` +
    `Each write lands below as a receipt you can inspect.`
  );
}

export function summaryMessage(brief: ParsedBrief, version: number): string {
  const regs = [...new Set(brief.markets.map((c) => JURISDICTIONS[c].regulation))].join(", ");
  return (
    `Draft v${version} is ready. ${brief.name} now has a ${
      brief.audience === "mixed" ? "mixed-audience" : brief.audience
    } baseline, ${brief.permissionKeys.length} registered permission${
      brief.permissionKeys.length === 1 ? "" : "s"
    }, and per-market overrides grounded in neimo's reading of ${regs}. ` +
    `This is a reviewed draft for you to inspect and edit, not legal advice. Nothing reaches Live without a human gate.`
  );
}
