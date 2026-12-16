import { useEffect, useRef, useState } from "react";
import { Check, Copy, Menu, Plus, Square, Trash2, ArrowUp } from "lucide-react";
import { RichText } from "@/components/ham/rich-text";
import { useChatStore, type ChatMessage } from "@/lib/chat-store";

const STARTERS = [
  { title: "مشوار خفيف", prompt: "خططلي مشوار خفيف ببغداد اليوم، بدون زحمة وبدون مصاريف هواية." },
  { title: "اشرحها ببساطة", prompt: "اشرحلي موضوع صعب بمثال من الحياة، كأنك تحچي وياي." },
  { title: "رسالة مختصرة", prompt: "ساعدني أكتب رسالة مهنية قصيرة ومهذبة، وأعطيني نسختين." },
  { title: "Dinner, fast", prompt: "Give me one 20-minute dinner I can cook with pantry staples." },
];

function whenLabel(ts: number) {
  const date = new Date(ts);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("ar-IQ", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("ar-IQ", { day: "numeric", month: "short" });
}

export function ChatApp() {
  const threads = useChatStore((s) => s.threads);
  const activeId = useChatStore((s) => s.activeId);
  const hydrated = useChatStore((s) => s.hydrated);
  const setHydrated = useChatStore((s) => s.setHydrated);
  const startThread = useChatStore((s) => s.startThread);
  const select = useChatStore((s) => s.select);
  const remove = useChatStore((s) => s.remove);
  const appendMessage = useChatStore((s) => s.appendMessage);
  const updateMessage = useChatStore((s) => s.updateMessage);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const finish = () => setHydrated();
    const unsub = useChatStore.persist.onFinishHydration(finish);
    if (useChatStore.persist.hasHydrated()) finish();
    return unsub;
  }, [setHydrated]);

  const active = threads.find((t) => t.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (near || sending) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  async function send(text?: string) {
    const content = (text ?? draft).trim();
    if (!content || sending) return;
    setError(null);
    setDraft("");
    if (boxRef.current) boxRef.current.style.height = "auto";

    const threadId = activeId ?? startThread();
    const history = (useChatStore.getState().threads.find((t) => t.id === threadId)?.messages ?? [])
      .filter((m) => m.content.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const user: ChatMessage = { id: crypto.randomUUID(), role: "user", content };
    const assistantId = crypto.randomUUID();
    appendMessage(threadId, user);
    appendMessage(threadId, { id: assistantId, role: "assistant", content: "" });

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setSending(true);
    let acc = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ threadId, messages: [...history, { role: "user", content }] }),
        signal: ctrl.signal,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "صار خطأ");
      }
      if (!res.body) throw new Error("ما وصل رد");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const chunks = buf.split("\n\n");
        buf = chunks.pop() ?? "";
        for (const chunk of chunks) {
          const line = chunk
            .split("\n")
            .map((l) => l.trim())
            .find((l) => l.startsWith("data:"));
          if (!line) continue;
          let payload: { text?: string; error?: string };
          try {
            payload = JSON.parse(line.slice(5).trim()) as { text?: string; error?: string };
          } catch {
            continue;
          }
          if (payload.error) throw new Error(payload.error);
          if (payload.text) {
            acc += payload.text;
            updateMessage(threadId, assistantId, acc);
          }
        }
      }
      if (!acc.trim() && !ctrl.signal.aborted) {
        updateMessage(threadId, assistantId, "ما وصلني رد. جرّب مرة ثانية.");
      }
    } catch (err) {
      if (ctrl.signal.aborted) {
        if (!acc.trim()) updateMessage(threadId, assistantId, "توقفت.");
      } else {
        const msg = err instanceof Error ? err.message : "صار خطأ";
        setError(msg);
        if (!acc.trim()) updateMessage(threadId, assistantId, msg);
      }
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  async function copyMessage(message: ChatMessage) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId((id) => (id === message.id ? null : id)), 1400);
    } catch {
      setError("ما كدر ينسخ");
    }
  }

  const showWelcome = !active || messages.length === 0;

  return (
    <div className="flex min-h-dvh bg-ink text-bone">
      {navOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-20 bg-ink/80 lg:hidden"
          aria-label="إغلاق القائمة"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <aside
        className={`${navOpen ? "flex" : "hidden"} fixed inset-y-0 start-0 z-30 w-72 flex-col border-e border-line bg-ink lg:static lg:flex`}
      >
        <div className="flex items-center justify-between gap-3 px-4 pt-5 pb-4">
          <Wordmark />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full text-mute lg:hidden"
            aria-label="إغلاق"
            onClick={() => setNavOpen(false)}
          >
            <Menu className="size-5" />
          </button>
        </div>
        <div className="px-3">
          <button
            type="button"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:border-copper hover:text-copper"
            onClick={() => {
              select(null);
              setNavOpen(false);
              setError(null);
            }}
          >
            <Plus className="size-4" />
            محادثة جديدة
          </button>
        </div>
        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-2 pb-4" aria-label="المحادثات">
          {hydrated && threads.length === 0 ? (
            <p className="px-3 py-6 text-sm text-mute">ماكو محادثات بعد.</p>
          ) : null}
          {threads.map((thread) => {
            const selected = thread.id === activeId;
            return (
              <div
                key={thread.id}
                className={`flex items-stretch rounded-2xl ${selected ? "bg-bone/10" : "hover:bg-bone/5"}`}
              >
                <button
                  type="button"
                  className="min-h-11 flex-1 px-3 py-2 text-start"
                  aria-current={selected ? "page" : undefined}
                  onClick={() => {
                    select(thread.id);
                    setNavOpen(false);
                  }}
                >
                  <span className="block truncate text-sm">{thread.title}</span>
                  <span className="mt-0.5 block text-xs text-mute tabular-nums">
                    {whenLabel(thread.updatedAt)}
                  </span>
                </button>
                <button
                  type="button"
                  className="grid w-11 place-items-center text-mute hover:text-copper"
                  aria-label="حذف المحادثة"
                  onClick={() => {
                    if (sending && thread.id === activeId) stop();
                    remove(thread.id);
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            );
          })}
        </nav>
        <p className="border-t border-line px-4 py-3 text-xs text-mute">يعمل على Grok</p>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line px-3 py-2 lg:px-6">
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full lg:hidden"
            aria-label="المحادثات"
            onClick={() => setNavOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{active?.title ?? "HAM-GPT"}</p>
            <p className="text-xs text-mute">مساعدك الشخصي</p>
          </div>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full lg:hidden"
            aria-label="محادثة جديدة"
            onClick={() => {
              select(null);
              setError(null);
            }}
          >
            <Plus className="size-5" />
          </button>
        </header>

        <div ref={scrollerRef} className="flex flex-1 flex-col overflow-y-auto">
          {showWelcome ? (
            <section className="mx-auto my-auto w-full max-w-2xl px-4 py-8">
              <p className="text-sm font-medium text-copper">نداء جديد</p>
              <h1 className="mt-2 text-4xl font-medium tracking-tight text-balance sm:text-5xl">
                شنو ببالك؟
              </h1>
              <p className="mt-3 max-w-md text-base text-mute text-pretty">
                اكتب عراقي، فصيح، أو إنجليزي. أرد بنفس طريقتك.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {STARTERS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    className="min-h-11 rounded-2xl border border-line px-4 py-3 text-start text-sm font-medium hover:border-copper"
                    onClick={() => void send(item.prompt)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <ol className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
              {messages.map((message) => (
                <li key={message.id} className={message.role === "user" ? "flex justify-start" : ""}>
                  {message.role === "user" ? (
                    <p
                      dir="auto"
                      className="max-w-lg rounded-2xl bg-bone/10 px-4 py-3 whitespace-pre-wrap"
                    >
                      {message.content}
                    </p>
                  ) : (
                    <div className="w-full border-s-2 border-copper ps-4">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-display text-sm text-copper italic">HAM</span>
                        {message.content ? (
                          <button
                            type="button"
                            className="grid size-11 place-items-center text-mute hover:text-bone"
                            aria-label="نسخ"
                            onClick={() => void copyMessage(message)}
                          >
                            {copiedId === message.id ? (
                              <Check className="size-4" />
                            ) : (
                              <Copy className="size-4" />
                            )}
                          </button>
                        ) : null}
                      </div>
                      {message.content ? (
                        <RichText text={message.content} />
                      ) : (
                        <p className="text-mute">
                          يكتب
                          <span className="ham-caret ms-1 inline-block h-4 w-0.5 translate-y-0.5 bg-copper align-middle" />
                        </p>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="composer-safe border-t border-line px-3 pt-3 lg:px-6">
          {error ? (
            <p className="mx-auto mb-2 max-w-2xl text-sm text-copper" role="alert">
              {error}
            </p>
          ) : null}
          <form
            className="mx-auto flex max-w-2xl items-end gap-2 rounded-3xl border border-line bg-bone/5 p-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="sr-only" htmlFor="ham-draft">
              رسالتك
            </label>
            <textarea
              id="ham-draft"
              ref={boxRef}
              rows={1}
              dir="auto"
              value={draft}
              maxLength={4000}
              placeholder="اكتب هنا…"
              disabled={sending}
              suppressHydrationWarning
              className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-mute disabled:opacity-60"
              onChange={(e) => {
                setDraft(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            {sending ? (
              <button
                type="button"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-copper text-ink"
                aria-label="إيقاف"
                onClick={stop}
              >
                <Square className="size-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-copper text-ink disabled:opacity-40"
                aria-label="إرسال"
                disabled={!draft.trim()}
              >
                <ArrowUp className="size-5" />
              </button>
            )}
          </form>
          <p className="mx-auto mt-2 max-w-2xl pb-1 text-center text-xs text-mute">
            Enter للإرسال · Shift+Enter سطر جديد
          </p>
        </div>
      </main>
    </div>
  );
}

function Wordmark() {
  return (
    <div className="flex items-end gap-2">
      <span className="flex items-end gap-0.5" aria-hidden="true">
        <span className="h-1.5 w-0.5 bg-copper" />
        <span className="h-2.5 w-0.5 bg-copper" />
        <span className="h-4 w-0.5 bg-copper" />
      </span>
      <p className="leading-none">
        <span className="font-display text-2xl text-copper italic">HAM</span>
        <span className="ms-1 text-xs tracking-widest text-bone">GPT</span>
      </p>
    </div>
  );
}
