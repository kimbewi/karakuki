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
    
    const videos = r.videos.slice(0, 15);
    
    return videos.map((v: any) => ({
      id: v.videoId,
      title: v.title,
      thumbnail: v.thumbnail,
      channel: v.author.name,
      duration: v.duration.seconds,
    }));
  } catch (error) {
    console.error('YouTube search failed:', error);
    return [];
  }
}