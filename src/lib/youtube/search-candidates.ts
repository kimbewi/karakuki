import YouTube from "youtube-sr";

export interface VideoCandidate {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

export async function searchKaraokeCandidates(query: string): Promise<VideoCandidate[]> {
  try {
    const results = await YouTube.search(query, { limit: 10, type: "video" });

    const checks = await Promise.all(
      results.map(async (video) => {
        if (!video.id) return null;

        try {
          const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${video.id}&format=json`;
          
          const response = await fetch(oembedUrl, {
            signal: AbortSignal.timeout(2000)
          });

          if (response.ok) {
            return {
              videoId: video.id,
              title: video.title || "Unknown Title",
              channelTitle: video.channel?.name || "Unknown Channel",
              thumbnailUrl: video.thumbnail?.url || "",
            };
          }
        } catch (e) {
          return null;
        }
        return null;
      })
    );

    // Filter out the failed/blocked videos and keep only the top 5
    const validCandidates = checks.filter((v) => v !== null) as VideoCandidate[];
    return validCandidates.slice(0, 5);

  } catch (error) {
    console.error("[Karakuki AI] Error searching YouTube:", error);
    return [];
  }
}