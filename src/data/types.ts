export type Stage = "draft" | "test" | "review" | "live";

export type Audience = "children" | "teens" | "mixed" | "adults";

export interface Permission {
  key: string;
  name: string;
  description: string;
  minAge: number;
  managedBy: "guardian" | "user";
  /** Social, Communication, Commerce, Advertising */
  category: string;
  /** the product can't function without it; consent screens say so */
  essential: boolean;
}

export interface JurisdictionOverride {
  permissionKey: string;
  minAge: number;
}

export interface JurisdictionConfig {
  code: string;
  consentAge: number;
  overrides: JurisdictionOverride[];
  note: string;
}

/** How a verified age check is performed on the end-user surface. */
export type AssuranceMethod = "facial-estimation" | "id-document";

/** How a guardian proves they are an adult when granting consent. */
export type ConsentMethod = "email-id" | "credit-card" | "email-only";

/** Methods a user can dispute an age result with (age appeal). */
export type AppealMethod = "credit-card" | "id-scan" | "ta-consent" | "ssn-us";

/** Ways a child can reach their trusted adult from the gate. */
export type ParentAssistance = "email-ta" | "qr-code" | "otp-code";

export type MinAgeMode = "none" | "civil" | "digital-consent" | "custom";

/** GCE engine global baseline strictness. */
export type EngineBaseline = "best-practice" | "regulator-guidance";

export interface Baseline {
  audience: Audience;
  defaultConsentAge: number;
  ageAssurance: "declared" | "verified";
  /** meaningful only when ageAssurance is "verified" */
  assuranceMethod: AssuranceMethod;
  /** facial-estimation confidence floor, 75-99 */
  assuranceConfidence: number;
  consentMethod: ConsentMethod;
  appealMethods: AppealMethod[];
  parentAssistance: ParentAssistance[];
  /** product access: global minimum-age restriction */
  minAgeMode: MinAgeMode;
  customMinAge: number;
  /** access while waiting for trusted-adult consent, minimal data */
  dataLiteMode: boolean;
  engineBaseline: EngineBaseline;
  /** surface this product in Family Portal pre-approval suggestions */
  multiProductApproval: boolean;
}

export interface ProductConfig {
  name: string;
  category: string;
  description: string;
  baseline: Baseline;
  permissions: Permission[];
  jurisdictions: JurisdictionConfig[];
  /** data elements collected, disclosed to trusted adults */
  dataNotices: string[];
}

export interface EnvState {
  version: number | null;
  pushedAt: string | null;
  /** the config as it existed when promoted; what the environment actually serves */
  snapshot?: ProductConfig;
}

export interface Receipt {
  id: string;
  tool: string;
  summary: string;
  payload: Record<string, unknown>;
  status: "pending" | "confirmed" | "error";
  revision: number;
  at: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  kind: "text" | "receipt" | "summary" | "thinking";
  text?: string;
  receiptId?: string;
  /** suggestion chips rendered under a summary message */
  suggestions?: { label: string; action: "preview" | "push-test" | "configure" }[];
}

/**
 * One conversation thread with the assistant. The last session in a
 * product's list is the current one; everything before it is history.
 */
export interface ChatSession {
  id: string;
  /** first user message, truncated; empty until the first message lands */
  title: string;
  startedAt: string;
  messages: ChatMessage[];
}

export interface Product {
  id: string;
  config: ProductConfig;
  /** monotonically increasing draft version; bumps on every confirmed write */
  draftVersion: number;
  /** server-side revision used for if_revision concurrency */
  serverRevision: number;
  environments: { test: EnvState; review: EnvState };
  /** review gate state; live publishing is dashboard-only and never set here */
  reviewStatus: "none" | "pending" | "approved";
  /** truth reported by Compliance Studio; the portal can never set this */
  liveVersion: number | null;
  /** whether the product consumed a subscription slot */
  consumesSubscription: boolean;
  receipts: Receipt[];
  sessions: ChatSession[];
  configured: boolean;
}

export interface Plan {
  tier: "sandbox" | "concierge";
  subscriptionsTotal: number;
  subscriptionsUsed: number;
}

export type View = "build" | "configure" | "plan" | "products";
