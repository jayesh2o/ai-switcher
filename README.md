# ai-switcher

A personal, ChatGPT-style multi-model chat web app. Dark theme, works on
desktop and mobile, and is a plain static site — no build step, so it can be
hosted on GitHub Pages as-is.

## Features

- **Model dropdown** — switch between models from different providers.
- **Auto mode** — automatically picks the best available model from the
  providers you've added keys for, and falls back to the next-best model if
  one is rate-limited or unavailable.
- **Live model discovery** — the model list is fetched from each provider on
  load, so retired model IDs don't break the app.
- Streaming responses, markdown + code blocks with copy buttons, chat
  history saved in your browser, stop button, mobile sidebar drawer.

## API keys (bring your own)

This app never contains API keys. You paste your own keys into the app's
**Settings** screen; they're stored only in that browser's `localStorage`
and sent only directly to the provider you choose. Add them once per device.

Supported providers (add any one key, or several — Auto picks the best
model across all of them): OpenRouter, Groq, OpenAI, Anthropic (Claude),
Google Gemini, xAI (Grok), DeepSeek, Mistral, Cerebras, Together AI,
Hugging Face, Perplexity, and Cohere. The Settings screen links to where
each key is created. OpenRouter, Groq, Gemini, Mistral, and Cerebras have
free tiers.

Never commit a key to this repo, and never share one in chat. If a key is
ever exposed, revoke it in the provider's console and create a new one.

## Deploying on GitHub Pages

1. Repo **Settings → Pages**.
2. Under "Build and deployment", choose **Deploy from a branch**, branch
   `main`, folder `/ (root)`, and save.
3. Your site will be at `https://<username>.github.io/ai-switcher/`.

Notes:

- GitHub Pages from a **private** repo requires a paid plan (Pro/Team/
  Enterprise), and the published site itself is still publicly reachable —
  private repo ≠ private website. That's fine here because the site contains
  no keys or personal data; your keys live only in your browser. Anyone who
  finds the URL just gets an empty app asking for *their* keys.
- On the free plan, Pages requires a public repo. The code contains no
  secrets, so making it public is also safe if you prefer.

## Running locally

Any static server works, e.g.:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Files

- `index.html` — page structure
- `styles.css` — dark theme, responsive layout
- `app.js` — model discovery, Auto ranking/fallback, streaming chat, settings
