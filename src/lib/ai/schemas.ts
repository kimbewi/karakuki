import { z } from "zod";

export const AIIntentSchema = z.object({
  intent: z.enum([
    "recommendation",
    "search",
    "similar_song",
    "mood",
    "era",
    "difficulty",
    "duet",
  ]).describe("The core goal of the user's request."),

  reference_song: z
    .string()
    .nullable()
    .describe("A specific song title mentioned by the user, if any."),
  artist: z
    .string()
    .nullable()
    .describe("A specific artist mentioned by the user, if any."),
  genre: z
    .string()
    .nullable()
    .describe("The musical genre requested (e.g., rock, pop, opm)."),
  mood: z
    .string()
    .nullable()
    .describe("The emotional tone or vibe requested (e.g., energetic, romantic, chill)."),
  difficulty: z
    .enum(["easy", "medium", "hard", "unknown"])
    .default("unknown")
    .describe("The vocal difficulty level requested."),
  language: z
    .string()
    .nullable()
    .describe("The language or regional origin (e.g., Tagalog, English, OPM, K-pop)."),
  duet: z
    .boolean()
    .default(false)
    .describe("Whether the request is for two or more people singing together."),
    
  optimized_search_query: z
    .string()
    .describe("The exact search string to query on YouTube. Must include the word 'karaoke' (e.g., 'Linkin Park Numb karaoke', 'easy OPM pop karaoke')."),
});

export type AIIntent = z.infer<typeof AIIntentSchema>;

export const AIRecommendationSchema = z.object({
  recommendations: z
    .array(
      z.object({
        videoId: z.string().describe("The exact videoId from the candidate list."),
        title: z.string().describe("The clean title of the song."),
        artist: z.string().describe("The artist of the song."),
        reason: z.string().describe("A short, conversational explanation of why this song fits the user's request and the party vibe. Do not mention confidence scores."),
      })
    )
    .max(3)
    .describe("A ranked list of up to 3 recommended songs."),
});

export type AIRecommendation = z.infer<typeof AIRecommendationSchema>;