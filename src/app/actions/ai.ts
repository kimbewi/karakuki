"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { AIIntentSchema, AIIntent } from "@/lib/ai/schemas";

interface ParseIntentResult {
  success: boolean;
  intent?: AIIntent;
  error?: string;
}

export async function parseUserIntent(userMessage: string): Promise<ParseIntentResult> {
  if (!userMessage || userMessage.trim().length === 0) {
    return { success: false, error: "Empty request provided." };
  }

  try {
    const { object } = await generateObject({
      model: google("gemini-1.5-flash"),
      schema: AIIntentSchema,
      system: `You are Karakuki AI, an intelligent karaoke DJ assistant.
Your task is to analyze natural language song requests and extract structured criteria for karaoke song search.
Analyze subtle requests, genres (including OPM/Original Pilipino Music, pop, rock, RnB), eras (e.g., 90s, 2000s), vocal difficulty, and duets.
Never make up song recommendations directly in this step; only extract the user's intent.`,
      prompt: userMessage.trim(),
    });

    return { success: true, intent: object };
  } catch (error) {
    console.error("[Karakuki AI] Error parsing intent:", error);
    return { success: false, error: "Failed to process the song request." };
  }
}