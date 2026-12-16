import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type Role = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: Role;
  content: string;
};

export type Thread = {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
};

type State = {
  threads: Thread[];
  activeId: string | null;
  hydrated: boolean;
  setHydrated: () => void;
  startThread: () => string;
  select: (id: string | null) => void;
  remove: (id: string) => void;
  appendMessage: (threadId: string, message: ChatMessage) => void;
  updateMessage: (threadId: string, messageId: string, content: string) => void;
};

export const useChatStore = create<State>()(
  persist(
    (set) => ({
      threads: [],
      activeId: null,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      startThread: () => {
        const thread: Thread = {
          id: crypto.randomUUID(),
          title: "محادثة جديدة",
          updatedAt: Date.now(),
          messages: [],
        };
        set((s) => ({ threads: [thread, ...s.threads].slice(0, 40), activeId: thread.id }));
        return thread.id;
      },
      select: (activeId) => set({ activeId }),
      remove: (idToRemove) =>
        set((s) => {
          const threads = s.threads.filter((t) => t.id !== idToRemove);
          const activeId = s.activeId === idToRemove ? null : s.activeId;
          return { threads, activeId };
        }),
      appendMessage: (threadId, message) =>
        set((s) => ({
          threads: s.threads.map((t) => {
            if (t.id !== threadId) return t;
            const title =
              t.messages.every((m) => m.role !== "user") && message.role === "user"
                ? message.content.replace(/\s+/g, " ").trim().slice(0, 42) || t.title
                : t.title;
            return {
              ...t,
              title,
              updatedAt: Date.now(),
              messages: [...t.messages, message],
            };
          }),
        })),
      updateMessage: (threadId, messageId, content) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id !== threadId
              ? t
              : {
                  ...t,
                  updatedAt: Date.now(),
                  messages: t.messages.map((m) => (m.id === messageId ? { ...m, content } : m)),
                },
          ),
        })),
    }),
    {
      name: "ham-gpt",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ threads: s.threads, activeId: s.activeId }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
