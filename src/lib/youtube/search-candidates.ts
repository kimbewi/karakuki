import YouTube from "youtube-sr";

export interface VideoCandidate {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

export async function searchKaraokeCandidates(query: string): Promise<VideoCandidate[]> {
  try {
    // 1. Search YouTube using the existing youtube-sr package
    const results = await YouTube.search(query, { limit: 10, type: "video" });

    // 2. Validate embeds (filter out videos blocked from embedding)
    const validCandidates: VideoCandidate[] = [];

    for (const video of results) {
      if (!video.id) continue;

      const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${video.id}&format=json`;
      const response = await fetch(oembedUrl, { method: "HEAD" });

      if (response.ok) {
        validCandidates.push({
          videoId: video.id,
          title: video.title || "Unknown Title",
          channelTitle: video.channel?.name || "Unknown Channel",
          thumbnailUrl: video.thumbnail?.url || "",
        });
      }

      // Keep only the top 5 valid candidates to save processing time
      if (validCandidates.length >= 5) break;
    }

    return validCandidates;
  } catch (error) {
    console.error("[Karakuki AI] Error searching YouTube:", error);
    return [];
  }
}