"use strict";
/* ai-switcher — a personal, bring-your-own-key, multi-model chat app.
   Static site (GitHub Pages friendly). API keys live ONLY in this browser's
   localStorage and are sent only to the provider the user selected.
   No key is ever hard-coded here or committed to the repository. */

const PROVIDERS = {
  openrouter: {
    label: "OpenRouter", badge: "many free models",
    baseUrl: "https://openrouter.ai/api/v1",
    keyStorage: "tm_key_openrouter", keyHint: "sk-or-v1-…",
    getKeyUrl: "https://openrouter.ai/keys", getKeyHost: "openrouter.ai/keys",
    extraHeaders: () => ({ "HTTP-Referer": location.origin, "X-Title": "ai-switcher" }),
  },
  groq: {
    label: "Groq", badge: "fast & free",
    baseUrl: "https://api.groq.com/openai/v1",
    keyStorage: "tm_key_groq", keyHint: "gsk_…",
    getKeyUrl: "https://console.groq.com/keys", getKeyHost: "console.groq.com/keys",
  },
  openai: {
    label: "OpenAI", badge: "GPT models",
    baseUrl: "https://api.openai.com/v1",
    keyStorage: "tm_key_openai", keyHint: "sk-…",
    getKeyUrl: "https://platform.openai.com/api-keys", getKeyHost: "platform.openai.com/api-keys",
    maxTokensParam: "max_completion_tokens",
    modelFilter: /^(gpt-|o\d|chatgpt)/i,
  },
  anthropic: {
    label: "Anthropic", badge: "Claude models",
    baseUrl: "https://api.anthropic.com/v1",
    keyStorage: "tm_key_anthropic", keyHint: "sk-ant-…",
    getKeyUrl: "https://console.anthropic.com/settings/keys", getKeyHost: "console.anthropic.com",
    extraHeaders: () => ({ "anthropic-dangerous-direct-browser-access": "true" }),
    discoveryHeaders: (key) => ({
      "x-api-key": key, "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    }),
    modelFilter: /^claude/i,
  },
  google: {
    label: "Google Gemini", badge: "free tier",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    keyStorage: "tm_key_google", keyHint: "AIza…",
    getKeyUrl: "https://aistudio.google.com/apikey", getKeyHost: "aistudio.google.com/apikey",
    modelFilter: /^(gemini|gemma)/i,
  },
  xai: {
    label: "xAI", badge: "Grok models",
    baseUrl: "https://api.x.ai/v1",
    keyStorage: "tm_key_xai", keyHint: "xai-…",
    getKeyUrl: "https://console.x.ai", getKeyHost: "console.x.ai",
    modelFilter: /^grok/i,
  },
  deepseek: {
    label: "DeepSeek", badge: "cheap & strong",
    baseUrl: "https://api.deepseek.com",
    keyStorage: "tm_key_deepseek", keyHint: "sk-…",
    getKeyUrl: "https://platform.deepseek.com/api_keys", getKeyHost: "platform.deepseek.com",
  },
  mistral: {
    label: "Mistral", badge: "free tier",
    baseUrl: "https://api.mistral.ai/v1",
    keyStorage: "tm_key_mistral", keyHint: "…",
    getKeyUrl: "https://console.mistral.ai/api-keys", getKeyHost: "console.mistral.ai",
  },
  cerebras: {
    label: "Cerebras", badge: "very fast, free tier",
    baseUrl: "https://api.cerebras.ai/v1",
    keyStorage: "tm_key_cerebras", keyHint: "csk-…",
    getKeyUrl: "https://cloud.cerebras.ai", getKeyHost: "cloud.cerebras.ai",
  },
  together: {
    label: "Together AI", badge: "open models",
    baseUrl: "https://api.together.xyz/v1",
    keyStorage: "tm_key_together", keyHint: "…",
    getKeyUrl: "https://api.together.ai/settings/api-keys", getKeyHost: "api.together.ai",
  },
  huggingface: {
    label: "Hugging Face", badge: "open models",
    baseUrl: "https://router.huggingface.co/v1",
    keyStorage: "tm_key_huggingface", keyHint: "hf_…",
    getKeyUrl: "https://huggingface.co/settings/tokens", getKeyHost: "huggingface.co/settings/tokens",
  },
  perplexity: {
    label: "Perplexity", badge: "search answers",
    baseUrl: "https://api.perplexity.ai",
    keyStorage: "tm_key_perplexity", keyHint: "pplx-…",
    getKeyUrl: "https://www.perplexity.ai/settings/api", getKeyHost: "perplexity.ai/settings/api",
    noDiscovery: true,
  },
  cohere: {
    label: "Cohere", badge: "Command models",
    baseUrl: "https://api.cohere.com/compatibility/v1",
    keyStorage: "tm_key_cohere", keyHint: "…",
    getKeyUrl: "https://dashboard.cohere.com/api-keys", getKeyHost: "dashboard.cohere.com",
    modelFilter: /^command/i,
  },
};

/* Fallback catalogs, used until (or unless) live discovery succeeds.
   Live discovery runs on load, so retired model IDs heal themselves. */
const FALLBACK_MODELS = {
  openrouter: [
    { id: "openrouter/free", name: "OpenRouter Free Router" },
    { id: "deepseek/deepseek-r1:free", name: "DeepSeek R1 (free)" },
    { id: "qwen/qwen3-coder:free", name: "Qwen3 Coder (free)" },
    { id: "meta-llama/llama-3.3-70b-instruct:free", name: "Llama 3.3 70B (free)" },
    { id: "google/gemini-2.0-flash-exp:free", name: "Gemini 2.0 Flash (free)" },
    { id: "mistralai/mistral-small-3.1-24b-instruct:free", name: "Mistral Small 3.1 (free)" },
  ],
  groq: [
    { id: "openai/gpt-oss-120b", name: "GPT-OSS 120B" },
    { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B" },
    { id: "openai/gpt-oss-20b", name: "GPT-OSS 20B" },
    { id: "qwen/qwen3-32b", name: "Qwen3 32B" },
    { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B Instant" },
  ],
  openai: [
    { id: "gpt-5", name: "GPT-5" },
    { id: "gpt-5-mini", name: "GPT-5 Mini" },
    { id: "gpt-4o", name: "GPT-4o" },
    { id: "gpt-4o-mini", name: "GPT-4o Mini" },
  ],
  anthropic: [
    { id: "claude-sonnet-4-5", name: "Claude Sonnet 4.5" },
    { id: "claude-opus-4-1", name: "Claude Opus 4.1" },
    { id: "claude-haiku-4-5", name: "Claude Haiku 4.5" },
  ],
  google: [
    { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro" },
    { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash" },
    { id: "gemini-2.5-flash-lite", name: "Gemini 2.5 Flash-Lite" },
  ],
  xai: [
    { id: "grok-4", name: "Grok 4" },
    { id: "grok-4-fast-reasoning", name: "Grok 4 Fast" },
    { id: "grok-3-mini", name: "Grok 3 Mini" },
  ],
  deepseek: [
    { id: "deepseek-chat", name: "DeepSeek Chat (V3)" },
    { id: "deepseek-reasoner", name: "DeepSeek Reasoner (R1)" },
  ],
  mistral: [
    { id: "mistral-large-latest", name: "Mistral Large" },
    { id: "mistral-medium-latest", name: "Mistral Medium" },
    { id: "mistral-small-latest", name: "Mistral Small" },
    { id: "codestral-latest", name: "Codestral" },
  ],
  cerebras: [
    { id: "gpt-oss-120b", name: "GPT-OSS 120B" },
    { id: "llama-3.3-70b", name: "Llama 3.3 70B" },
    { id: "qwen-3-32b", name: "Qwen3 32B" },
  ],
  together: [
    { id: "deepseek-ai/DeepSeek-R1", name: "DeepSeek R1" },
    { id: "meta-llama/Llama-3.3-70B-Instruct-Turbo", name: "Llama 3.3 70B Turbo" },
    { id: "Qwen/Qwen3-Coder-480B-A35B-Instruct-FP8", name: "Qwen3 Coder 480B" },
  ],
  huggingface: [
    { id: "deepseek-ai/DeepSeek-R1", name: "DeepSeek R1" },
    { id: "meta-llama/Llama-3.3-70B-Instruct", name: "Llama 3.3 70B" },
    { id: "Qwen/Qwen3-Coder-480B-A35B-Instruct", name: "Qwen3 Coder 480B" },
  ],
  perplexity: [
    { id: "sonar-pro", name: "Sonar Pro (search)" },
    { id: "sonar", name: "Sonar (search)" },
    { id: "sonar-reasoning-pro", name: "Sonar Reasoning Pro" },
    { id: "sonar-deep-research", name: "Sonar Deep Research" },
  ],
  cohere: [
    { id: "command-a-03-2025", name: "Command A" },
    { id: "command-r-plus-08-2024", name: "Command R+" },
    { id: "command-r-08-2024", name: "Command R" },
  ],
};

/* Rough quality ranking for Auto mode. Higher = preferred.
   Matched against the model id/name; context length breaks ties. */
const QUALITY_HINTS = [
  [/claude.*opus/i, 97],
  [/gpt-5(?!.*(mini|nano|chat))/i, 96],
  [/gemini.*(2\.5|3).*pro/i, 95],
  [/grok-4(?!.*fast)/i, 94],
  [/claude.*sonnet/i, 93],
  [/o3|o4-mini/i, 92],
  [/deepseek.*r1|deepseek.*v3|deepseek-chat|deepseek-reasoner/i, 90],
  [/sonar.*(deep|reasoning)/i, 89],
  [/qwen3.*(coder|max|235b|480b)/i, 88],
  [/gpt-oss-120b/i, 86],
  [/llama-?4|llama-3\.3-70b/i, 84],
  [/kimi|moonshot/i, 82],
  [/gemini.*(pro|flash)/i, 80],
  [/gpt-4o(?!.*mini)/i, 80],
  [/sonar/i, 79],
  [/qwen/i, 78],
  [/glm/i, 76],
  [/command-a/i, 75],
  [/mistral.*(large|medium|small)/i, 72],
  [/gpt-oss-20b/i, 70],
  [/llama.*70b/i, 68],
  [/deepseek/i, 66],
  [/8b|7b|mini|nano|lite|instant|haiku/i, 30],
];
const NON_CHAT = /whisper|tts|speech|guard|embed|moderation|rerank|image|audio|vision-only|realtime|transcribe|dall-e|imagen|veo|ocr|voxtral|lyria|computer-use/i;

const $ = (id) => document.getElementById(id);
const els = {
  sidebar: $("sidebar"), backdrop: $("sidebar-backdrop"),
  chatList: $("chat-list"), modelSelect: $("model-select"),
  scrollArea: $("scroll-area"), emptyState: $("empty-state"),
  messages: $("messages"), composer: $("composer"), input: $("input"),
  sendBtn: $("send-btn"), stopBtn: $("stop-btn"), statusLine: $("status-line"),
  settingsBackdrop: $("settings-backdrop"), toast: $("toast"),
  setupKeysBtn: $("setup-keys-btn"),
};

let catalog = structuredClone(FALLBACK_MODELS);
let providerStatus = {}; // provider -> { state: "ok"|"bad"|"unknown"|"saved", detail: string } // { provider: [{id,name,context}] }
let chats = loadJSON("tm_chats", []);
let activeChatId = localStorage.getItem("tm_active_chat") || null;
let selectedModel = localStorage.getItem("tm_model") || "auto"; // "auto" | "provider:modelId"
let abortController = null;
let generating = false;

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function getKey(provider) { return (localStorage.getItem(PROVIDERS[provider].keyStorage) || "").trim(); }
function hasAnyKey() { return Object.keys(PROVIDERS).some((p) => getKey(p)); }
function activeChat() { return chats.find((c) => c.id === activeChatId) || null; }
function saveChats() {
  localStorage.setItem("tm_chats", JSON.stringify(chats.slice(0, 100)));
  if (activeChatId) localStorage.setItem("tm_active_chat", activeChatId);
}
function toast(text, ms = 4200) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { els.toast.hidden = true; }, ms);
}
function setStatus(text) { els.statusLine.textContent = text || ""; }

/* ---------------- Model catalog & Auto ranking ---------------- */
function scoreModel(model) {
  const hay = `${model.id} ${model.name || ""}`;
  let score = 50;
  for (const [re, pts] of QUALITY_HINTS) if (re.test(hay)) { score = Math.max(score, pts); }
  if (/free router|openrouter\/free/i.test(hay)) score = 60; // reliable, unknown quality
  const ctx = model.context || 0;
  score += Math.min(8, ctx / 32768); // up to +8 for very long context
  return score;
}
function rankedModels(provider) {
  return [...(catalog[provider] || [])]
    .filter((m) => !NON_CHAT.test(m.id))
    .sort((a, b) => scoreModel(b) - scoreModel(a));
}
/* Ordered candidates for Auto: best-first across providers that have a key,
   interleaved so a provider-wide outage/rate-limit still leaves options. */
function autoCandidates() {
  const perProvider = Object.keys(PROVIDERS)
    .filter((p) => getKey(p))
    .map((p) => rankedModels(p).map((m) => ({ provider: p, ...m })));
  const merged = perProvider.flat().sort((a, b) => scoreModel(b) - scoreModel(a));
  // Keep the very best first, then alternate providers for resilience.
  const out = [];
  const pools = perProvider.map((list) => [...list]);
  if (merged.length) {
    out.push(merged[0]);
    pools.forEach((pool) => {
      const i = pool.findIndex((m) => m.provider === merged[0].provider && m.id === merged[0].id);
      if (i >= 0) pool.splice(i, 1);
    });
  }
  let added = true;
  while (added && out.length < 10) {
    added = false;
    for (const pool of pools) {
      if (pool.length && out.length < 10) { out.push(pool.shift()); added = true; }
    }
  }
  return out;
}


/* ---------------- Key status & credits ----------------
   Only some providers expose a balance API: OpenRouter and DeepSeek do.
   For the rest we can still verify the key works (via their model list),
   but the remaining credit isn't available to apps — it lives in their
   dashboards. Perplexity can't even be verified without sending a message. */
async function fetchBalance(providerId) {
  const key = getKey(providerId);
  if (!key) return null;
  try {
    if (providerId === "openrouter") {
      const res = await fetch(`${PROVIDERS.openrouter.baseUrl}/auth/key`, {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (res.status === 401 || res.status === 403) return { state: "bad", detail: "key rejected" };
      if (!res.ok) return null;
      const d = (await res.json()).data || {};
      if (d.limit_remaining != null) {
        return { state: "ok", detail: `$${Number(d.limit_remaining).toFixed(2)} credits left` };
      }
      if (d.is_free_tier) return { state: "ok", detail: "free tier" };
      return { state: "ok", detail: `$${Number(d.usage || 0).toFixed(2)} used so far` };
    }
    if (providerId === "deepseek") {
      const res = await fetch("https://api.deepseek.com/user/balance", {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (res.status === 401 || res.status === 403) return { state: "bad", detail: "key rejected" };
      if (!res.ok) return null;
      const data = await res.json();
      const info = (data.balance_infos || [])[0];
      if (!info) return null;
      const symbol = info.currency === "CNY" ? "¥" : "$";
      return {
        state: data.is_available ? "ok" : "bad",
        detail: `${symbol}${Number(info.total_balance).toFixed(2)} credits left`,
      };
    }
  } catch { /* network error: leave status as-is */ }
  return null;
}
async function refreshBalances() {
  for (const providerId of ["openrouter", "deepseek"]) {
    if (!getKey(providerId)) continue;
    const balance = await fetchBalance(providerId);
    if (balance) providerStatus[providerId] = balance;
  }
  renderKeyStatuses();
  renderModelPicker();
}
function statusText(providerId) {
  if (!getKey(providerId)) return { cls: "dim", text: "No key — models unavailable" };
  const st = providerStatus[providerId];
  if (!st) return { cls: "dim", text: "Key saved — checking…" };
  if (st.state === "ok") return { cls: "ok", text: `✓ Usable${st.detail ? ` · ${st.detail}` : ""}` };
  if (st.state === "bad") return { cls: "bad", text: `✗ ${st.detail || "Key rejected — check it in the provider console"}` };
  if (st.state === "saved") return { cls: "dim", text: "Key saved — can't verify without sending a message" };
  return { cls: "dim", text: "Key saved — couldn't verify right now" };
}
function renderKeyStatuses() {
  for (const providerId of Object.keys(PROVIDERS)) {
    const el = $(`status-${providerId}`);
    if (!el) continue;
    const { cls, text } = statusText(providerId);
    el.className = `key-status ${cls}`;
    el.textContent = text;
  }
}

async function discoverModels() {
  // OpenRouter: public catalog, keep free text models.
  try {
    const res = await fetch(`${PROVIDERS.openrouter.baseUrl}/models`);
    if (res.ok) {
      const data = await res.json();
      const free = (data.data || [])
        .filter((m) => {
          const p = m.pricing || {};
          const zero = Number(p.prompt || 0) === 0 && Number(p.completion || 0) === 0;
          const modality = m.architecture?.modality || "text->text";
          return (zero || m.id.endsWith(":free")) && modality.includes("text") && !NON_CHAT.test(m.id);
        })
        .map((m) => ({ id: m.id, name: m.name || m.id, context: m.context_length || 0 }));
      if (free.length) {
        catalog.openrouter = [{ id: "openrouter/free", name: "OpenRouter Free Router" }, ...free];
      }
    }
  } catch { /* keep fallback catalog */ }

  // Every other provider: live catalog with the user's key (OpenAI-style
  // /models). Failures keep the fallback catalog for that provider.
  if (getKey("openrouter")) {
    const balance = await fetchBalance("openrouter");
    if (balance) providerStatus.openrouter = balance;
  }
  await Promise.all(Object.keys(PROVIDERS)
    .filter((p) => p !== "openrouter" && !PROVIDERS[p].noDiscovery && getKey(p))
    .map(async (providerId) => {
      const provider = PROVIDERS[providerId];
      const key = getKey(providerId);
      try {
        const res = await fetch(`${provider.baseUrl}/models`, {
          headers: provider.discoveryHeaders
            ? provider.discoveryHeaders(key)
            : { Authorization: `Bearer ${key}`, ...(provider.extraHeaders ? provider.extraHeaders() : {}) },
        });
        if (res.status === 401 || res.status === 403) {
          providerStatus[providerId] = { state: "bad", detail: "key rejected" };
          return;
        }
        if (!res.ok) {
          providerStatus[providerId] = { state: "unknown" };
          return;
        }
        providerStatus[providerId] = { state: "ok", detail: "balance not shown by this provider" };
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.data || data.models || []);
        const models = list
          .map((m) => ({
            raw: m,
            id: String(m.id || m.name || "").replace(/^models\//, ""),
            name: m.display_name || m.displayName || null,
            context: m.context_length || m.context_window || m.max_model_len || m.inputTokenLimit || 0,
          }))
          .filter((m) => m.id && !NON_CHAT.test(m.id))
          .filter((m) => m.raw.active !== false)
          .filter((m) => !m.raw.type || m.raw.type === "chat")
          .filter((m) => !provider.modelFilter || provider.modelFilter.test(m.id))
          .map((m) => ({ id: m.id, name: m.name || prettifyModelName(m.id), context: m.context }));
        if (models.length) catalog[providerId] = models;
      } catch {
        providerStatus[providerId] = { state: "unknown" };
      }
    }));
  if (getKey("perplexity")) providerStatus.perplexity = { state: "saved" };
  if (getKey("deepseek")) {
    const balance = await fetchBalance("deepseek");
    if (balance) providerStatus.deepseek = balance;
  }
  renderKeyStatuses();
  renderModelPicker();
}
function prettifyModelName(id) {
  return id.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function renderModelPicker() {
  const sel = els.modelSelect;
  const previous = selectedModel;
  sel.innerHTML = "";

  const auto = document.createElement("option");
  auto.value = "auto";
  const best = autoCandidates()[0];
  auto.textContent = best
    ? `✦ Auto — best available (${best.name})`
    : "✦ Auto — best available";
  sel.appendChild(auto);

  for (const provider of Object.keys(PROVIDERS)) {
    const group = document.createElement("optgroup");
    const st = providerStatus[provider];
    group.label = !getKey(provider)
      ? `${PROVIDERS[provider].label} (add key in Settings)`
      : st?.state === "bad"
        ? `${PROVIDERS[provider].label} (key rejected)`
        : st?.detail && /credits left|free tier/.test(st.detail)
          ? `${PROVIDERS[provider].label} ✓ ${st.detail}`
          : `${PROVIDERS[provider].label} ✓`;
    for (const model of rankedModels(provider).slice(0, 30)) {
      const opt = document.createElement("option");
      opt.value = `${provider}:${model.id}`;
      opt.textContent = model.name;
      group.appendChild(opt);
    }
    sel.appendChild(group);
  }
  sel.value = [...sel.options].some((o) => o.value === previous) ? previous : "auto";
  selectedModel = sel.value;
  localStorage.setItem("tm_model", selectedModel);
}

/* ---------------- Rendering chats & messages ---------------- */
function renderChatList() {
  els.chatList.innerHTML = "";
  for (const chat of chats) {
    const item = document.createElement("div");
    item.className = "chat-item" + (chat.id === activeChatId ? " active" : "");
    item.tabIndex = 0;
    const title = document.createElement("span");
    title.className = "title";
    title.textContent = chat.title || "New chat";
    const del = document.createElement("button");
    del.className = "delete-chat";
    del.type = "button";
    del.setAttribute("aria-label", "Delete chat");
    del.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2m1 0-1 14H8L7 6"/></svg>';
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      chats = chats.filter((c) => c.id !== chat.id);
      if (activeChatId === chat.id) activeChatId = chats[0]?.id || null;
      saveChats(); renderChatList(); renderMessages();
    });
    item.append(title, del);
    item.addEventListener("click", () => {
      activeChatId = chat.id; saveChats(); renderChatList(); renderMessages(); closeSidebar();
    });
    item.addEventListener("keydown", (e) => { if (e.key === "Enter") item.click(); });
    els.chatList.appendChild(item);
  }
}

function escapeHTML(s) {
  return s.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
/* Small, safe markdown-lite renderer (input is escaped first). */
function renderMarkdown(text) {
  const blocks = [];
  let src = escapeHTML(text).replace(/```(\w*)\n?([\s\S]*?)(?:```|$)/g, (_, lang, code) => {
    blocks.push(
      `<div class="code-block"><div class="code-head"><span>${lang || "code"}</span>` +
      `<button type="button" class="copy-code">Copy</button></div>` +
      `<pre><code>${code.replace(/\n$/, "")}</code></pre></div>`
    );
    return `\u0000${blocks.length - 1}\u0000`;
  });
  const inline = (s) => s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  const html = [];
  let list = null;
  const closeList = () => { if (list) { html.push(`</${list}>`); list = null; } };
  for (const rawLine of src.split("\n")) {
    const line = rawLine.trimEnd();
    const ph = line.trim().match(/^\u0000(\d+)\u0000$/);
    if (ph) { closeList(); html.push(blocks[Number(ph[1])]); continue; }
    const heading = line.match(/^(#{1,4})\s+(.*)/);
    const bullet = line.match(/^\s*[-*]\s+(.*)/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)/);
    const quote = line.match(/^&gt;\s?(.*)/);
    if (heading) {
      closeList();
      const level = Math.min(4, heading[1].length + 1);
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";
      if (list !== type) { closeList(); html.push(`<${type}>`); list = type; }
      html.push(`<li>${inline((bullet || numbered)[1])}</li>`);
    } else if (quote) {
      closeList(); html.push(`<blockquote>${inline(quote[1])}</blockquote>`);
    } else if (line.trim() === "") {
      closeList();
    } else {
      closeList(); html.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return html.join("");
}

function messageElement(msg) {
  const wrap = document.createElement("div");
  wrap.className = `msg ${msg.role}${msg.error ? " error" : ""}`;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (msg.role === "assistant" && !msg.error) bubble.innerHTML = renderMarkdown(msg.content);
  else bubble.textContent = msg.content;
  wrap.appendChild(bubble);
  if (msg.role === "assistant" && msg.content && !msg.error) {
    const meta = document.createElement("div");
    meta.className = "meta";
    if (msg.modelName) {
      const label = document.createElement("span");
      label.textContent = msg.modelName;
      meta.appendChild(label);
    }
    const copy = document.createElement("button");
    copy.type = "button"; copy.textContent = "Copy";
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(msg.content); toast("Copied"); } catch { /* ignore */ }
    });
    meta.appendChild(copy);
    wrap.appendChild(meta);
  }
  return wrap;
}
function renderMessages() {
  const chat = activeChat();
  const has = Boolean(chat && chat.messages.length);
  els.emptyState.hidden = has;
  els.setupKeysBtn.hidden = hasAnyKey();
  els.messages.innerHTML = "";
  if (has) for (const msg of chat.messages) els.messages.appendChild(messageElement(msg));
  scrollToBottom(false);
}
function scrollToBottom(smooth = true) {
  requestAnimationFrame(() => {
    els.scrollArea.scrollTo({
      top: els.scrollArea.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  });
}
els.messages.addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy-code");
  if (!btn) return;
  const code = btn.closest(".code-block")?.querySelector("code")?.textContent || "";
  try { await navigator.clipboard.writeText(code); btn.textContent = "Copied"; }
  catch { /* ignore */ }
  setTimeout(() => { btn.textContent = "Copy"; }, 1600);
});

/* ---------------- Sending ---------------- */
function ensureChat(firstText) {
  let chat = activeChat();
  if (!chat) {
    chat = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: firstText.slice(0, 48) || "New chat",
      messages: [],
      createdAt: Date.now(),
    };
    chats.unshift(chat);
    activeChatId = chat.id;
  }
  return chat;
}

function extractContent(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) =>
      typeof part === "string" ? part : (part?.text || part?.content || "")
    ).join("");
  }
  return "";
}
function providerError(provider, status, payload) {
  const err = payload?.error || payload || {};
  const detail = err.message || err.metadata?.raw || payload?.message || "";
  return Object.assign(
    new Error(`${provider.label}${status ? ` ${status}` : ""}${detail ? `: ${detail}` : ""}`),
    { retryable: status !== 401 && status !== 403, status }
  );
}

async function requestFromProvider(candidate, history, onToken, stream) {
  const provider = PROVIDERS[candidate.provider];
  const key = getKey(candidate.provider);
  if (!key) throw Object.assign(new Error(`No ${provider.label} key saved.`), { retryable: false });

  const systemPrompt = (localStorage.getItem("tm_system_prompt") || "").trim();
  const messages = [
    ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
    ...history,
  ];
  const body = {
    model: candidate.id,
    messages,
    stream,
  };
  // Cap output length: some OpenRouter models otherwise reserve their full
  // context window and fail with a credits/max_tokens error on free keys.
  // (OpenAI's newer models renamed the parameter.)
  body[provider.maxTokensParam || "max_tokens"] = 4096;
  if (candidate.provider === "openrouter") {
    body.provider = { allow_fallbacks: true, sort: "throughput" };
    body.transforms = ["middle-out"];
  }
  const res = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      ...(provider.extraHeaders ? provider.extraHeaders() : {}),
    },
    body: JSON.stringify(body),
    signal: abortController.signal,
  });
  if (!res.ok) {
    let payload = null;
    try { payload = await res.json(); } catch { /* non-JSON error */ }
    throw providerError(provider, res.status, payload);
  }

  if (!stream) {
    const json = await res.json();
    if (json.error) throw providerError(provider, json.error.code, json);
    const full = extractContent(json.choices?.[0]?.message?.content);
    if (!full.trim()) {
      throw Object.assign(new Error("The model returned an empty reply."), { retryable: true });
    }
    onToken(full);
    return full;
  }
  if (!res.body) throw new Error("Streaming is not supported by this browser response.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", full = "", streamError = null;
  const handleLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return; // skips SSE comments/keepalives
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") return;
    let json;
    try { json = JSON.parse(payload); } catch { return; }
    if (json.error) { streamError = providerError(provider, json.error.code, json); return; }
    const choice = json.choices?.[0];
    const delta = extractContent(choice?.delta?.content ?? choice?.message?.content);
    if (delta) { full += delta; onToken(full); }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) handleLine(line);
  }
  if (buffer) handleLine(buffer);
  if (!full.trim() && streamError) throw streamError;
  if (!full.trim()) {
    throw Object.assign(new Error("The model returned an empty reply."), { retryable: true });
  }
  return full;
}

async function streamFromProvider(candidate, history, onToken) {
  try {
    return await requestFromProvider(candidate, history, onToken, true);
  } catch (err) {
    // Some free/upstream models mishandle streaming. If nothing arrived yet,
    // retry the same model once without streaming before giving up on it.
    if (err.name === "AbortError" || err.status === 401 || err.status === 403) throw err;
    return requestFromProvider(candidate, history, onToken, false);
  }
}

async function sendMessage(text) {
  if (generating || !text.trim()) return;
  if (!hasAnyKey()) {
    openSettings();
    toast("Add a provider key first — OpenRouter, Groq and Gemini have free tiers.");
    return;
  }
  const chat = ensureChat(text);
  chat.messages.push({ role: "user", content: text });
  if (chat.messages.filter((m) => m.role === "user").length === 1) {
    chat.title = text.slice(0, 48);
  }
  saveChats(); renderChatList(); renderMessages();

  const history = chat.messages
    .filter((m) => !m.error)
    .slice(-30)
    .map((m) => ({ role: m.role, content: m.content }));

  let candidates;
  if (selectedModel === "auto") {
    candidates = autoCandidates();
  } else {
    const [provider, ...rest] = selectedModel.split(":");
    const id = rest.join(":");
    const known = (catalog[provider] || []).find((m) => m.id === id);
    candidates = [{ provider, id, name: known?.name || id }];
    if (provider === "openrouter" && id !== "openrouter/free" && getKey("openrouter")) {
      candidates.push({ provider: "openrouter", id: "openrouter/free", name: "OpenRouter Free Router" });
    }
    const backup = autoCandidates().find(
      (m) => !(m.provider === provider && m.id === id)
    );
    if (backup) candidates.push(backup);
  }
  if (!candidates.length) {
    chat.messages.push({
      role: "assistant", error: true,
      content: "No usable model found. Check that your API key is saved in Settings.",
    });
    saveChats(); renderMessages();
    return;
  }

  generating = true;
  abortController = new AbortController();
  els.sendBtn.hidden = true;
  els.stopBtn.hidden = false;

  const pending = document.createElement("div");
  pending.className = "msg assistant";
  pending.innerHTML = '<div class="bubble"><span class="typing"><span></span><span></span><span></span></span></div>';
  els.messages.appendChild(pending);
  els.emptyState.hidden = true;
  scrollToBottom();

  let lastError = null;
  let answered = null;
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    let streamed = "";
    setStatus(i === 0
      ? `Asking ${candidate.name}…`
      : `${candidates[i - 1].name} was unavailable — trying ${candidate.name}…`);
    try {
      const full = await streamFromProvider(candidate, history, (partial) => {
        streamed = partial;
        pending.querySelector(".bubble").innerHTML = renderMarkdown(partial);
        scrollToBottom(false);
      });
      answered = { role: "assistant", content: full, modelName: candidate.name };
      if (i > 0) {
        toast(`${candidates[0].name} was unavailable — answered with ${candidate.name}`);
      }
      break;
    } catch (err) {
      lastError = err;
      if (err.name === "AbortError") {
        if (streamed.trim()) {
          answered = { role: "assistant", content: streamed, modelName: candidate.name };
        }
        break;
      }
      // Only fall through to the next model in Auto mode, before any
      // tokens arrived, and only for availability-style failures.
      const canFallback =
        !streamed && err.retryable !== false &&
        err.status !== 401 && err.status !== 403;
      if (!canFallback) break;
    }
  }

  pending.remove();
  generating = false;
  els.sendBtn.hidden = false;
  els.stopBtn.hidden = true;
  setStatus("");
  updateSendButton();

  if (answered) {
    chat.messages.push(answered);
  } else if (lastError?.name !== "AbortError") {
    const hint = lastError?.status === 401 || lastError?.status === 403
      ? " That usually means the saved key is wrong or was revoked — check Settings."
      : lastError?.status === 429
        ? " That's a rate limit; wait a bit or pick another model."
        : "";
    chat.messages.push({
      role: "assistant", error: true,
      content: `Something went wrong: ${lastError?.message || "unknown error"}.${hint}`,
    });
  }
  saveChats(); renderMessages();
  els.input.focus();
  if (answered) refreshBalances();
}

/* ---------------- Composer & UI wiring ---------------- */
function autoResize() {
  els.input.style.height = "auto";
  els.input.style.height = `${Math.min(200, els.input.scrollHeight)}px`;
}
function updateSendButton() {
  els.sendBtn.disabled = generating || !els.input.value.trim();
}
els.input.addEventListener("input", () => { autoResize(); updateSendButton(); });
els.input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    els.composer.requestSubmit();
  }
});
els.composer.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = els.input.value.trim();
  if (!text) return;
  els.input.value = "";
  autoResize(); updateSendButton();
  sendMessage(text);
});
els.stopBtn.addEventListener("click", () => abortController?.abort());
document.querySelectorAll(".suggestion").forEach((btn) => {
  btn.addEventListener("click", () => sendMessage(btn.textContent.trim()));
});
els.modelSelect.addEventListener("change", () => {
  selectedModel = els.modelSelect.value;
  localStorage.setItem("tm_model", selectedModel);
  const [provider] = selectedModel.split(":");
  if (selectedModel !== "auto" && !getKey(provider)) {
    toast(`Add your ${PROVIDERS[provider].label} key in Settings to use that model.`);
    openSettings();
  }
});

function newChat() {
  activeChatId = null;
  localStorage.removeItem("tm_active_chat");
  renderChatList(); renderMessages(); closeSidebar();
  els.input.focus();
}
$("new-chat-btn").addEventListener("click", newChat);

function openSidebar() { els.sidebar.classList.add("open"); els.backdrop.hidden = false; }
function closeSidebar() { els.sidebar.classList.remove("open"); els.backdrop.hidden = true; }
$("open-sidebar-btn").addEventListener("click", openSidebar);
$("close-sidebar-btn").addEventListener("click", closeSidebar);
els.backdrop.addEventListener("click", closeSidebar);

/* ---------------- Settings ---------------- */
function buildSettingsFields() {
  const container = $("provider-fields");
  container.innerHTML = "";
  for (const [providerId, provider] of Object.entries(PROVIDERS)) {
    const field = document.createElement("div");
    field.className = "field";
    field.innerHTML = `
      <label for="${providerId}-key">${provider.label} API key
        <span class="badge">${provider.badge}</span></label>
      <div class="key-row">
        <input id="${providerId}-key" type="password" placeholder="${provider.keyHint}"
               autocomplete="off" spellcheck="false" />
        <button type="button" class="ghost-btn toggle-key" data-target="${providerId}-key">Show</button>
      </div>
      <p class="key-status dim" id="status-${providerId}"></p>
      <p class="hint">Get one at
        <a href="${provider.getKeyUrl}" target="_blank" rel="noopener noreferrer">${provider.getKeyHost}</a>.</p>`;
    container.appendChild(field);
  }
  container.querySelectorAll(".toggle-key").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $(btn.dataset.target);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
    });
  });
}
function openSettings() {
  for (const providerId of Object.keys(PROVIDERS)) {
    $(`${providerId}-key`).value = getKey(providerId);
  }
  $("system-prompt").value = localStorage.getItem("tm_system_prompt") || "";
  $("settings-status").textContent = "";
  renderKeyStatuses();
  els.settingsBackdrop.hidden = false;
}
function closeSettings() { els.settingsBackdrop.hidden = true; }
$("settings-btn").addEventListener("click", openSettings);
$("top-settings-btn").addEventListener("click", openSettings);
els.setupKeysBtn.addEventListener("click", openSettings);
$("close-settings-btn").addEventListener("click", closeSettings);
els.settingsBackdrop.addEventListener("click", (e) => {
  if (e.target === els.settingsBackdrop) closeSettings();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeSettings(); closeSidebar(); }
});
$("save-settings-btn").addEventListener("click", async () => {
  for (const [providerId, provider] of Object.entries(PROVIDERS)) {
    const value = $(`${providerId}-key`).value.trim();
    if (value) localStorage.setItem(provider.keyStorage, value);
    else localStorage.removeItem(provider.keyStorage);
  }
  localStorage.setItem("tm_system_prompt", $("system-prompt").value.trim());
  $("settings-status").textContent = "Saved in this browser. Refreshing the model list…";
  await discoverModels();
  renderMessages();
  $("settings-status").textContent = hasAnyKey()
    ? "Saved. You're ready to chat."
    : "Saved — add at least one key to start chatting.";
  setTimeout(closeSettings, 900);
});
$("clear-keys-btn").addEventListener("click", () => {
  for (const [providerId, provider] of Object.entries(PROVIDERS)) {
    localStorage.removeItem(provider.keyStorage);
    $(`${providerId}-key`).value = "";
  }
  $("settings-status").textContent = "Keys removed from this browser.";
  providerStatus = {};
  renderKeyStatuses(); renderModelPicker(); renderMessages();
});

/* ---------------- Init ---------------- */
if (!activeChat() && chats.length) activeChatId = chats[0].id;
buildSettingsFields();
renderChatList();
renderModelPicker();
renderMessages();
updateSendButton();
discoverModels();
if (!hasAnyKey()) {
  setStatus("Add a provider key in Settings to start — several have free tiers.");
}
