import { mockAds, type Ad, type AdStatus } from "@/lib/mockAds";

function apiBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (configuredUrl) return configuredUrl;
  if (process.env.NODE_ENV === "development") return "http://localhost:8080/api";
  return "https://bads-api.onrender.com/api";
}

export type AuthResult = {
  accessToken: string;
  tokenType: "Bearer";
  email: string;
  role: "ADVERTISER" | "VIEWER" | "ADMIN";
};

export type CampaignInput = { name: string; adId: number; budget: number };
export type CampaignResult = { id: number; name: string; adId: number; adHeadline: string; budget: number; status: string };
export type SandboxPaymentResult = {
  id: number;
  campaignId: number;
  amount: number;
  currency: "FCFA";
  provider: string;
  status: string;
  sandboxReference: string;
  message: string;
  purchaseType?: string;
  productName?: string;
  transactionId?: string | null;
  createdAt?: string;
};

export type RegisterRole = "ADVERTISER" | "VIEWER";
export type PurchaseType =
  | "EXPORT_SINGLE"
  | "EXPORT_PACK"
  | "PRO_SUBSCRIPTION"
  | "BUSINESS_SUBSCRIPTION"
  | "BOOST_1000"
  | "BOOST_3000";

export type Entitlements = {
  plan: "FREE" | "PRO" | "BUSINESS";
  planExpiresAt: string | null;
  remainingExports: number;
  exportCredits: number;
  canExportWithoutWatermark: boolean;
  templatesUnlocked: boolean;
  aiGeneratorUnlocked: boolean;
  customLogo: boolean;
};

export type StudioProject = {
  id: number;
  name: string;
  templateId: string;
  updatedAt: string;
  content: Record<string, unknown>;
};

export type PaymentHistoryItem = SandboxPaymentResult & {
  createdAt: string;
  transactionId: string | null;
  productName: string;
};

export type AdminMetrics = {
  totalRevenue: number;
  totalUsers: number;
  totalPaidExports: number;
  totalSubscriptions: number;
};

export type CreateAdInput = Pick<
  Ad,
  "shopName" | "headline" | "description" | "image" | "city" | "target" | "whatsapp" | "budget"
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function statusFromApi(value: unknown): AdStatus {
  if (value === "ACTIVE" || value === "Active") return "Active";
  if (value === "REJECTED" || value === "Rejected") return "Rejected";
  if (value === "PENDING" || value === "Pending") return "Pending";
  throw new Error("The ads API returned an invalid campaign status.");
}

function parseAd(value: unknown): Ad {
  if (!isRecord(value)) throw new Error("The ads API returned an invalid response.");
  const id = value.id;
  const shopName = value.shopName ?? value.shop_name;
  const headline = value.headline;
  const description = value.description;
  const image = value.image ?? value.media_url ?? "";
  const city = value.city;
  const target = value.target ?? "All";
  const whatsapp = value.whatsapp;
  const location = value.location;
  const productPrice = value.productPrice ?? value.product_price;
  const isDemo = value.isDemo ?? value.is_demo;
  const budget = value.budget;
  if (
    (typeof id !== "string" && typeof id !== "number") ||
    typeof shopName !== "string" ||
    typeof headline !== "string" ||
    typeof description !== "string" ||
    typeof image !== "string" ||
    typeof city !== "string" ||
    typeof target !== "string" ||
    typeof whatsapp !== "string" ||
    typeof budget !== "number"
  ) {
    throw new Error("The ads API returned an ad with missing or invalid fields.");
  }
  const spent = value.spent;
  const views = value.views;
  const clicks = value.clicks;
  const whatsappClicks = value.whatsappClicks ?? value.whatsapp_clicks;
  if (
    typeof spent !== "number" ||
    typeof views !== "number" ||
    typeof clicks !== "number" ||
    typeof whatsappClicks !== "number"
  ) {
    throw new Error("The ads API returned invalid campaign metrics.");
  }
  return {
    id: String(id),
    shopName,
    headline,
    description,
    image,
    city,
    target,
    whatsapp,
    budget,
    spent,
    views,
    clicks,
    whatsappClicks,
    status: statusFromApi(value.status),
    ...(typeof location === "string" ? { location } : {}),
    ...(typeof productPrice === "number" ? { productPrice } : {}),
    isDemo: isDemo === true,
  };
}

async function requestJson(path: string, init?: RequestInit): Promise<unknown> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && init.body !== null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const method = (init?.method ?? "GET").toUpperCase();
  const canRetry = method === "GET" || method === "HEAD";
  let response: Response;

  for (let attempt = 0; ; attempt += 1) {
    try {
      response = await fetch(`${apiBaseUrl()}${path}`, { ...init, headers });
    } catch (error) {
      if (!canRetry || attempt > 0 || !(error instanceof TypeError)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 350));
      continue;
    }
    if (!canRetry || attempt > 0 || ![502, 503, 504].includes(response.status)) break;
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = isRecord(body) && typeof body.message === "string"
      ? body.message
      : `API request failed with status ${response.status}.`;
    throw new Error(message);
  }
  return response.json();
}

export async function apiGetAds(): Promise<Ad[]> {
  try {
    const payload = await requestJson("/ads");
    const ads = Array.isArray(payload)
      ? payload
      : isRecord(payload) && Array.isArray(payload.data)
        ? payload.data
        : null;
    if (!ads) throw new Error("The ads API response must be a list.");
    return ads.map(parseAd);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    console.warn("B-ADS API is unavailable; using mock ads for this session.", error);
    return mockAds;
  }
}

export async function apiGetMyAds(accessToken: string): Promise<Ad[]> {
  const value = await requestJson("/ads/mine", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!Array.isArray(value)) throw new Error("The ads API must return your ad list.");
  return value.map(parseAd);
}

export async function apiGetAdminAds(accessToken: string): Promise<Ad[]> {
  const value = await requestJson("/ads/admin", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!Array.isArray(value)) throw new Error("The admin ads API must return a list.");
  return value.map(parseAd);
}

export async function apiReviewAd(
  adId: string,
  action: "approve" | "reject",
  accessToken: string,
  reason?: string,
): Promise<Ad> {
  const value = await requestJson(`/ads/${encodeURIComponent(adId)}/${action}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    ...(action === "reject" ? { body: JSON.stringify({ reason: reason ?? "" }) } : {}),
  });
  return parseAd(value);
}

function parseAuthResult(value: unknown): AuthResult {
  const accessToken = isRecord(value) ? value.accessToken ?? value.access_token : undefined;
  const tokenType = isRecord(value) ? value.tokenType ?? value.token_type : undefined;
  const role = isRecord(value) && typeof value.role === "string" ? value.role.toUpperCase() : undefined;
  if (
    !isRecord(value) ||
    typeof accessToken !== "string" ||
    tokenType !== "Bearer" ||
    typeof value.email !== "string" ||
    (role !== "ADVERTISER" && role !== "VIEWER" && role !== "ADMIN")
  ) {
    throw new Error("The authentication API returned an invalid response.");
  }
  return {
    accessToken,
    tokenType,
    email: value.email,
    role,
  };
}

export async function apiLogin(email: string, password: string): Promise<AuthResult> {
  return parseAuthResult(await requestJson("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }));
}

export async function apiRegister(
  name: string,
  email: string,
  password: string,
  role: RegisterRole = "ADVERTISER",
): Promise<AuthResult> {
  return parseAuthResult(await requestJson("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, role }),
  }));
}

export async function apiCreateAd(input: CreateAdInput, accessToken: string): Promise<Ad> {
  return parseAd(await requestJson("/ads", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      shop_name: input.shopName,
      headline: input.headline,
      description: input.description,
      media_url: input.image || null,
      city: input.city,
      target: input.target,
      whatsapp: input.whatsapp,
      budget: input.budget,
    }),
  }));
}

export async function apiCreateCampaign(input: CampaignInput, accessToken: string): Promise<CampaignResult> {
  const value = await requestJson("/campaigns", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ name: input.name, ad_id: input.adId, budget: input.budget }),
  });
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.name !== "string" ||
    typeof value.adId !== "number" ||
    typeof value.adHeadline !== "string" ||
    typeof value.budget !== "number" ||
    typeof value.status !== "string"
  ) {
    throw new Error("The campaigns API returned an invalid response.");
  }
  return {
    id: value.id,
    name: value.name,
    adId: value.adId,
    adHeadline: value.adHeadline,
    budget: value.budget,
    status: value.status,
  };
}

export async function apiCreateMomoPayment(
  input: { campaignId: number; amount: number; phoneNumber: string; idempotencyKey: string },
  accessToken: string,
): Promise<SandboxPaymentResult> {
  const value = await requestJson("/payments/momo", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      campaign_id: input.campaignId,
      amount: input.amount,
      phone_number: input.phoneNumber,
      idempotency_key: input.idempotencyKey,
    }),
  });
  return parseSandboxPayment(value);
}

export async function apiGetMomoPaymentStatus(
  paymentId: number,
  accessToken: string,
): Promise<SandboxPaymentResult> {
  const value = await requestJson(`/payments/${paymentId}/status`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseSandboxPayment(value);
}

function parseSandboxPayment(value: unknown): SandboxPaymentResult {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.campaignId !== "number" ||
    typeof value.amount !== "number" ||
    value.currency !== "FCFA" ||
    typeof value.provider !== "string" ||
    typeof value.status !== "string" ||
    typeof value.sandboxReference !== "string" ||
    typeof value.message !== "string"
  ) {
    throw new Error("The payment API returned an invalid response.");
  }
  return {
    id: value.id,
    campaignId: value.campaignId,
    amount: value.amount,
    currency: value.currency,
    provider: value.provider,
    status: value.status,
    sandboxReference: value.sandboxReference,
    message: value.message,
    ...(typeof value.purchaseType === "string" ? { purchaseType: value.purchaseType } : {}),
    ...(typeof value.productName === "string" ? { productName: value.productName } : {}),
    ...(typeof value.transactionId === "string" || value.transactionId === null
      ? { transactionId: value.transactionId }
      : {}),
    ...(typeof value.createdAt === "string" ? { createdAt: value.createdAt } : {}),
  };
}

export async function apiCreatePurchasePayment(
  input: { purchaseType: PurchaseType; phoneNumber: string; idempotencyKey: string; adId?: number },
  accessToken: string,
): Promise<SandboxPaymentResult> {
  const value = await requestJson("/payments/momo", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      purchase_type: input.purchaseType,
      phone_number: input.phoneNumber,
      idempotency_key: input.idempotencyKey,
      ...(input.adId ? { ad_id: input.adId } : {}),
    }),
  });
  return parseSandboxPayment(value);
}

export async function apiGetEntitlements(accessToken: string): Promise<Entitlements> {
  const value = await requestJson("/billing/entitlements", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseEntitlements(value, "billing API");
}

export async function apiGetPayments(accessToken: string): Promise<PaymentHistoryItem[]> {
  const value = await requestJson("/payments", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!Array.isArray(value)) throw new Error("The payment history API must return a list.");
  return value.map((item) => {
    const payment = parseSandboxPayment(item);
    if (!isRecord(item) || typeof item.createdAt !== "string" || typeof item.productName !== "string") {
      throw new Error("The payment history API returned an invalid item.");
    }
    return {
      ...payment,
      createdAt: item.createdAt,
      transactionId: typeof item.transactionId === "string" ? item.transactionId : null,
      productName: item.productName,
    };
  });
}

export async function apiDownloadReceipt(paymentId: number, accessToken: string): Promise<Blob> {
  const response = await fetch(`${apiBaseUrl()}/payments/${paymentId}/receipt.pdf`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = isRecord(body) && typeof body.message === "string"
      ? body.message
      : `Receipt request failed with status ${response.status}.`;
    throw new Error(message);
  }
  return response.blob();
}

export async function apiSaveProject(
  input: { name: string; templateId: string; content: Record<string, unknown>; id?: number },
  accessToken: string,
): Promise<StudioProject> {
  const value = await requestJson("/projects", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      name: input.name,
      templateId: input.templateId,
      content: input.content,
      ...(input.id ? { id: input.id } : {}),
    }),
  });
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.name !== "string" ||
    typeof value.templateId !== "string" ||
    typeof value.updatedAt !== "string" ||
    !isRecord(value.content)
  ) {
    throw new Error("The projects API returned an invalid project.");
  }
  return {
    id: value.id,
    name: value.name,
    templateId: value.templateId,
    updatedAt: value.updatedAt,
    content: value.content,
  };
}

export async function apiGetProjects(accessToken: string): Promise<StudioProject[]> {
  const value = await requestJson("/projects", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!Array.isArray(value)) throw new Error("The projects API must return a list.");
  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      typeof item.name !== "string" ||
      typeof item.templateId !== "string" ||
      typeof item.updatedAt !== "string" ||
      !isRecord(item.content)
    ) {
      throw new Error("The projects API returned an invalid project.");
    }
    return {
      id: item.id,
      name: item.name,
      templateId: item.templateId,
      updatedAt: item.updatedAt,
      content: item.content,
    };
  });
}

export async function apiGetAdminMetrics(accessToken: string): Promise<AdminMetrics> {
  const value = await requestJson("/admin/metrics", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (
    !isRecord(value) ||
    typeof value.totalRevenue !== "number" ||
    typeof value.totalUsers !== "number" ||
    typeof value.totalPaidExports !== "number" ||
    typeof value.totalSubscriptions !== "number"
  ) {
    throw new Error("The admin metrics API returned invalid data.");
  }
  return {
    totalRevenue: value.totalRevenue,
    totalUsers: value.totalUsers,
    totalPaidExports: value.totalPaidExports,
    totalSubscriptions: value.totalSubscriptions,
  };
}

export async function apiUseFreeExport(accessToken: string): Promise<Entitlements> {
  const value = await requestJson("/billing/free-export", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseEntitlements(value, "billing API");
}

export async function apiUsePaidExport(accessToken: string): Promise<Entitlements> {
  const value = await requestJson("/billing/paid-export", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return parseEntitlements(value, "billing API");
}

function parseEntitlements(value: unknown, source: string): Entitlements {
  if (
    !isRecord(value) ||
    (value.plan !== "FREE" && value.plan !== "PRO" && value.plan !== "BUSINESS") ||
    typeof value.remainingExports !== "number" ||
    typeof value.exportCredits !== "number" ||
    typeof value.canExportWithoutWatermark !== "boolean" ||
    typeof value.templatesUnlocked !== "boolean" ||
    typeof value.aiGeneratorUnlocked !== "boolean" ||
    typeof value.customLogo !== "boolean"
  ) {
    throw new Error(`The ${source} returned invalid entitlements.`);
  }
  return {
    plan: value.plan,
    planExpiresAt: typeof value.planExpiresAt === "string" ? value.planExpiresAt : null,
    remainingExports: value.remainingExports,
    exportCredits: value.exportCredits,
    canExportWithoutWatermark: value.canExportWithoutWatermark,
    templatesUnlocked: value.templatesUnlocked,
    aiGeneratorUnlocked: value.aiGeneratorUnlocked,
    customLogo: value.customLogo,
  };
}
