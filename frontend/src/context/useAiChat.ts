import { answerStyle } from "../components/AnswerStyle";
import { useCallback, useMemo, useState } from "react";
import { aiErrorMessage, api, withAiRetry } from "../services/api";
import type { AIMessage, AIStructuredResponse } from "../types";
import { type ApiRecord, text } from "./appHelpers";

/** The AI mentor chat: messages, the running conversation and sending a message. */
export function useAiChat(showToast: (message: string) => void) {
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([]);
  const [aiConversationId, setAiConversationId] = useState<string | null>(null);

  const sendAiMessage = useCallback(
    async (message: string, context?: string) => {
      const studentMsg: AIMessage = {
        id: crypto.randomUUID(),
        role: "student",
        content: message,
        createdAt: "Now",
        context,
      };
      setAiMessages((items) => [...items, studentMsg]);

      try {
        const response = await withAiRetry(() =>
          api.post<ApiRecord>("/ai/chat/", {
            message,
            ...answerStyle(),
            conversation_id: aiConversationId,
            context_text: `${context ?? ""}\nLearner profile & recent actions: ${(localStorage.getItem("studify_study_profile") ?? "").replace(/"dataUrl":"[^"]*"/g, "").slice(0, 2500)}`,
            context_areas: ["profile", "academics", "learning", "growth", "career", "discover"],
          })
        );
        if (!response) throw new Error("AI service returned no response");
        const assistant = response.message as ApiRecord | undefined;
        if (!assistant) throw new Error("AI service returned an invalid response");
        setAiConversationId(text(response.conversation_id));
        setAiMessages((items) => [
          ...items,
          {
            id: text(assistant.id, crypto.randomUUID()),
            role: "mentor",
            content: text(assistant.content),
            createdAt: new Date(text(assistant.created_at, "") || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            context,
            structured: assistant.structured as AIStructuredResponse | undefined,
            actions: Array.isArray(assistant.actions) ? assistant.actions.map(String) : [],
          },
        ]);
        return true;
      } catch (e) {
        setAiMessages((items) => items.filter((item) => item.id !== studentMsg.id));
        showToast(aiErrorMessage(e)); // says what really went wrong (too fast, too slow, offline, busy)
        return false;
      }
    },
    [aiConversationId, showToast]
  );

  const clearAiConversation = useCallback(() => {
    setAiMessages([]);
    setAiConversationId(null);
  }, []);

  const value = useMemo(() => ({ aiMessages, sendAiMessage, clearAiConversation }), [aiMessages, sendAiMessage, clearAiConversation]);

  return { value };
}
