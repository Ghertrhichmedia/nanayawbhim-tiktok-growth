const ALLOWED_ORIGIN = "https://ghertrhichmedia.github.io";
const MAX_BODY_BYTES = 4096;
const MAX_MESSAGE_LENGTH = 2000;

function jsonResponse(body, status, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
  if (origin === ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN;
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function readLimitedBody(request) {
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RangeError("Request body is too large.");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (origin !== ALLOWED_ORIGIN) {
      return jsonResponse({ error: "Origin is not allowed." }, 403, origin);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed." }, 405, origin);
    }

    const clientIp = request.headers.get("CF-Connecting-IP");
    if (!clientIp) {
      return jsonResponse({ error: "Request could not be validated." }, 400, origin);
    }

    const rateLimit = await env.AI_LIMITER.limit({ key: clientIp });
    if (!rateLimit.success) {
      return jsonResponse({ error: "Too many requests. Please try again shortly." }, 429, origin);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: "AI service is not configured." }, 503, origin);
    }

    let payload;
    try {
      const rawBody = await readLimitedBody(request);
      payload = JSON.parse(rawBody);
    } catch (error) {
      const tooLarge = error instanceof RangeError;
      return jsonResponse(
        { error: tooLarge ? "Message is too large." : "Request must contain valid JSON." },
        tooLarge ? 413 : 400,
        origin
      );
    }

    if (!payload || typeof payload.message !== "string") {
      return jsonResponse({ error: "A message is required." }, 400, origin);
    }
    const message = payload.message.trim();
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      return jsonResponse({ error: `Message must be 1–${MAX_MESSAGE_LENGTH} characters.` }, 400, origin);
    }

    let upstream;
    try {
      upstream = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: "You are Orbit, a practical, honest creator-planning assistant for TikTok creator @nanayawbhim. Help brainstorm original content, captions, hooks, scripts, and thoughtful manual replies. Never promise virality or specific follower or like counts. Never recommend fake engagement, spam, automated interactions, scraping, or bypassing platform rules. You do not have access to the user's TikTok account, live trends, or analytics unless the user includes that information in their message. Be clear about uncertainty and keep responses concise."
              }]
            },
            contents: [{ role: "user", parts: [{ text: message }] }],
            generationConfig: { maxOutputTokens: 700, temperature: 0.8 }
          })
        }
      );
    } catch (error) {
      console.error("Gemini request failed to connect.", error);
      return jsonResponse({ error: "AI service is temporarily unavailable." }, 502, origin);
    }

    if (!upstream.ok) {
      console.error("Gemini returned HTTP", upstream.status);
      return jsonResponse({ error: "AI service rejected the request." }, 502, origin);
    }

    let result;
    try {
      result = await upstream.json();
    } catch (error) {
      console.error("Gemini returned invalid JSON.", error);
      return jsonResponse({ error: "AI service returned an invalid response." }, 502, origin);
    }
    const reply = result?.candidates?.[0]?.content?.parts
      ?.map(part => typeof part.text === "string" ? part.text : "")
      .join("")
      .trim();
    if (!reply) {
      return jsonResponse({ error: "AI service did not return a response." }, 502, origin);
    }

    return jsonResponse({ reply }, 200, origin);
  }
};
