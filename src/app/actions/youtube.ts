'use server';

import YouTube from 'youtube-sr';

export interface SearchResult {
  id: string;
  title: string;
  thumbnail: string;
  channel: string;
  duration: number; 
}

export async function searchYouTube(query: string): Promise<SearchResult[]> {
  if (!query || query.trim() === '') return [];
  
  try {
    const videos = await YouTube.search(query + ' karaoke', { limit: 20, type: 'video' }); 

    const checks = await Promise.all(videos.map(async (v) => {
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${v.id}&format=json`;
        const res = await fetch(oembedUrl);
        
        if (res.status === 200) {
          return {
            id: v.id,
            title: v.title,
            thumbnail: v.thumbnail?.url || '',
            channel: v.channel?.name || 'Unknown Channel',
            duration: v.duration ? Math.floor(v.duration / 1000) : 0,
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