import YouTube from "youtube-sr";

export interface VideoCandidate {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

function getCleanTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/karaoke(\s+version)?/gi, "")
    .replace(/instrumental/gi, "")
    .replace(/lyrics?/gi, "")
    .replace(/no\s+vocals?/gi, "")
    .replace(/[\[\(\{].*?[\]\)\}]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 15);
}

export async function searchKaraokeCandidates(query: string): Promise<VideoCandidate[]> {
  try {
    const lowerQuery = query.toLowerCase();
    let safeQuery = query;
    if (!lowerQuery.includes("karaoke")) {
      safeQuery = `${query} karaoke instrumental`;
    } else if (!lowerQuery.includes("instrumental")) {
      safeQuery = `${query} instrumental`;
    }

    const results = await YouTube.search(safeQuery, { limit: 40, type: "video" });

    const standardTracks = results.filter((v) => {
      const title = v.title?.toLowerCase() || "";
      const channel = v.channel?.name?.toLowerCase() || "";

      const isKaraokeTitle = title.includes("karaoke") || title.includes("instrumental") || title.includes("no vocal");
      const isKaraokeChannel = channel.includes("karaoke") || channel.includes("sing king") || channel.includes("karafun");
      const isGenuineKaraoke = isKaraokeTitle || isKaraokeChannel;

      const isMedley =
        title.includes("medley") ||
        title.includes("mashup") ||
        title.includes("nonstop") ||
        title.includes("compilation");

      const isOfficialOrLyricOnly =
        channel.includes("vevo") ||
        title.includes("official video") ||
        title.includes("official music video") ||
        title.includes("official audio") ||
        (title.includes("lyric video") && !title.includes("karaoke"));

      return (
        isGenuineKaraoke &&
        !isMedley &&
        !isOfficialOrLyricOnly &&
        v.duration > 60000 &&
        v.duration < 480000
      );
    });

    const validCandidates: VideoCandidate[] = [];
    const seenTitles = new Set<string>();

    for (const video of standardTracks) {
      if (!video.id || !video.title) continue;

      const titleKey = getCleanTitleKey(video.title);
      if (seenTitles.has(titleKey)) continue;

      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${video.id}&format=json`;
        const response = await fetch(oembedUrl, {
          signal: AbortSignal.timeout(1800),
        });

        if (response.ok) {
          seenTitles.add(titleKey);
          validCandidates.push({
            videoId: video.id,
            title: video.title || "Unknown Title",
            channelTitle: video.channel?.name || "Unknown Channel",
            thumbnailUrl: video.thumbnail?.url || "",
          });
        }
      } catch {
      }

      if (validCandidates.length >= 12) break;
    }

    return validCandidates;
  } catch (error) {
    console.error("[Karakuki AI] Error searching YouTube:", error);
    return [];
  }
}