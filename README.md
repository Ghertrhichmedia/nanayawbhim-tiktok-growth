# Orbit — TikTok Growth Studio

A responsive, dependency-free creator workspace for **@nanayawbhim**. Run it locally by opening `index.html` in a modern browser, or serve this folder with any static web server.

## What works in this demo

- Responsive overview, illustrative performance charts, and creator planning pages.
- Browser-based concept, hook, script, caption, and hashtag draft generation.
- Local content calendar and publishing reminders saved in browser storage.
- Editable suggested comment replies and outreach drafts; copy for review and post manually.
- A rule-based assistant for common creator-planning questions.

Drafts and examples are local starting points. Analytics, comments, discovery suggestions, and trends shown without an account connection are clearly marked as demo data. The assistant does not connect to a generative AI service.

## TikTok integration status

This project does **not** connect to TikTok yet. A real integration requires an approved TikTok developer app, permitted API products/scopes, user consent, and a secure server-side OAuth implementation. Availability of account analytics, comments, discovery, and publishing depends on TikTok's current API access and app review. Consult the [TikTok for Developers portal](https://developers.tiktok.com/) for current requirements.

Before deploying an integration:

1. Implement OAuth and token handling on a backend; never put client secrets or access tokens in browser code.
2. Request only the scopes required for supported features, securely store/refresh/revoke tokens, and protect user data.
3. Use official APIs only. Do not scrape TikTok, automate browser interactions, or bypass security controls, rate limits, or account restrictions.
4. Verify publishing API eligibility and obtain explicit user approval for each supported action.
5. Add authentication, authorization, CSRF protections, secure session management, and deployment-specific secret management before exposing this app to users.

The local reminder calendar is not a TikTok scheduler: it does not upload or publish videos, and browser reminders are not guaranteed when the app is closed.

## Growth expectations

No legitimate tool can guarantee 10,000 new followers and 50,000 likes every day. These are aspirational goals, not promised results. Sustainable growth depends on audience fit, original content, consistency, and factors outside the app's control. This app never generates fake engagement or performs likes, follows, or comments automatically.

## Public deployment

The GitHub Actions workflow in `.github/workflows/pages.yml` deploys the static application to GitHub Pages.

GitHub Pages supports the interface and browser-only tools, but it cannot securely store API keys or perform TikTok OAuth. A Gemini Worker is provided in `cloudflare/`.

### Enable live Gemini assistant

1. If an API key has been shared in chat or another public place, revoke it first. Create a replacement key in the Google AI Studio account that owns the Gemini project. Do not send the replacement in chat, add it to Git, or paste it into frontend files.
2. Install Wrangler, authenticate with your Cloudflare account, and deploy the Worker:

   ```powershell
   npm install --global wrangler
   wrangler login
   cd cloudflare
   wrangler secret put GEMINI_API_KEY
   wrangler deploy
   ```

   Enter the rotated key only in Wrangler's secure terminal prompt. The Worker limits requests to 10 per minute per IP, rejects messages over 2,000 characters, and allows browser requests only from this Pages origin. CORS is not authentication; configure a Gemini API quota/budget and Cloudflare abuse protections before sharing the public endpoint.
3. Copy the deployed Worker URL (normally `https://orbit-ai-assistant.<your-subdomain>.workers.dev`) into `aiApiEndpoint` in `app-config.js`, adding `/` if required.
4. Commit and push that public URL change. GitHub Actions will redeploy the site. The API key remains stored only as a Cloudflare Worker secret.

Configure only public URLs in `app-config.js`:

- `aiApiEndpoint`: server endpoint that accepts `{ message, account }` and returns `{ reply }`.
- `tiktokApiEndpoint`: server route that starts TikTok OAuth.

Never put a secret API key in `app-config.js`, `index.html`, or repository files. A separate secure backend is still required for TikTok OAuth and account features; the Gemini Worker does not connect to TikTok.
