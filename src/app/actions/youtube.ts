'use server';

export interface SearchResult {
  id: string;
  title: string;
  thumbnail: string;
  channel: string;
  duration: number; 
}

import ytSearch from 'yt-search';

export async function searchYouTube(query: string): Promise<SearchResult[]> {
  if (!query || query.trim() === '') return [];
  
  try {
    const r = await ytSearch(query + ' karaoke');
    const videos = r.videos.slice(0, 20); 

    const checks = await Promise.all(videos.map(async (v: any) => {
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${v.videoId}&format=json`;
        const res = await fetch(oembedUrl);
        
        if (res.status === 200) {
          return {
            id: v.videoId,
            title: v.title,
            thumbnail: v.thumbnail,
            channel: v.author.name,
            duration: v.duration.seconds,
          };
        }
        return null; 
      } catch (e) {
        return null;
      }
    }));

    const validVideos = checks.filter((v) => v !== null) as SearchResult[];
    
    return validVideos.slice(0, 15);

  } catch (error) {
    console.error('YouTube search failed:', error);
    return [];
  }
}