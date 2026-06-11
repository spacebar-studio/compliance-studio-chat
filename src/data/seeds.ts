import type { Product, Permission, JurisdictionConfig, AssuranceMethod, ConsentMethod } from "./types";
import { JURISDICTIONS, PERMISSION_LIBRARY } from "./jurisdictions";

let idCounter = 0;
export const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${(idCounter++).toString(36)}`;

/** Deterministic per-product test key for the integration section. */
export function testKeyFor(productId: string): string {
  let h = 0;
  for (const ch of productId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `pk_test_${h.toString(36).padStart(7, "0").slice(0, 7)}${productId.replace(/[^a-z0-9]/gi, "").slice(0, 5)}`;
}

export function permissionFromLibrary(key: string): Permission {
  const def = PERMISSION_LIBRARY[key];
  return {
    key,
    name: def.name,
    description: def.description,
    minAge: def.defaultAge,
    managedBy: def.managedBy,
  };
}

export function jurisdictionFromLibrary(code: string, permissionKeys: string[]): JurisdictionConfig {
  const info = JURISDICTIONS[code];
  const overrides = permissionKeys
    .filter((k) => info.tightens[k] !== undefined)
    .map((k) => ({ permissionKey: k, minAge: info.tightens[k] }));
  return { code, consentAge: info.consentAge, overrides, note: info.note };
}

function seedProduct(p: {
  id: string;
  name: string;
  category: string;
  description: string;
  audience: Product["config"]["baseline"]["audience"];
  consentAge: number;
  ageAssurance: "declared" | "verified";
  assuranceMethod?: AssuranceMethod;
  assuranceConfidence?: number;
  consentMethod?: ConsentMethod;
  permissionKeys: string[];
  markets: string[];
  draftVersion: number;
  serverRevision: number;
  testVersion?: number;
  reviewVersion?: number;
  reviewStatus?: Product["reviewStatus"];
  liveVersion?: number | null;
  consumesSubscription?: boolean;
}): Product {
  const config = {
    name: p.name,
    category: p.category,
    description: p.description,
    baseline: {
      audience: p.audience,
      defaultConsentAge: p.consentAge,
      ageAssurance: p.ageAssurance,
      assuranceMethod: p.assuranceMethod ?? "facial-estimation",
      assuranceConfidence: p.assuranceConfidence ?? 85,
      consentMethod: p.consentMethod ?? "email-id",
    },
    permissions: p.permissionKeys.map(permissionFromLibrary),
    jurisdictions: p.markets.map((m) => jurisdictionFromLibrary(m, p.permissionKeys)),
  };
  return {
    id: p.id,
    config,
    draftVersion: p.draftVersion,
    serverRevision: p.serverRevision,
    environments: {
      test: p.testVersion
        ? { version: p.testVersion, pushedAt: "2026-06-08T16:42:00Z", snapshot: structuredClone(config) }
        : { version: null, pushedAt: null },
      review: p.reviewVersion
        ? { version: p.reviewVersion, pushedAt: "2026-06-09T11:05:00Z", snapshot: structuredClone(config) }
        : { version: null, pushedAt: null },
    },
    reviewStatus: p.reviewStatus ?? "none",
    liveVersion: p.liveVersion ?? null,
    consumesSubscription: p.consumesSubscription ?? false,
    receipts: [],
    chat: [],
    configured: true,
  };
}

export function blankProduct(): Product {
  return {
    id: uid("prod"),
    config: {
      name: "New product",
      category: "",
      description: "",
      baseline: {
        audience: "mixed",
        defaultConsentAge: 13,
        ageAssurance: "declared",
        assuranceMethod: "facial-estimation",
        assuranceConfidence: 85,
        consentMethod: "email-id",
      },
      permissions: [],
      jurisdictions: [],
    },
    draftVersion: 0,
    serverRevision: 0,
    environments: { test: { version: null, pushedAt: null }, review: { version: null, pushedAt: null } },
    reviewStatus: "none",
    liveVersion: null,
    consumesSubscription: false,
    receipts: [],
    chat: [],
    configured: false,
  };
}

export const SEED_PRODUCTS: Product[] = [
  seedProduct({
    id: "aniimo",
    name: "Aniimo",
    category: "Creature-collecting adventure",
    description:
      "A cozy creature-collecting game for kids and teens with chat, UGC sharing, and in-app purchases.",
    audience: "mixed",
    consentAge: 13,
    ageAssurance: "verified",
    permissionKeys: ["chat", "ugc-sharing", "purchases", "friends"],
    markets: ["GB", "BR", "AU"],
    draftVersion: 4,
    serverRevision: 9,
    testVersion: 4,
  }),
  seedProduct({
    id: "skyforge",
    name: "Skyforge",
    category: "Teen shooter",
    description: "A team shooter for teens with paid loot boxes, launching in Brazil, the UK, and Australia.",
    audience: "teens",
    consentAge: 13,
    ageAssurance: "verified",
    permissionKeys: ["chat", "loot-boxes", "purchases", "friends"],
    markets: ["BR", "GB", "AU"],
    draftVersion: 2,
    serverRevision: 5,
  }),
  seedProduct({
    id: "pixie",
    name: "Pixie",
    category: "Creative app for kids",
    description: "A drawing and animation studio for children under 13 with moderated sharing.",
    audience: "children",
    consentAge: 13,
    ageAssurance: "verified",
    assuranceMethod: "id-document",
    consentMethod: "email-id",
    permissionKeys: ["ugc-sharing", "purchases"],
    markets: ["US", "CA", "GB"],
    draftVersion: 6,
    serverRevision: 14,
    testVersion: 6,
    reviewVersion: 6,
    reviewStatus: "pending",
    consumesSubscription: true,
  }),
  seedProduct({
    id: "cartly",
    name: "Cartly",
    category: "Social shopping",
    description: "Social shopping with friend feeds and targeted offers for a general audience.",
    audience: "mixed",
    consentAge: 13,
    ageAssurance: "declared",
    consentMethod: "email-only",
    permissionKeys: ["friends", "targeted-ads", "purchases"],
    markets: ["US", "GB", "DE"],
    draftVersion: 11,
    serverRevision: 31,
    testVersion: 11,
    reviewVersion: 11,
    reviewStatus: "approved",
    liveVersion: 11,
    consumesSubscription: true,
  }),
];

export const SAMPLE_PROMPTS = [
  "Starhaven is a space-trading game for teens with voice chat and paid loot boxes. We launch in the UK, Germany, and Brazil first.",
  "Doodlebug is a drawing app for kids under 13 with moderated sharing, launching in the US and Canada.",
  "Wavelength is a music social app for teens and adults with chat, friend feeds, and targeted ads, launching in the UK and Australia.",
];
