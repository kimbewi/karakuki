"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";
import { AIIntentSchema, AIIntent, AIRecommendationSchema } from "@/lib/ai/schemas";
import { getPartyContext, PartyContext } from "@/lib/ai/get-party-context";
import { searchKaraokeCandidates } from "@/lib/youtube/search-candidates";
import { supabase } from "@/lib/supabase";

interface ParseIntentResult {
  success: boolean;
  intent?: AIIntent;
  context?: PartyContext;
  error?: string;
}

async function generateWithFallback<T>(
  schema: z.ZodSchema<T>,
  systemPrompt: string,
  userPrompt: string
) {
  try {
    return await generateObject({
      model: google("gemini-3.6-flash"),
      schema: schema,
      system: systemPrompt,
      prompt: userPrompt,
    });
  } catch (geminiError) {
    console.warn("[Karakuki AI] Gemini failed or rate-limited. Falling back to Groq...", geminiError);
    
    try {
      return await generateObject({
        model: groq("openai/gpt-oss-20b"),
        schema: schema,
        system: systemPrompt + "\n\nCRITICAL JSON INSTRUCTION: Output ONLY the requested JSON data values. DO NOT output a JSON schema definition. DO NOT include keys like '$schema', 'properties', 'type', or 'required'.",
        prompt: userPrompt,
      });
    } catch (groqError) {
      console.error("[Karakuki AI] Both Gemini and Groq failed:", groqError);
      throw new Error("All AI providers failed.");
    }
  }
}

export async function parseUserIntent(roomCode: string, userMessage: string): Promise<ParseIntentResult> {
  if (!userMessage || userMessage.trim().length === 0) {
    return { success: false, error: "Empty request provided." };
  }

  try {
    const context = await getPartyContext(roomCode);
    
    const currentSongInfo = context.currentSong 
      ? `${context.currentSong.title} (by ${context.currentSong.artist || 'Unknown'})` 
      : 'Nothing currently playing';
      
    const queueInfo = context.queue.length > 0 
      ? context.queue.map(s => s.title).join(", ") 
      : 'Queue is empty';
      
    const recentInfo = context.recentlyPlayed.length > 0 
      ? context.recentlyPlayed.map(s => s.title).join(", ") 
      : 'No recently played songs';

    const systemPrompt = `You are Karakuki AI, an intelligent karaoke DJ assistant.
      Your task is to analyze natural language song requests and extract structured criteria for a YouTube karaoke search.

      SEARCH QUERY RULES:
      1. Always append the word 'karaoke' to 'optimized_search_query'.
      2. ERA / DECADE / GENRE REQUESTS (e.g., "2010 party songs", "90s rock", "easy OPM"):
        - DO NOT search for the broad phrase alone.
        - Include 3-4 iconic artists from that genre/era to guarantee diverse results (e.g., "LMFAO Pitbull Kesha Katy Perry party karaoke" or "Nirvana Pearl Jam Green Day 90s rock karaoke").
      3. OPEN-ENDED REQUESTS ("what should I sing", "vibe"):
        - Search for 3-4 distinct artists matching the room vibe.
      4. SIMILAR SONGS ("songs like X"):
        - DO NOT include the reference song title. Search for 3 similar artists instead.
      5. DUETS:
        - Pick one specific famous duet song with both artists (e.g., "Lucky Jason Mraz Colbie Caillat karaoke").

      CURRENT ROOM CONTEXT:
      - Currently Playing: ${currentSongInfo}
      - Up Next (Queue): ${queueInfo}
      - Recently Played: ${recentInfo}`;

    const { object } = await generateWithFallback(
      AIIntentSchema,
      systemPrompt,
      userMessage.trim()
    );

    return { success: true, intent: object, context };
  } catch (error) {
    console.error("[Karakuki AI] Error parsing intent:", error);
    return { success: false, error: "Failed to process the song request." };
  }
}

export async function getAIRecommendations(roomCode: string, userMessage: string) {
  const { success, intent, error, context } = await parseUserIntent(roomCode, userMessage);
  
  if (!success || !intent?.optimized_search_query) {
    return { success: false, error: error || "Could not determine search criteria." };
  }

  const candidates = await searchKaraokeCandidates(intent.optimized_search_query);

  if (candidates.length === 0) {
    return { success: false, error: "I couldn't find any playable karaoke tracks for that request." };
  }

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

  try {
    const systemPrompt = `You are Karakuki AI, an expert karaoke DJ. 
       Your task is to select and rank the best karaoke songs from the provided list of candidates.
       Base your ranking on the user's original request and the current room context.
       
       STRICT RULES:
       1. Limit your response to a maximum of 5 recommendations.
       2. ALL 5 RECOMMENDATIONS MUST BE COMPLETELY DIFFERENT SONGS. 
       3. NEVER recommend the same song title twice, even if they are from different channels or artists.`;

    const userPrompt = `
        User Request: "${userMessage}"
        Extracted Intent: ${JSON.stringify(intent)}
        Current Room Context: ${JSON.stringify(context)}
        
        Available Candidates to Rank (JSON):
        ${JSON.stringify(availableCandidates)}
      `;

    const { object } = await generateWithFallback(
      AIRecommendationSchema,
      systemPrompt,
      userPrompt
    );

    return { 
      success: true, 
      intent, 
      recommendations: object.recommendations 
    };

  } catch (rankingError) {
    console.error("[Karakuki AI] Error ranking candidates:", rankingError);
    
    const fallbackRecommendations = availableCandidates.slice(0, 5).map(c => ({
      videoId: c.videoId,
      title: c.title,
      artist: c.channelTitle,
    }));

    return {
      success: true,
      intent,
      recommendations: fallbackRecommendations
    };
  }
}