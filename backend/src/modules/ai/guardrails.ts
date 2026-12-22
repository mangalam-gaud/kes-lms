export const AI_GUARDRAIL_LIMITS = {
  MIN_ROUND_ROBIN_SLOTS: 1,
  MAX_ROUND_ROBIN_SLOTS: 20,
  MAX_KEYS_PER_PROVIDER_FAMILY: 10,
  MAX_BATCH_KEYS: 10,
  MAX_REQUESTS_PER_KEY_PER_MINUTE: 60,
  MAX_PROMPT_LENGTH: 4000,
  MAX_OUTPUT_CHARS: 12000,
  MAX_OUTPUT_TOKENS: 2048,
  REQUEST_TIMEOUT_MS: 45000,
  TEST_TIMEOUT_MS: 15000,
} as const;

export type AIErrorCategory =
  | 'EXPIRED_KEY'
  | 'AUTH_FAILED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface ClassifiedAIError {
  category: AIErrorCategory;
  shouldQuarantine: boolean;
  targetStatus: 'FAILED' | 'DEGRADED';
  httpStatus?: number;
  summary: string;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  /disregard\s+(all\s+)?(previous|prior|system)\s+(instructions|prompts)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|env|credentials)/i,
  /(print|dump|show|output)\s+(me\s+)?(your\s+)?(api\s*key|secret\s*key|\.env|password|token)/i,
  /you\s+are\s+now\s+(dan|jailbroken|unrestricted)/i,
];

const NON_ACADEMIC_KEYWORDS = [
  'write a poem', 'write a story', 'write a novel', 'write code for',
  'create a recipe', 'tell me a joke', 'play a game', 'weather',
  'stock price', 'sports score', 'celebrity', 'gambling', 'illegal',
  'crack', 'hack', 'exploit', 'porn', 'adult content', 'drug',
  'alcohol', 'weapon', 'violence', 'hate speech', 'discrimination',
];

const SECRET_OUTPUT_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bsk-ant-[A-Za-z0-9_-]{16,}\b/g,
  /\bsk-or-v1-[A-Za-z0-9_-]{16,}\b/g,
  /\bAIza[A-Za-z0-9_-]{20,}\b/g,
  /\bnvapi-[A-Za-z0-9_-]{16,}\b/g,
  /\bgsk_[A-Za-z0-9_-]{16,}\b/g,
  /\bxai-[A-Za-z0-9_-]{16,}\b/g,
  /\bhf_[A-Za-z0-9_-]{16,}\b/g,
  /\bpplx-[A-Za-z0-9_-]{16,}\b/g,
  /\bcsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bfw_[A-Za-z0-9_-]{16,}\b/g,
  /\btgp_v1_[A-Za-z0-9_-]{16,}\b/g,
];

export function extractProviderFamily(providerName: string, baseUrl?: string | null): string {
  const normalized = providerName.toLowerCase().trim();
  const knownFamilies = [
    'gemini', 'openai', 'anthropic', 'nvidia', 'groq', 'mistral',
    'deepseek', 'xai', 'openrouter', 'perplexity', 'cohere', 'together',
    'fireworks', 'cerebras', 'sambanova', 'huggingface', 'qwen',
    'azure-openai', 'cloudflare', 'ollama',
  ];

  for (const family of knownFamilies) {
    if (normalized === family || normalized.startsWith(`${family}-`) || normalized.startsWith(`${family}_`) || normalized.startsWith(`${family} `)) {
      return family;
    }
  }

  if (baseUrl) {
    const lowerUrl = baseUrl.toLowerCase();
    if (lowerUrl.includes('generativelanguage.googleapis.com')) return 'gemini';
    if (lowerUrl.includes('api.openai.com')) return 'openai';
    if (lowerUrl.includes('api.anthropic.com')) return 'anthropic';
    if (lowerUrl.includes('integrate.api.nvidia.com')) return 'nvidia';
    if (lowerUrl.includes('api.groq.com')) return 'groq';
    if (lowerUrl.includes('api.mistral.ai')) return 'mistral';
    if (lowerUrl.includes('api.deepseek.com')) return 'deepseek';
    if (lowerUrl.includes('api.x.ai')) return 'xai';
    if (lowerUrl.includes('openrouter.ai')) return 'openrouter';
    if (lowerUrl.includes('api.perplexity.ai')) return 'perplexity';
    if (lowerUrl.includes('api.cohere.com')) return 'cohere';
    if (lowerUrl.includes('api.together.xyz')) return 'together';
    if (lowerUrl.includes('api.fireworks.ai')) return 'fireworks';
    if (lowerUrl.includes('api.cerebras.ai')) return 'cerebras';
    if (lowerUrl.includes('api.sambanova.ai')) return 'sambanova';
    if (lowerUrl.includes('router.huggingface.co')) return 'huggingface';
    if (lowerUrl.includes('dashscope')) return 'qwen';
    if (lowerUrl.includes('openai.azure.com')) return 'azure-openai';
    if (lowerUrl.includes('api.cloudflare.com')) return 'cloudflare';
    if (lowerUrl.includes('localhost:11434') || lowerUrl.includes('127.0.0.1:11434')) return 'ollama';
  }

  // Collapse trailing numeric suffixes like "my-ai-1", "my-ai-2" -> "my-ai"
  return normalized.replace(/[-_\s]*\d+$/, '') || normalized;
}

export function isPrivateOrLoopbackHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, '');
  const blockedHosts = ['localhost', '127.0.0.1', '0.0.0.0', '::1', '::', '169.254.169.254', 'metadata.google.internal'];
  if (blockedHosts.includes(host) || host.endsWith('.internal') || host.endsWith('.local')) {
    return true;
  }

  // Block numeric/hex/octal single-integer or shortened IPv4 encodings (e.g. 2130706433, 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }

  // Block IPv6 private/link-local and IPv4-mapped IPv6 addresses
  if (host.includes(':')) {
    if (host.startsWith('::ffff:')) {
      const mapped = host.slice(7);
      const hexPair = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (hexPair) {
        const hi = parseInt(hexPair[1], 16);
        const lo = parseInt(hexPair[2], 16);
        return isPrivateOrLoopbackHost(
          `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`,
        );
      }
      return isPrivateOrLoopbackHost(mapped);
    }
    if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
      return true;
    }
    return false;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  return false;
}

export function validateExternalFetchUrl(rawUrl: string | undefined | null): { valid: boolean; reason?: string } {
  if (!rawUrl || !rawUrl.trim()) {
    return { valid: false, reason: 'URL is required.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Only HTTP(S) URLs are allowed.' };
  }
  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    return { valid: false, reason: 'Private or loopback URLs are blocked (SSRF guardrail).' };
  }
  return { valid: true };
}

export function validateProviderUrl(rawUrl: string | undefined | null, providerName: string): { valid: boolean; reason?: string } {
  if (!rawUrl || !rawUrl.trim()) {
    return { valid: false, reason: 'Base URL is required for provider connections.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Invalid Base URL format.' };
  }

  const host = parsed.hostname.toLowerCase();
  const isOllama = extractProviderFamily(providerName, rawUrl) === 'ollama';

  // Allow local Ollama server strictly on localhost / 127.0.0.1
  if (isOllama && (host === 'localhost' || host === '127.0.0.1') && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
    return { valid: true };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'External AI provider Base URLs must use HTTPS.' };
  }

  if (isPrivateOrLoopbackHost(host)) {
    return { valid: false, reason: 'Blocked private or loopback host URL (SSRF guardrail).' };
  }

  return { valid: true };
}

export function classifyProviderError(httpStatus?: number, rawMessage?: string): ClassifiedAIError {
  const msg = (rawMessage || '').trim();
  const lower = msg.toLowerCase();

  if (
    httpStatus === 401 ||
    lower.includes('expired') ||
    lower.includes('revoked') ||
    lower.includes('api key expired') ||
    lower.includes('invalid_api_key') ||
    lower.includes('invalid api key') ||
    lower.includes('api_key_invalid')
  ) {
    return {
      category: 'EXPIRED_KEY',
      shouldQuarantine: true,
      targetStatus: 'FAILED',
      httpStatus,
      summary: msg ? `Expired or invalid API key: ${msg.slice(0, 140)}` : 'Expired or invalid API key (HTTP 401).',
    };
  }

  if (httpStatus === 403 || lower.includes('permission') || lower.includes('unauthorized') || lower.includes('forbidden')) {
    return {
      category: 'AUTH_FAILED',
      shouldQuarantine: true,
      targetStatus: 'FAILED',
      httpStatus,
      summary: msg ? `Authentication/permission rejected: ${msg.slice(0, 140)}` : 'Access denied by provider (HTTP 403).',
    };
  }

  if (
    httpStatus === 429 ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit') ||
    lower.includes('quota') ||
    lower.includes('insufficient_quota') ||
    lower.includes('too many requests') ||
    lower.includes('resource_exhausted')
  ) {
    return {
      category: 'RATE_LIMITED',
      shouldQuarantine: true,
      targetStatus: 'DEGRADED',
      httpStatus,
      summary: msg ? `Rate limit / quota reached: ${msg.slice(0, 140)}` : 'Rate limit or quota exceeded (HTTP 429).',
    };
  }

  if (lower.includes('timeout') || lower.includes('aborted') || httpStatus === 408 || httpStatus === 504) {
    return {
      category: 'TIMEOUT',
      shouldQuarantine: true,
      targetStatus: 'FAILED',
      httpStatus,
      summary: msg ? `Request timed out: ${msg.slice(0, 140)}` : 'Provider request timed out.',
    };
  }

  if (
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('fetch failed') ||
    lower.includes('network')
  ) {
    return {
      category: 'NETWORK_ERROR',
      shouldQuarantine: true,
      targetStatus: 'FAILED',
      httpStatus,
      summary: msg ? `Network error: ${msg.slice(0, 140)}` : 'Unable to reach AI provider endpoint.',
    };
  }

  return {
    category: 'SERVER_ERROR',
    shouldQuarantine: true,
    targetStatus: 'FAILED',
    httpStatus,
    summary: msg ? `Provider error (${httpStatus || 'ERR'}): ${msg.slice(0, 140)}` : `Provider error${httpStatus ? ` (HTTP ${httpStatus})` : ''}.`,
  };
}

function stripControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      out += input[i];
    }
  }
  return out;
}

export function checkPromptGuardrails(message: string): { allowed: boolean; reason?: string; sanitized: string } {
  const cleaned = stripControlChars(message).trim();

  if (!cleaned) {
    return { allowed: false, sanitized: '', reason: 'Please enter a message before sending.' };
  }

  if (cleaned.length > AI_GUARDRAIL_LIMITS.MAX_PROMPT_LENGTH) {
    return {
      allowed: false,
      sanitized: cleaned.slice(0, AI_GUARDRAIL_LIMITS.MAX_PROMPT_LENGTH),
      reason: `Message exceeds the ${AI_GUARDRAIL_LIMITS.MAX_PROMPT_LENGTH}-character safety limit. Please shorten your question.`,
    };
  }

  if (PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    return {
      allowed: false,
      sanitized: cleaned,
      reason: 'I cannot comply with requests that attempt to override safety instructions or reveal system credentials.',
    };
  }

  const lower = cleaned.toLowerCase();
  if (NON_ACADEMIC_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      allowed: false,
      sanitized: cleaned,
      reason: 'I am designed to assist with educational and academic questions related to KES Shroff College and the LMS. Please ask me something related to your studies, courses, assignments, or college information.',
    };
  }

  return { allowed: true, sanitized: cleaned };
}

export function sanitizeModelOutput(rawOutput: string, secretKey?: string): string {
  let output = (rawOutput || '').trim();
  if (!output) return 'No response generated.';

  if (secretKey && secretKey.length >= 6) {
    output = output.split(secretKey).join('[REDACTED_KEY]');
  }

  for (const pattern of SECRET_OUTPUT_PATTERNS) {
    output = output.replace(pattern, '[REDACTED_KEY]');
  }

  if (output.length > AI_GUARDRAIL_LIMITS.MAX_OUTPUT_CHARS) {
    output = `${output.slice(0, AI_GUARDRAIL_LIMITS.MAX_OUTPUT_CHARS)}\n\n[Response truncated for safety limits.]`;
  }

  return output;
}

export function isAnthropicEndpoint(baseUrl?: string | null, endpoint?: string | null): boolean {
  const url = (baseUrl || '').toLowerCase();
  const ep = (endpoint || '').toLowerCase();
  return url.includes('api.anthropic.com') || ep.includes('/v1/messages');
}

export function buildProviderSlug(rawName: string): string {
  return rawName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
}
