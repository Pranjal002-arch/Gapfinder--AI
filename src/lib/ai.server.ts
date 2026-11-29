import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const LOVABLE_MODEL = "openai/gpt-6-astra" as const;
const GROQ_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b"] as const;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

function extractText(res: unknown): string {
  const out = (res as { output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> }).output ?? [];
  let text = "";
  for (const item of out) {
    if (item.type !== "message") continue;
    for (const c of item.content ?? []) if (c.type === "output_text" && c.text) text += c.text;
  }
  return text;
}

function parseJsonResponse<T>(raw: string): T {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned) as T;
}

async function callGroqModel(
  apiKey: string,
  model: string,
  opts: { name: string; schema: Record<string, unknown>; instructions: string; input: string },
) {
  return fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: opts.instructions },
        { role: "user", content: opts.input },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: opts.name,
          strict: true,
          schema: opts.schema,
        },
      },
      reasoning_effort: "low",
      max_completion_tokens: 2048,
      temperature: 0.2,
    }),
  });
}

async function askGroqJson<T>(
  apiKey: string,
  opts: { name: string; schema: Record<string, unknown>; instructions: string; input: string },
): Promise<T> {
  let lastStatus = 500;
  let lastBody = "";

  for (const model of GROQ_MODELS) {
    const response = await callGroqModel(apiKey, model, opts);
    if (response.ok) {
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error("The AI returned an empty response. Please try again.");
      return parseJsonResponse<T>(content);
    }

    lastStatus = response.status;
    lastBody = await response.text().catch(() => "");
    console.error("Groq API error", model, lastStatus, lastBody);

    if (lastStatus === 401) throw new Error("Invalid Groq API key. Please check GROQ_API_KEY.");
    // On 429 rate limit, fall through to try the next model with its own TPM quota.
    if (lastStatus !== 429) break;
  }

  if (lastStatus === 429) throw new Error("AI rate limit reached. Please wait a few seconds and try again.");
  throw new Error("The AI could not answer right now. Please try again.");
}

/** Generation step: the model only sees the retrieved context we pass in. */
export async function askJson<T>(opts: {
  name: string;
  schema: Record<string, unknown>;
  instructions: string;
  input: string;
}): Promise<T> {
  const groqKey = process.env["GROQ_API_KEY"]?.trim();
  if (groqKey) {
    return askGroqJson<T>(groqKey, opts);
  }

  try {
    const res = await generateResponse({
      model: LOVABLE_MODEL,
      instructions: opts.instructions,
      input: [{ role: "user", content: opts.input }],
      text: { format: { type: "json_schema", name: opts.name, schema: opts.schema, strict: true } },
    });
    return parseJsonResponse<T>(extractText(res));
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("AI gateway error", e.code, e.httpStatus, e.message);
      if (e.httpStatus === 402) throw new Error("AI credits are used up. Please add credits and try again.");
      if (e.httpStatus === 429) throw new Error("AI is busy right now. Please try again in a minute.");
      throw new Error("The AI could not answer right now. Please try again.");
    }
    throw e;
  }
}
