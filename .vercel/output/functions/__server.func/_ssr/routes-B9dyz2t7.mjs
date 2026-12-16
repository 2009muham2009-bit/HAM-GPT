import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Menu, c as ArrowUp, i as Plus, n as Trash2, o as Copy, r as Square, s as Check } from "../_libs/lucide-react.mjs";
import { n as persist, r as create, t as createJSONStorage } from "../_libs/zustand.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-B9dyz2t7.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function parseBlocks(src) {
	const blocks = [];
	const re = /```[\w-]*\n?([\s\S]*?)```/g;
	let last = 0;
	let match;
	while (match = re.exec(src)) {
		if (match.index > last) pushText(blocks, src.slice(last, match.index));
		blocks.push({
			type: "code",
			text: match[1].replace(/\n$/, "")
		});
		last = match.index + match[0].length;
	}
	const rest = src.slice(last);
	const open = rest.match(/```[\w-]*\n?([\s\S]*)$/);
	if (open && open.index !== void 0) {
		if (open.index > 0) pushText(blocks, rest.slice(0, open.index));
		blocks.push({
			type: "code",
			text: open[1]
		});
	} else if (rest) pushText(blocks, rest);
	return blocks;
}
function pushText(blocks, raw) {
	const chunks = raw.split(/\n{2,}/);
	for (const chunk of chunks) {
		const text = chunk.trim();
		if (!text) continue;
		const lines = text.split("\n");
		if (lines.every((line) => /^[-*]\s+/.test(line.trim()))) blocks.push({
			type: "list",
			items: lines.map((line) => line.trim().replace(/^[-*]\s+/, ""))
		});
		else blocks.push({
			type: "text",
			text
		});
	}
}
function Inline({ text }) {
	const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: parts.map((part, i) => {
		if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
			dir: "ltr",
			className: "rounded bg-bone/10 px-1 py-0.5 font-mono text-sm",
			children: part.slice(1, -1)
		}, i);
		if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
			className: "font-semibold",
			children: part.slice(2, -2)
		}, i);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: part }, i);
	}) });
}
function RichText({ text }) {
	const blocks = parseBlocks(text);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-3 leading-relaxed",
		children: blocks.map((block, i) => {
			if (block.type === "code") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
				dir: "ltr",
				className: "overflow-x-auto rounded-xl bg-bone/10 p-3 text-start font-mono text-sm leading-relaxed text-bone",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: block.text })
			}, i);
			if (block.type === "list") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "list-disc space-y-1 ps-5",
				children: block.items.map((item, j) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inline, { text: item }) }, j))
			}, i);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				dir: "auto",
				className: "whitespace-pre-wrap text-pretty",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inline, { text: block.text })
			}, i);
		})
	});
}
var useChatStore = create()(persist((set) => ({
	threads: [],
	activeId: null,
	hydrated: false,
	setHydrated: () => set({ hydrated: true }),
	startThread: () => {
		const thread = {
			id: crypto.randomUUID(),
			title: "محادثة جديدة",
			updatedAt: Date.now(),
			messages: []
		};
		set((s) => ({
			threads: [thread, ...s.threads].slice(0, 40),
			activeId: thread.id
		}));
		return thread.id;
	},
	select: (activeId) => set({ activeId }),
	remove: (idToRemove) => set((s) => {
		return {
			threads: s.threads.filter((t) => t.id !== idToRemove),
			activeId: s.activeId === idToRemove ? null : s.activeId
		};
	}),
	appendMessage: (threadId, message) => set((s) => ({ threads: s.threads.map((t) => {
		if (t.id !== threadId) return t;
		const title = t.messages.every((m) => m.role !== "user") && message.role === "user" ? message.content.replace(/\s+/g, " ").trim().slice(0, 42) || t.title : t.title;
		return {
			...t,
			title,
			updatedAt: Date.now(),
			messages: [...t.messages, message]
		};
	}) })),
	updateMessage: (threadId, messageId, content) => set((s) => ({ threads: s.threads.map((t) => t.id !== threadId ? t : {
		...t,
		updatedAt: Date.now(),
		messages: t.messages.map((m) => m.id === messageId ? {
			...m,
			content
		} : m)
	}) }))
}), {
	name: "ham-gpt",
	storage: createJSONStorage(() => localStorage),
	partialize: (s) => ({
		threads: s.threads,
		activeId: s.activeId
	}),
	onRehydrateStorage: () => (state) => {
		state?.setHydrated();
	}
}));
var STARTERS = [
	{
		title: "مشوار خفيف",
		prompt: "خططلي مشوار خفيف ببغداد اليوم، بدون زحمة وبدون مصاريف هواية."
	},
	{
		title: "اشرحها ببساطة",
		prompt: "اشرحلي موضوع صعب بمثال من الحياة، كأنك تحچي وياي."
	},
	{
		title: "رسالة مختصرة",
		prompt: "ساعدني أكتب رسالة مهنية قصيرة ومهذبة، وأعطيني نسختين."
	},
	{
		title: "Dinner, fast",
		prompt: "Give me one 20-minute dinner I can cook with pantry staples."
	}
];
function whenLabel(ts) {
	const date = new Date(ts);
	const now = /* @__PURE__ */ new Date();
	if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString("ar-IQ", {
		hour: "2-digit",
		minute: "2-digit"
	});
	return date.toLocaleDateString("ar-IQ", {
		day: "numeric",
		month: "short"
	});
}
function ChatApp() {
	const threads = useChatStore((s) => s.threads);
	const activeId = useChatStore((s) => s.activeId);
	const hydrated = useChatStore((s) => s.hydrated);
	const setHydrated = useChatStore((s) => s.setHydrated);
	const startThread = useChatStore((s) => s.startThread);
	const select = useChatStore((s) => s.select);
	const remove = useChatStore((s) => s.remove);
	const appendMessage = useChatStore((s) => s.appendMessage);
	const updateMessage = useChatStore((s) => s.updateMessage);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [sending, setSending] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [navOpen, setNavOpen] = (0, import_react.useState)(false);
	const [copiedId, setCopiedId] = (0, import_react.useState)(null);
	const abortRef = (0, import_react.useRef)(null);
	const scrollerRef = (0, import_react.useRef)(null);
	const boxRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const finish = () => setHydrated();
		const unsub = useChatStore.persist.onFinishHydration(finish);
		if (useChatStore.persist.hasHydrated()) finish();
		return unsub;
	}, [setHydrated]);
	const active = threads.find((t) => t.id === activeId) ?? null;
	const messages = active?.messages ?? [];
	(0, import_react.useEffect)(() => {
		const el = scrollerRef.current;
		if (!el) return;
		if (el.scrollHeight - el.scrollTop - el.clientHeight < 160 || sending) el.scrollTop = el.scrollHeight;
	}, [messages, sending]);
	async function send(text) {
		const content = (text ?? draft).trim();
		if (!content || sending) return;
		setError(null);
		setDraft("");
		if (boxRef.current) boxRef.current.style.height = "auto";
		const threadId = activeId ?? startThread();
		const history = (useChatStore.getState().threads.find((t) => t.id === threadId)?.messages ?? []).filter((m) => m.content.trim()).slice(-10).map((m) => ({
			role: m.role,
			content: m.content
		}));
		const user = {
			id: crypto.randomUUID(),
			role: "user",
			content
		};
		const assistantId = crypto.randomUUID();
		appendMessage(threadId, user);
		appendMessage(threadId, {
			id: assistantId,
			role: "assistant",
			content: ""
		});
		const ctrl = new AbortController();
		abortRef.current = ctrl;
		setSending(true);
		let acc = "";
		try {
			const res = await fetch("/api/chat", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					threadId,
					messages: [...history, {
						role: "user",
						content
					}]
				}),
				signal: ctrl.signal
			});
			if (!res.ok) {
				const body = await res.json().catch(() => null);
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
					const line = chunk.split("\n").map((l) => l.trim()).find((l) => l.startsWith("data:"));
					if (!line) continue;
					let payload;
					try {
						payload = JSON.parse(line.slice(5).trim());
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
			if (!acc.trim() && !ctrl.signal.aborted) updateMessage(threadId, assistantId, "ما وصلني رد. جرّب مرة ثانية.");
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
	async function copyMessage(message) {
		try {
			await navigator.clipboard.writeText(message.content);
			setCopiedId(message.id);
			window.setTimeout(() => setCopiedId((id) => id === message.id ? null : id), 1400);
		} catch {
			setError("ما كدر ينسخ");
		}
	}
	const showWelcome = !active || messages.length === 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-dvh bg-ink text-bone",
		children: [
			navOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "fixed inset-0 z-20 bg-ink/80 lg:hidden",
				"aria-label": "إغلاق القائمة",
				onClick: () => setNavOpen(false)
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: `${navOpen ? "flex" : "hidden"} fixed inset-y-0 start-0 z-30 w-72 flex-col border-e border-line bg-ink lg:static lg:flex`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3 px-4 pt-5 pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "grid size-11 place-items-center rounded-full text-mute lg:hidden",
							"aria-label": "إغلاق",
							onClick: () => setNavOpen(false),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:border-copper hover:text-copper",
							onClick: () => {
								select(null);
								setNavOpen(false);
								setError(null);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "محادثة جديدة"]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "mt-4 flex-1 space-y-1 overflow-y-auto px-2 pb-4",
						"aria-label": "المحادثات",
						children: [hydrated && threads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "px-3 py-6 text-sm text-mute",
							children: "ماكو محادثات بعد."
						}) : null, threads.map((thread) => {
							const selected = thread.id === activeId;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex items-stretch rounded-2xl ${selected ? "bg-bone/10" : "hover:bg-bone/5"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									className: "min-h-11 flex-1 px-3 py-2 text-start",
									"aria-current": selected ? "page" : void 0,
									onClick: () => {
										select(thread.id);
										setNavOpen(false);
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block truncate text-sm",
										children: thread.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-0.5 block text-xs text-mute tabular-nums",
										children: whenLabel(thread.updatedAt)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "grid w-11 place-items-center text-mute hover:text-copper",
									"aria-label": "حذف المحادثة",
									onClick: () => {
										if (sending && thread.id === activeId) stop();
										remove(thread.id);
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
								})]
							}, thread.id);
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "border-t border-line px-4 py-3 text-xs text-mute",
						children: "يعمل على Grok"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "flex min-w-0 flex-1 flex-col",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "flex items-center gap-2 border-b border-line px-3 py-2 lg:px-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-11 place-items-center rounded-full lg:hidden",
								"aria-label": "المحادثات",
								onClick: () => setNavOpen(true),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-sm font-medium",
									children: active?.title ?? "HAM-GPT"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-mute",
									children: "مساعدك الشخصي"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-11 place-items-center rounded-full lg:hidden",
								"aria-label": "محادثة جديدة",
								onClick: () => {
									select(null);
									setError(null);
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						ref: scrollerRef,
						className: "flex flex-1 flex-col overflow-y-auto",
						children: showWelcome ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "mx-auto my-auto w-full max-w-2xl px-4 py-8",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium text-copper",
									children: "نداء جديد"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "mt-2 text-4xl font-medium tracking-tight text-balance sm:text-5xl",
									children: "شنو ببالك؟"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 max-w-md text-base text-mute text-pretty",
									children: "اكتب عراقي، فصيح، أو إنجليزي. أرد بنفس طريقتك."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-8 grid gap-3 sm:grid-cols-2",
									children: STARTERS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "min-h-11 rounded-2xl border border-line px-4 py-3 text-start text-sm font-medium hover:border-copper",
										onClick: () => void send(item.prompt),
										children: item.title
									}, item.title))
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
							className: "mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6",
							children: messages.map((message) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
								className: message.role === "user" ? "flex justify-start" : "",
								children: message.role === "user" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									dir: "auto",
									className: "max-w-lg rounded-2xl bg-bone/10 px-4 py-3 whitespace-pre-wrap",
									children: message.content
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "w-full border-s-2 border-copper ps-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-1 flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-display text-sm text-copper italic",
											children: "HAM"
										}), message.content ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "grid size-11 place-items-center text-mute hover:text-bone",
											"aria-label": "نسخ",
											onClick: () => void copyMessage(message),
											children: copiedId === message.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-4" })
										}) : null]
									}), message.content ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RichText, { text: message.content }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-mute",
										children: ["يكتب", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ham-caret ms-1 inline-block h-4 w-0.5 translate-y-0.5 bg-copper align-middle" })]
									})]
								})
							}, message.id))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "composer-safe border-t border-line px-3 pt-3 lg:px-6",
						children: [
							error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mx-auto mb-2 max-w-2xl text-sm text-copper",
								role: "alert",
								children: error
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								className: "mx-auto flex max-w-2xl items-end gap-2 rounded-3xl border border-line bg-bone/5 p-2",
								onSubmit: (e) => {
									e.preventDefault();
									send();
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "sr-only",
										htmlFor: "ham-draft",
										children: "رسالتك"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										id: "ham-draft",
										ref: boxRef,
										rows: 1,
										dir: "auto",
										value: draft,
										maxLength: 4e3,
										placeholder: "اكتب هنا…",
										disabled: sending,
										suppressHydrationWarning: true,
										className: "max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-mute disabled:opacity-60",
										onChange: (e) => {
											setDraft(e.target.value);
											e.target.style.height = "auto";
											e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
										},
										onKeyDown: (e) => {
											if (e.key === "Enter" && !e.shiftKey) {
												e.preventDefault();
												send();
											}
										}
									}),
									sending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "grid size-11 shrink-0 place-items-center rounded-full bg-copper text-ink",
										"aria-label": "إيقاف",
										onClick: stop,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "size-4 fill-current" })
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "grid size-11 shrink-0 place-items-center rounded-full bg-copper text-ink disabled:opacity-40",
										"aria-label": "إرسال",
										disabled: !draft.trim(),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "size-5" })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mx-auto mt-2 max-w-2xl pb-1 text-center text-xs text-mute",
								children: "Enter للإرسال · Shift+Enter سطر جديد"
							})
						]
					})
				]
			})
		]
	});
}
function Wordmark() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-end gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex items-end gap-0.5",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-0.5 bg-copper" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-0.5 bg-copper" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-4 w-0.5 bg-copper" })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "leading-none",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-display text-2xl text-copper italic",
				children: "HAM"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ms-1 text-xs tracking-widest text-bone",
				children: "GPT"
			})]
		})]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChatApp, {});
}
export { Home as component };
