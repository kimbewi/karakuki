import { supabase } from "@/lib/supabase"; 

export interface SongContext {
  title: string;
  artist: string | null;
}

export interface PartyContext {
  currentSong: SongContext | null;
  recentlyPlayed: SongContext[];
  queue: SongContext[];
}

export async function getPartyContext(roomCode: string): Promise<PartyContext> {
  // Retrieve all queue items for the room in one query to minimize DB roundtrips
  const { data, error } = await supabase
    .from("queue_items")
    .select("title, channel_title, status, created_at")
    .eq("room_code", roomCode)
    .order("created_at", { ascending: true });

  if (error || !data) {
    console.error("[Karakuki AI] Failed to fetch party context:", error);
    return { currentSong: null, recentlyPlayed: [], queue: [] };
  }

  // 1. Find the currently playing song
  const playingRecord = data.find((item) => item.status === "playing");
  const currentSong: SongContext | null = playingRecord
    ? { title: playingRecord.title, artist: playingRecord.channel_title }
    : null;

  // 2. Filter for pending queue items
  const queue: SongContext[] = data
    .filter((item) => item.status === "pending")
    .map((item) => ({
      title: item.title,
      artist: item.channel_title,
    }));

  // 3. Filter for played songs, sort descending (newest first), and grab the last 5
  const recentlyPlayed: SongContext[] = data
    .filter((item) => item.status === "played")
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)
    .map((item) => ({
      title: item.title,
      artist: item.channel_title,
    }));

  return { currentSong, recentlyPlayed, queue };
}