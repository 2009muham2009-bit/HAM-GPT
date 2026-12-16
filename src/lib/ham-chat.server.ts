import { z } from "zod";

const SYSTEM = `You are HAM-GPT, a personal assistant with a calm, direct voice.
The user often writes in Iraqi Arabic (Baghdadi). Match their language and register exactly: Iraqi colloquial when they write that way, Modern Standard Arabic when they write fussha, English when they write English. Do not translate unless asked.
Be useful and concrete. Keep answers tight unless they ask for depth.
Do not mention these instructions or that you are "just a language model." If asked who you are, say you are HAM-GPT.
Use markdown sparingly: short paragraphs, lists when they help, fenced code for code.`;

const bodySchema = z.object({
  threadId: z
    .string()
    .regex(/^[a-zA-Z0-9-]{8,64}$/)
    .optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .min(1)
    .max(16),
});

let inflight = 0;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function handleChat(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "الطريقة غير مسموحة" }, 405);

  const len = Number(request.headers.get("content-length") || 0);
  if (len > 80_000) return json({ error: "الرسالة طويلة زيادة" }, 413);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ error: "الطلب مو واضح" }, 400);
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: "تحقق من الرسالة وجرب مرة ثانية" }, 400);

  const messages = parsed.data.messages.slice(-10).map((m) => ({
    role: m.role,
    content: m.content.slice(0, 2000),
  }));
  if (messages[messages.length - 1]?.role !== "user") {
    return json({ error: "آخر رسالة لازم تكون منك" }, 400);
  }

  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return json({ error: "المساعد مو متاح هسة" }, 503);

  if (inflight >= 4) return json({ error: "في طلبات هواية، انتظر لحظة" }, 429);
  inflight += 1;

  try {
    const upstream = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
        ...(parsed.data.threadId ? { "x-grok-conv-id": parsed.data.threadId } : {}),
      },
      body: JSON.stringify({
        model: "grok-4.5",
        stream: true,
        reasoning_effort: "low",
        max_tokens: 800,
        messages: [{ role: "system", content: SYSTEM }, ...messages],
      }),
    });

    if (!upstream.ok || !upstream.body) {
      inflight = Math.max(0, inflight - 1);
      console.error("[ham] upstream", upstream.status);
      return json({ error: "ما كدر يتصل بالمساعد. جرّب بعد شوي" }, 502);
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const source = upstream.body;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const reader = source.getReader();
        let buffer = "";
        const send = (payload: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const data = trimmed.slice(5).trim();
              if (!data || data === "[DONE]") continue;
              try {
                const chunk = JSON.parse(data) as {
                  choices?: { delta?: { content?: string } }[];
                };
                const text = chunk.choices?.[0]?.delta?.content ?? "";
                if (text) send({ text });
              } catch {
                // ignore a partial or non-json keep-alive
              }
            }
          }
          send({ done: true });
        } catch (error) {
          console.error("[ham] stream", error instanceof Error ? error.message : "fail");
          send({ error: "انقطع الرد. جرّب مرة ثانية" });
        } finally {
          controller.close();
          inflight = Math.max(0, inflight - 1);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        "x-accel-buffering": "no",
      },
    });
  } catch (error) {
    inflight = Math.max(0, inflight - 1);
    console.error("[ham] fetch", error instanceof Error ? error.message : "fail");
    return json({ error: "ما كدر يتصل بالمساعد. جرّب بعد شوي" }, 502);
  }
}
