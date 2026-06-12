import { NextResponse } from "next/server";
import { buildSystemPrompt, buildUserPrompt } from "@/lib/prompt";
import { parseGenerateResponse } from "@/lib/validate";
import { HISTORY_WINDOW } from "@/lib/constants";
import type { Attempt, GenerateRequest } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function sanitizeRequest(body: unknown): GenerateRequest {
  const b = (body ?? {}) as Record<string, unknown>;
  const history = Array.isArray(b.history)
    ? (b.history as Attempt[]).slice(-HISTORY_WINDOW)
    : [];
  return {
    prompt: typeof b.prompt === "string" ? b.prompt.slice(0, 2000) : "",
    adaptiveFocus: b.adaptiveFocus !== false,
    history,
    locale: b.locale === "zh" ? "zh" : "en",
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const baseUrl = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
  const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";

  if (!apiKey) {
    return NextResponse.json(
      { error: "DEEPSEEK_API_KEY is not configured." },
      { status: 500 },
    );
  }

  let req: GenerateRequest;
  try {
    req = sanitizeRequest(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!req.prompt.trim()) {
    return NextResponse.json({ error: "Prompt is required." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55_000);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.8,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildSystemPrompt() },
          { role: "user", content: buildUserPrompt(req) },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("DeepSeek error", res.status, detail);
      return NextResponse.json(
        { error: "Question generator request failed." },
        { status: 502 },
      );
    }

    const completion = await res.json();
    const content: string | undefined =
      completion?.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "Empty response from generator." },
        { status: 502 },
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      return NextResponse.json(
        { error: "Generator returned malformed JSON." },
        { status: 502 },
      );
    }

    const result = parseGenerateResponse(parsed);
    if (result.questions.length === 0) {
      return NextResponse.json(
        { error: "No valid questions were generated. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json(result);
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    console.error("generate route error", e);
    return NextResponse.json(
      { error: aborted ? "Generator timed out." : "Unexpected error." },
      { status: aborted ? 504 : 500 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
