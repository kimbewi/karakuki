"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { AIIntentSchema, AIIntent, AIRecommendationSchema } from "@/lib/ai/schemas";
import { getPartyContext, PartyContext } from "@/lib/ai/get-party-context";
import { searchKaraokeCandidates, VideoCandidate } from "@/lib/youtube/search-candidates";
import { supabase } from "@/lib/supabase";

interface ParseIntentResult {
  success: boolean;
  intent?: AIIntent;
  context?: PartyContext;
  error?: string;
}

export async function parseUserIntent(roomCode: string, userMessage: string): Promise<ParseIntentResult> {
  if (!userMessage || userMessage.trim().length === 0) {
    return { success: false, error: "Empty request provided." };
  }

  try {
    // 1. Fetch current party context from Supabase
    const context = await getPartyContext(roomCode);

    // 2. Format the context for the LLM
    const currentSongInfo = context.currentSong 
      ? `${context.currentSong.title} (by ${context.currentSong.artist || 'Unknown'})` 
      : 'Nothing currently playing';
      
    const queueInfo = context.queue.length > 0 
      ? context.queue.map(s => s.title).join(", ") 
      : 'Queue is empty';
      
    const recentInfo = context.recentlyPlayed.length > 0 
      ? context.recentlyPlayed.map(s => s.title).join(", ") 
      : 'No recently played songs';

    // 3. Inject context into the prompt
    const systemPrompt = `You are Karakuki AI, an intelligent karaoke DJ assistant.
Your task is to analyze natural language song requests and extract structured criteria for a YouTube karaoke search.
You are given the current context of the karaoke room. If the user asks for "something similar to what's playing", "what should I sing?", or references the current vibe, use the context to determine the best genre, mood, or artist.
Always generate an 'optimized_search_query' that appends the word 'karaoke'.
Never make up song recommendations directly in this step; only extract the user's intent.

CURRENT ROOM CONTEXT:
- Currently Playing: ${currentSongInfo}
- Up Next (Queue): ${queueInfo}
- Recently Played: ${recentInfo}`;

    // 4. Generate structured output using Gemini
    const { object } = await generateObject({
      model: google("gemini-1.5-flash"),
      schema: AIIntentSchema,
      system: systemPrompt,
      prompt: userMessage.trim(),
    });

    return { success: true, intent: object, context };
  } catch (error) {
    console.error("[Karakuki AI] Error parsing intent:", error);
    return { success: false, error: "Failed to process the song request." };
  }
}

export async function getAIRecommendations(roomCode: string, userMessage: string) {
  // 1. Parse intent
  const { success, intent, error, context } = await parseUserIntent(roomCode, userMessage);
  
  if (!success || !intent?.optimized_search_query) {
    return { success: false, error: error || "Could not determine search criteria." };
  }

  // 2. Search & Validate
  const candidates = await searchKaraokeCandidates(intent.optimized_search_query);

  if (candidates.length === 0) {
    return { success: false, error: "I couldn't find any playable karaoke tracks for that request." };
  }

  // 3. Filter duplicates
  const { data: currentQueue } = await supabase
    .from("queue_items")
    .select("video_id")
    .eq("room_code", roomCode);

  const activeVideoIds = new Set(currentQueue?.map((item) => item.video_id) || []);
  
  const availableCandidates = candidates.filter(
    (song) => !activeVideoIds.has(song.videoId)
  );

  if (availableCandidates.length === 0) {
    return { success: false, error: "The best matches for this request are already in the queue!" };
  }

  // 4. AI Ranking
  try {
    const { object } = await generateObject({
      model: google("gemini-1.5-flash"),
      schema: AIRecommendationSchema,
      system: `You are Karakuki AI, an expert karaoke DJ. 
      Your task is to select and rank the best karaoke songs from the provided list of candidates.
      Base your ranking on the user's original request and the current room context.
      Limit your response to a maximum of 3 recommendations.
      Write a short, natural, friendly explanation for why each song was chosen.`,
      prompt: `
        User Request: "${userMessage}"
        Extracted Intent: ${JSON.stringify(intent)}
        Current Room Context: ${JSON.stringify(context)}
        
        Available Candidates to Rank (JSON):
        ${JSON.stringify(availableCandidates)}
      `,
    });

    return { 
      success: true, 
      intent, 
      recommendations: object.recommendations 
    };

  } catch (rankingError) {
    console.error("[Karakuki AI] Error ranking candidates:", rankingError);
    
    // Fallback: If AI ranking fails, gracefully return the top 3 raw search results
    const fallbackRecommendations = availableCandidates.slice(0, 3).map(c => ({
      videoId: c.videoId,
      title: c.title,
      artist: c.channelTitle,
      reason: "Here is a solid match we found for your request!",
    }));

    return {
      success: true,
      intent,
      recommendations: fallbackRecommendations
    };
  }
}