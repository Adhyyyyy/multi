import { EntityItem, MemoryItem } from "@/types/database";

export type VoiceIntentType =
  | "RECALL_PERSON"
  | "RECALL_EVENT"
  | "PLAY_VOICE"
  | "NEXT_MEMORY"
  | "PREV_MEMORY"
  | "REPEAT_CLARIFY"
  | "GENERAL_STORY";

export interface IntentClassificationResult {
  intent: VoiceIntentType;
  spokenResponse: string;
  matchedMemoryId?: string;
  followUpPrompt?: string;
}

/**
 * Generates a gentle open-ended guided recall prompt for a memory (FR-VIM-05).
 */
export function buildGuidedRecallPrompt(memory: MemoryItem): string {
  if (memory.event_location && memory.linked_entities && memory.linked_entities.length > 0) {
    const person = memory.linked_entities[0].name.split(" ")[0];
    return `Do you remember visiting ${memory.event_location} with ${person}? What is your favorite moment from that day?`;
  }
  if (memory.event_location) {
    return `Do you remember how it felt to be at ${memory.event_location}?`;
  }
  return `What details stand out most to you when you look at "${memory.title}"?`;
}

/**
 * Interprets patient speech transcripts against active memory & enrolled entities (FR-VIM-02).
 */
export function classifyVoiceIntent(
  rawTranscript: string,
  currentMemory: MemoryItem,
  allMemories: MemoryItem[],
  entities: EntityItem[],
  patientPreferredName = "friend"
): IntentClassificationResult {
  const transcript = rawTranscript.toLowerCase().trim();

  if (
    transcript.includes("repeat") ||
    transcript.includes("again") ||
    transcript.includes("didn't hear") ||
    transcript.includes("pardon") ||
    transcript === "what"
  ) {
    return {
      intent: "REPEAT_CLARIFY",
      spokenResponse: currentMemory.narrative_caption || currentMemory.description,
    };
  }

  if (transcript.includes("next") || transcript.includes("forward")) {
    return {
      intent: "NEXT_MEMORY",
      spokenResponse: `Moving to the next memory for you, ${patientPreferredName}.`,
    };
  }

  if (transcript.includes("back") || transcript.includes("previous")) {
    return {
      intent: "PREV_MEMORY",
      spokenResponse: `Going back to the previous memory, ${patientPreferredName}.`,
    };
  }

  if (
    transcript.includes("play") ||
    transcript.includes("listen") ||
    transcript.includes("voice") ||
    transcript.includes("read")
  ) {
    return {
      intent: "PLAY_VOICE",
      spokenResponse: currentMemory.narrative_caption || currentMemory.description,
    };
  }

  // Check if patient mentioned any enrolled loved one or heirloom by first name or full name
  const mentionedEntity = entities.find((ent) => {
    const first = ent.name.split(" ")[0].toLowerCase();
    return (
      transcript.includes(ent.name.toLowerCase()) ||
      (first.length > 2 && transcript.includes(first))
    );
  });

  if (mentionedEntity) {
    const relatedMem = allMemories.find((m) =>
      m.linked_entities?.some((le) => le.id === mentionedEntity.id)
    );
    const bio =
      mentionedEntity.preferred_prompt_text ||
      mentionedEntity.biographical_summary ||
      `${mentionedEntity.name} is your ${mentionedEntity.relationship_label || "loved one"}.`;

    return {
      intent: "RECALL_PERSON",
      spokenResponse: `${bio}`,
      matchedMemoryId: relatedMem?.id,
      followUpPrompt: relatedMem ? buildGuidedRecallPrompt(relatedMem) : undefined,
    };
  }

  // "Who is this in the photo?"
  if (
    transcript.includes("who") ||
    transcript.includes("person") ||
    transcript.includes("face") ||
    transcript.includes("picture")
  ) {
    const linked = currentMemory.linked_entities || [];
    if (linked.length > 0) {
      const names = linked
        .map((e) => `${e.name}${e.relationship_label ? ` (${e.relationship_label})` : ""}`)
        .join(" and ");
      const summary = linked[0].biographical_summary || currentMemory.narrative_caption || currentMemory.description;
      return {
        intent: "RECALL_PERSON",
        spokenResponse: `This memory features ${names}. ${summary}`,
        followUpPrompt: buildGuidedRecallPrompt(currentMemory),
      };
    }

    return {
      intent: "RECALL_PERSON",
      spokenResponse: `This is "${currentMemory.title}". ${currentMemory.narrative_caption || currentMemory.description}`,
      followUpPrompt: buildGuidedRecallPrompt(currentMemory),
    };
  }

  // "Where is this?" / "When was this?" / "What happened?"
  if (
    transcript.includes("where") ||
    transcript.includes("when") ||
    transcript.includes("vacation") ||
    transcript.includes("place") ||
    transcript.includes("year")
  ) {
    const yearStr = currentMemory.event_date
      ? `in ${new Date(currentMemory.event_date).getFullYear()}`
      : "";
    const locStr = currentMemory.event_location ? `at ${currentMemory.event_location}` : "";
    const detail = [yearStr, locStr].filter(Boolean).join(" ");

    return {
      intent: "RECALL_EVENT",
      spokenResponse: `This photo was taken ${detail || "in a cherished chapter of your life"}. ${currentMemory.narrative_caption || currentMemory.description}`,
      followUpPrompt: buildGuidedRecallPrompt(currentMemory),
    };
  }

  return {
    intent: "GENERAL_STORY",
    spokenResponse: `${patientPreferredName}, this is "${currentMemory.title}". ${currentMemory.narrative_caption || currentMemory.description}`,
    followUpPrompt: buildGuidedRecallPrompt(currentMemory),
  };
}

