import type { BrandKitData } from "./brandKitStorage";

export type JobStatus = "queued" | "running" | "done" | "failed";

export interface User {
  id: string;
  email: string;
  full_name?: string | null;
  role?: "admin" | "manager" | "creator" | "viewer" | string;
  tier?: "individual" | "small_business" | "medium_business" | "enterprise" | string;
  tokens_total?: number;
  tokens_used?: number;
  tokens_remaining?: number;
  is_active: boolean;
  created_at: string;
  brand_profile?: BrandKitData | null;
}

export interface CreditBalance {
  tokens_total: number;
  tokens_used: number;
  tokens_remaining: number;
  cost_per_generation: number;
  tier: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  is_new_user?: boolean;
  user: User;
}

export async function apiSaveBrandProfile(brand: BrandKitData): Promise<User> {
  const response = await fetch(`${getBaseUrl()}/api/v1/auth/me/brand-profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(brand),
  });
  if (!response.ok) {
    if (response.status === 422) throw new ApiError("Check the brand name, logo URL, and HEX colors.", 422);
    throw new ApiError("Could not save your brand profile. Please try again.", response.status);
  }
  return response.json();
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ContentVariation {
  angle: string;
  headline: string;
  caption: string;
  cta: string;
}

export interface HiringBrief {
  company: string;
  department: string;
  role: string;
  location: string;
  application_url: string;
  angle: "opening" | "candidate-tips" | "team-spotlight";
  use_brand_kit?: boolean;
}

export interface GenerationRequest {
  prompt: string;
  negative_prompt?: string | null;
  width: number;
  height: number;
  steps: number;
  guidance_scale: number;
  seed?: number | null;
  num_images: number;
  enhance_prompt?: boolean;
  language?: string;

  // Social Media Agent Fields
  channels?: string[];
  caption?: string | null;
  hashtags?: string | null;
  scheduled_at?: string | null;
  social_format?: string | null;
  platform?: string | null;

  // Smart Campaign Brief Fields
  campaign_name?: string | null;
  brand_name?: string | null;
  product_service?: string | null;
  objective?: string | null;
  target_audience?: string | null;
  industry?: string | null;
  tone_of_voice?: string | null;
  creative_style?: string | null;
  brand_colors?: string[];
  cta?: string | null;
  logo_url?: string | null;
  reference_image_url?: string | null;
  hiring?: HiringBrief | null;
  brand_visual_format?: "catalog" | "billboard" | "billboard3d" | "lifestyle" | null;
}

export interface DraftFeedback {
  rating: "like" | "dislike" | null;
  style?: string | null;
  rated_at?: string | null;
}

export interface BrandMemory {
  preferred_style: string | null;
  feedback_count: number;
  scores: { style: string; likes: number; dislikes: number; score: number }[];
  feedback: (DraftFeedback & { job_id: string })[];
}

export interface JobResponse {
  id: string;
  user_id?: string | null;
  status: JobStatus;
  request: GenerationRequest;
  enhanced_prompt?: string | null;

  // Social Media Agent Fields
  channels?: string[];
  caption?: string | null;
  hashtags?: string | null;
  scheduled_at?: string | null;
  social_format?: string | null;
  platform?: string | null;

  image_urls: string[];
  error?: string | null;
  created_at: string;
  finished_at?: string | null;

  // Smart Campaign Intelligence Fields
  campaign_name?: string | null;
  creative_strategy?: string | null;
  visual_concept?: string | null;
  cta?: string | null;
  recommended_time?: string | null;
  platform_captions?: Record<string, string>;
  knowledge_sources?: string[];
  learned_style?: string | null;
  agent_feedback?: DraftFeedback | null;
  platform_hashtags?: Record<string, string>;
  content_variations?: ContentVariation[];
}

export interface JobListResponse {
  items: JobResponse[];
  total: number;
  limit: number;
  offset: number;
}

export class ApiError extends Error {
  statusCode: number;
  retryAfter?: number;

  constructor(message: string, statusCode: number, retryAfter?: number) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.retryAfter = retryAfter;
  }
}

const AUTH_STORAGE_KEY = "metrova_postpulse_auth_token";

export const getAuthToken = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token: string): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, token);
  } catch {
    // LocalStorage might be restricted
  }
};

export const removeAuthToken = (): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // LocalStorage might be restricted
  }
};

export const getBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isLocalhost) {
      return "";
    }
    const envUrl = process.env.NEXT_PUBLIC_API_URL;
    return envUrl || "http://localhost:8000";
  }
  return process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://api:8000";
};

const getAuthHeaders = (): Record<string, string> => {
  const token = getAuthToken();
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
};

// ==========================================
// Authentication APIs
// ==========================================

export async function getGoogleAuthConfig(signal: AbortSignal): Promise<{ client_id: string; nonce: string }> {
  const response = await fetch("/api/v1/auth/google", {
    credentials: "include",
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new ApiError("Google sign-in is currently unavailable.", response.status);
  return response.json();
}

export async function apiGoogleSignIn(credential: string): Promise<TokenResponse> {
  const response = await fetch("/api/v1/auth/google", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new ApiError(typeof error?.detail === "string" ? error.detail : "Google sign-in failed.", response.status);
  }
  const result: TokenResponse = await response.json();
  setAuthToken(result.access_token);
  return result;
}

export async function apiLogin(data: LoginPayload): Promise<TokenResponse> {
  const url = `${getBaseUrl()}/api/v1/auth/login`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let errorMessage = `Login failed (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        errorMessage = errorData.detail;
      } else if (Array.isArray(errorData.detail)) {
        errorMessage = errorData.detail.map((d: { msg?: string }) => d.msg || "Invalid credentials").join(", ");
      }
    } catch {
      // Fallback
    }
    throw new ApiError(errorMessage, response.status);
  }

  const result: TokenResponse = await response.json();
  if (result.access_token) {
    setAuthToken(result.access_token);
  }
  return result;
}

export async function apiGetCurrentUser(): Promise<User> {
  const url = `${getBaseUrl()}/api/v1/auth/me`;
  const response = await fetch(url, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new ApiError("Failed to fetch user session", response.status);
  }

  return response.json();
}

export async function apiLogout(): Promise<void> {
  try {
    const url = `${getBaseUrl()}/api/v1/auth/logout`;
    await fetch(url, {
      method: "POST",
      headers: {
        ...getAuthHeaders(),
      },
    });
  } catch {
    // Ignore
  } finally {
    removeAuthToken();
  }
}

// ==========================================
// Autonomous Social Media Generation & Scheduling APIs
// ==========================================

export async function createGeneration(data: GenerationRequest): Promise<JobResponse> {
  const url = `${getBaseUrl()}/api/v1/generations`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        errorMessage = errorData.detail;
      } else if (Array.isArray(errorData.detail)) {
        errorMessage = errorData.detail.map((d: { msg?: string }) => d.msg || "Invalid request").join(", ");
      }
    } catch {
      // Fallback to generic message
    }

    if (response.status === 429) {
      const retryHeader = response.headers.get("Retry-After");
      const retryAfter = retryHeader ? parseInt(retryHeader, 10) : 60;
      throw new ApiError(errorMessage || "Rate limit exceeded. Please wait a moment.", 429, retryAfter);
    }

    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}

export async function apiSaveDraftFeedback(id: string, rating: "like" | "dislike" | null, style: string | null): Promise<JobResponse> {
  const response = await fetch(`${getBaseUrl()}/api/v1/generations/${encodeURIComponent(id)}/feedback`, {
    method: "PUT", headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ rating, style }),
  });
  if (!response.ok) throw new ApiError("Could not save your draft feedback.", response.status);
  return response.json();
}

export async function apiBrandMemory(brandName: string): Promise<BrandMemory> {
  const response = await fetch(`${getBaseUrl()}/api/v1/brand/memory?brand_name=${encodeURIComponent(brandName)}`, {
    headers: getAuthHeaders(), cache: "no-store",
  });
  if (!response.ok) throw new ApiError("Could not load your brand memory.", response.status);
  return response.json();
}

export async function getGeneration(id: string): Promise<JobResponse> {
  const url = `${getBaseUrl()}/api/v1/generations/${id}`;
  const response = await fetch(url, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    let errorMessage = `Failed to retrieve generation (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        errorMessage = errorData.detail;
      }
    } catch {
      // Ignored
    }
    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}

export async function listGenerations(
  limit: number = 20,
  offset: number = 0,
  allUsers: boolean = false,
  signal?: AbortSignal,
): Promise<JobListResponse> {
  const allParam = allUsers ? "&all_users=true" : "";
  const url = `${getBaseUrl()}/api/v1/generations?limit=${limit}&offset=${offset}${allParam}`;
  const response = await fetch(url, {
    signal,
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    let errorMessage = `Failed to list history (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        errorMessage = errorData.detail;
      }
    } catch {
      // Ignored
    }
    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}

export interface EnhancePromptResult {
  original_prompt: string;
  enhanced_prompt: string;
  caption: string;
  hashtags: string;
  category: string;
  guardrail_status?: string;
  brand_safety_score?: number;
  critique_score?: number;
  typography_headline?: string;
  typography_style?: string;
  negative_prompt?: string;
  campaign_name?: string;
  creative_strategy?: string;
  visual_concept?: string;
  cta?: string;
  recommended_time?: string;
  platform_captions?: Record<string, string>;
  knowledge_sources?: string[];
  platform_hashtags?: Record<string, string>;
  content_variations?: ContentVariation[];
}

export interface BrandKnowledge {
  brand_guide: string;
  product_faq: string;
}

export async function apiBrandKnowledge(sources?: BrandKnowledge): Promise<BrandKnowledge> {
  const response = await fetch(`${getBaseUrl()}/api/v1/brand/knowledge`, {
    method: sources ? "PUT" : "GET",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: sources ? JSON.stringify(sources) : undefined,
  });
  if (!response.ok) {
    const message = response.status === 401 || response.status === 403
      ? "Sign in to manage brand knowledge."
      : "Brand knowledge could not be loaded or saved.";
    throw new ApiError(message, response.status);
  }
  return response.json();
}

export async function enhancePromptApi(
  prompt: string,
  channels?: string[],
  brandContext?: {
    campaign_name?: string;
    brand_name?: string;
    product_service?: string;
    objective?: string;
    target_audience?: string;
    industry?: string;
    brand_tone?: string;
    creative_style?: string;
    brand_colors?: string[];
    brand_products?: string[];
    language?: string;
  }
): Promise<EnhancePromptResult> {
  const url = `${getBaseUrl()}/api/v1/generations/enhance-prompt`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({
      prompt,
      channels: channels || ["instagram", "linkedin", "facebook", "twitter"],
      campaign_name: brandContext?.campaign_name,
      brand_name: brandContext?.brand_name,
      product_service: brandContext?.product_service,
      objective: brandContext?.objective,
      target_audience: brandContext?.target_audience,
      industry: brandContext?.industry,
      brand_tone: brandContext?.brand_tone,
      creative_style: brandContext?.creative_style,
      brand_colors: brandContext?.brand_colors,
      brand_products: brandContext?.brand_products,
      language: brandContext?.language || "en",
    }),
  });

  if (!response.ok) {
    let errorMessage = `Failed to enhance prompt (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        errorMessage = errorData.detail;
      }
    } catch {}
    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}

export interface UploadLogoResult {
  url: string;
  filename: string;
  original_name?: string;
  size?: number;
}

export async function uploadLogoApi(file: File): Promise<UploadLogoResult> {
  const url = `${getBaseUrl()}/api/v1/brand/upload-logo`;
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      ...getAuthHeaders(),
    },
    body: formData,
  });

  if (!response.ok) {
    let errorMessage = `Failed to upload logo (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") {
        errorMessage = errorData.detail;
      }
    } catch {}
    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}

// ==========================================
// User Classification & Management APIs
// ==========================================

export async function fetchUsersList(): Promise<User[]> {
  const url = `${getBaseUrl()}/api/v1/auth/users`;
  const response = await fetch(url, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new ApiError(`Failed to fetch users list (${response.status})`, response.status);
  }
  return response.json();
}

export async function updateUserClassificationApi(
  userId: string,
  data: { role?: string; tier?: string; is_active?: boolean }
): Promise<User> {
  const url = `${getBaseUrl()}/api/v1/auth/users/${userId}/classification`;
  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let errorMessage = `Failed to update user classification (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") errorMessage = errorData.detail;
    } catch {}
    throw new ApiError(errorMessage, response.status);
  }
  return response.json();
}

export async function deleteUserApi(userId: string): Promise<{ status: string; message: string }> {
  const url = `${getBaseUrl()}/api/v1/auth/users/${userId}`;
  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    let errorMessage = `Failed to delete user (${response.status})`;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === "string") errorMessage = errorData.detail;
    } catch {}
    throw new ApiError(errorMessage, response.status);
  }
  return response.json();
}

export async function updateMyTierApi(tier: string): Promise<User> {
  const url = `${getBaseUrl()}/api/v1/auth/me/classification`;
  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ tier }),
  });

  if (!response.ok) {
    throw new ApiError(`Failed to update tier (${response.status})`, response.status);
  }
  return response.json();
}

export interface AdminTelemetryData {
  status: string;
  service: string;
  timestamp: string;
  uptime_sla: number;
  compliance_score: number;
  user_approval_rate: number;
  metrics: {
    total_generations: number;
    total_users: number;
    active_queue_jobs: number;
    p95_latency_sec: number;
    quota_consumed: number;
    quota_limit: number;
  };
  infrastructure: Array<{
    subsystem: string;
    target: string;
    status: string;
    latency_ms: number;
    health: string;
  }>;
  social_gateways: Array<{
    platform: string;
    format: string;
    status: string;
    token_health: string;
    latency_ms: number;
  }>;
  governance_policies: Record<string, boolean>;
}

export async function fetchAdminTelemetryApi(): Promise<AdminTelemetryData> {
  const url = `${getBaseUrl()}/api/v1/admin/telemetry`;
  const response = await fetch(url, {
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    throw new ApiError(`Failed to fetch admin telemetry (${response.status})`, response.status);
  }
  return response.json();
}

export interface BrandProfile {
  brand_name: string;
  website: string;
  domain: string;
  tagline?: string;
  description?: string;
  tone: string;
  colors: string[];
  logo_url?: string;
  favicon_url?: string;
  products: string[];
  suggested_hashtags: string[];
  products_count: number;
  status: string;
  scanned_live: boolean;
}

export async function scanBrandWebsiteApi(url: string): Promise<BrandProfile> {
  const endpoint = `${getBaseUrl()}/api/v1/brand/scan`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    let err = `Failed to scan brand website (${response.status})`;
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }
  return response.json();
}

export async function getCreditBalance(): Promise<CreditBalance> {
  const url = `${getBaseUrl()}/api/v1/auth/credits`;
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    let err = `Failed to fetch credit balance (${response.status})`;
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }
  return response.json();
}

export async function topUpCredits(amount: number = 500, user_id?: string): Promise<User> {
  const url = `${getBaseUrl()}/api/v1/auth/credits/topup`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ amount, user_id }),
  });

  if (!response.ok) {
    let err = `Failed to top up credits (${response.status})`;
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }
  return response.json();
}

export function isUserAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin";
}

// ============================================================================
// AUTOMATED SCHEDULING & MULTI-CHANNEL DISPATCH APIS
// ============================================================================

export interface ScheduledPost {
  id: string;
  user_id?: string;
  job_id?: string;
  image_url?: string;
  platforms: string[];
  caption: string;
  hashtags?: string;
  scheduled_at: string;
  status: "scheduled" | "publishing" | "published" | "failed" | "cancelled";
  published_at?: string;
  platform_post_ids?: Record<string, string>;
  error_message?: string;
  created_at: string;
}

export interface ScheduleListResponse {
  items: ScheduledPost[];
  total: number;
  scheduled_count: number;
  published_count: number;
}

export interface CreateSchedulePayload {
  job_id?: string;
  image_url?: string;
  platforms: string[];
  caption: string;
  hashtags?: string;
  scheduled_at: string;
  auto_slot?: boolean;
  campaign_name?: string;
}

export async function apiSchedulePost(data: CreateSchedulePayload): Promise<ScheduledPost> {
  const token = getAuthToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/schedules`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let err = "Failed to schedule post";
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }

  return response.json();
}

export async function apiListSchedules(status?: string): Promise<ScheduleListResponse> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const baseUrl = getBaseUrl();
  const origin = baseUrl || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
  const url = new URL(`${origin}/api/v1/schedules`);
  if (status) url.searchParams.append("status", status);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    let err = "Failed to fetch scheduled posts";
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }

  return response.json();
}

export async function apiPublishScheduleNow(scheduleId: string): Promise<ScheduledPost> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/schedules/${scheduleId}/publish-now`, {
    method: "POST",
    headers,
  });

  if (!response.ok) {
    let err = "Failed to trigger immediate publish";
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }

  return response.json();
}

export async function apiCancelSchedule(scheduleId: string): Promise<void> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/schedules/${scheduleId}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    let err = "Failed to cancel scheduled post";
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }
}

export interface SocialPlatformStatus {
  connected: boolean;
  platform: string;
  account_name?: string | null;
  account_id?: string | null;
  connected_at?: string | null;
}

export interface ConnectedPlatformsResponse {
  platforms: {
    linkedin: SocialPlatformStatus;
    instagram: SocialPlatformStatus;
    facebook: SocialPlatformStatus;
    [key: string]: SocialPlatformStatus;
  };
}

export interface SocialConnectPayload {
  platform: "linkedin" | "facebook" | "instagram" | string;
  access_token: string;
  author_urn?: string;
  account_id?: string;
  page_id?: string;
}

export async function apiGetConnectedPlatforms(): Promise<ConnectedPlatformsResponse> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/social/status`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    let err = "Failed to get connected platforms";
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }

  return response.json();
}

export async function apiLookupLinkedInProfile(accessToken: string, signal: AbortSignal): Promise<{ author_urn: string; account_name: string | null }> {
  const response = await fetch(`${getBaseUrl()}/api/v1/social/linkedin/profile`, {
    method: "POST",
    signal,
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ access_token: accessToken }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(typeof body?.detail === "string" ? body.detail : "Could not check your LinkedIn profile.", response.status);
  }
  return response.json();
}

export async function apiConnectSocialPlatform(payload: SocialConnectPayload): Promise<ConnectedPlatformsResponse> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/social/connect`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let err = "Failed to connect social platform";
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }

  return response.json();
}

export async function apiDisconnectSocialPlatform(platform: string): Promise<ConnectedPlatformsResponse> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/social/disconnect/${platform}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    let err = `Failed to disconnect ${platform}`;
    try {
      const errData = await response.json();
      if (errData.detail) err = errData.detail;
    } catch {}
    throw new ApiError(err, response.status);
  }

  return response.json();
}



// ==========================================
// Live Dashboard Metrics
// ==========================================

export interface DashboardMetrics {
  total_generations: number;
  generations_this_week: number;
  scheduled_count: number;
  published_count: number;
  failed_count: number;
  avg_generation_seconds: number;
  tokens_remaining: number;
  tokens_total: number;
  recent_jobs: {
    id: string;
    status: string;
    prompt: string;
    image_url?: string | null;
    created_at?: string | null;
    finished_at?: string | null;
    channels: string[];
    campaign_name?: string | null;
  }[];
  recent_schedules: {
    id: string;
    status: string;
    image_url?: string | null;
    caption: string;
    platforms: string[];
    scheduled_at?: string | null;
    published_at?: string | null;
  }[];
}

export async function apiGetDashboardMetrics(): Promise<DashboardMetrics> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(`${getBaseUrl()}/api/v1/metrics`, {
    headers,
  });
  if (!response.ok) {
    throw new ApiError(`Failed to fetch metrics (${response.status})`, response.status);
  }
  return response.json();
}

export async function billingRequest<T>(path = "", payload?: object): Promise<T> {
  const response = await fetch(getBaseUrl() + "/api/v1/billing" + path, {
    method: payload ? "POST" : "GET",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === "string" ? data.detail : "Could not load billing details.");
  }
  return response.json();
}


export async function apiSendApprovalEmail(jobIds: string[], sharedImageIndex?: number, sharedCaptionTone?: import("./approvalCaption").CaptionTone, recipients?: string[]): Promise<{ status: "sent" | "partial"; recipient: string; recipients?: string[]; failed?: { recipient: string; message: string }[]; draft_count: number }> {
  const response = await fetch(`${getBaseUrl()}/api/v1/approval-email`, {
    method: "POST", headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ job_ids: jobIds, ...(recipients ? { recipients } : {}), ...(sharedImageIndex !== undefined ? { shared_image_index: sharedImageIndex } : {}), ...(sharedCaptionTone !== undefined ? { shared_caption_tone: sharedCaptionTone } : {}) }),
  });
  if (!response.ok) {
    let message = "Could not send the approval email.";
    try { const data = await response.json(); if (typeof data.detail === "string") message = data.detail; } catch {}
    throw new ApiError(message, response.status);
  }
  return response.json();
}

export type EmailDecision = "pending" | "approved" | "changes_requested";
export interface EmailReviewStatus { recipient: string; created_at: number; decision: EmailDecision; }
export interface GuestEmailReview { drafts: { platform: string; image_url: string; caption: string; hashtags: string }[]; decision: EmailDecision; }
export async function apiEmailReviewStatus(jobId: string): Promise<EmailReviewStatus[]> {
  const response = await fetch(`${getBaseUrl()}/api/v1/approval-email/status/${encodeURIComponent(jobId)}`, { headers: getAuthHeaders(), cache: "no-store" });
  if (!response.ok) throw new Error("Could not load review status.");
  return response.json();
}
export async function apiGuestEmailReview(token: string, decision?: "approved" | "changes_requested"): Promise<GuestEmailReview> {
  const response = await fetch(`${getBaseUrl()}/api/v1/approval-email/review${decision ? "/decision" : ""}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ token, ...(decision ? { decision } : {}) }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === "string" ? data.detail : "Review is temporarily unavailable.");
  }
  return response.json();
}
