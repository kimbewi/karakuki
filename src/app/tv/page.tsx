'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { QRCodeSVG } from 'qrcode.react';
import YouTube, { YouTubeEvent, YouTubeProps } from 'react-youtube';
import { ListMusic, MonitorSmartphone, Mic2 } from 'lucide-react';
import { RealtimeChannel } from '@supabase/supabase-js';

interface QueueItem {
  id: string;
  room_code: string;
  video_id: string;
  title: string;
  channel_title: string;
  thumbnail_url: string;
  added_by: string;
  status: 'pending' | 'playing' | 'played';
}

export default function TvDisplay() {
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  
  const [currentSong, setCurrentSong] = useState<QueueItem | null>(null); 
  const [upcoming, setUpcoming] = useState<QueueItem[]>([]);
  
  const playerRef = useRef<any>(null);
  const currentSongRef = useRef<QueueItem | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isTransitioningRef = useRef<boolean>(false);

  const checkQueue = async (code: string) => {
    const { data: pendingSongs, error } = await supabase
      .from('queue_items')
      .select('*')
      .eq('room_code', code)
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) {
      console.error("Error fetching queue:", error);
      return;
    }

    if (pendingSongs) {
      setUpcoming(pendingSongs);
      if (!currentSongRef.current && !isTransitioningRef.current && pendingSongs.length > 0) {
        playSong(pendingSongs[0], code);
      }
    }
  };

  const playSong = async (song: QueueItem, code: string) => {
    isTransitioningRef.current = true;
    
    await supabase
      .from('queue_items')
      .update({ status: 'playing' })
      .eq('id', song.id);

    setCurrentSong(song);
    currentSongRef.current = song;
    isTransitioningRef.current = false;
    
    checkQueue(code);
  };

  const handleVideoEnd = async (code: string) => {
    if (currentSongRef.current && !isTransitioningRef.current) {
      isTransitioningRef.current = true;
      const songToFinish = currentSongRef.current;
      
      setCurrentSong(null);
      currentSongRef.current = null;

      await supabase
        .from('queue_items')
        .update({ status: 'played' })
        .eq('id', songToFinish.id);

      isTransitioningRef.current = false;
      checkQueue(code);
    }
  };

  const onPlayerError = (event: YouTubeEvent) => {
    console.warn(`YouTube Player Error (Code ${event.data}): Skipping unplayable track.`);
    if (roomCode && currentSongRef.current) {
      channelRef.current?.send({
        type: 'broadcast',
        event: 'video-error',
        payload: { 
          title: currentSongRef.current.title, 
          added_by: currentSongRef.current.added_by 
        }
      });
      handleVideoEnd(roomCode);
    }
  };

  useEffect(() => {
    let roomChannel: RealtimeChannel;
    let dbSub: RealtimeChannel; 

    async function initializeRoom() {
      const pin = Math.floor(1000 + Math.random() * 9000).toString();
      
      const { error } = await supabase
        .from('rooms')
        .insert([{ code: pin, status: 'active' }]);

      if (error) {
        console.error('Failed to create room:', error);
        return;
      }

      setRoomCode(pin);
      setQrUrl(`${window.location.origin}/remote?room=${pin}`);

      checkQueue(pin);

      dbSub = supabase
        .channel(`tv-db-${pin}`)
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'queue_items' 
        }, (payload) => {
          
          if (payload.eventType === 'DELETE') {
            setUpcoming((prev) => prev.filter((song) => song.id !== payload.old.id));
          } else {
            if (payload.new && payload.new.room_code === pin) {
              checkQueue(pin); 
            }
          }

        })
        .subscribe();

      roomChannel = supabase.channel(`room:${pin}`);
      channelRef.current = roomChannel; 
      
      roomChannel
        .on('broadcast', { event: 'player-control' }, (payload) => {
          console.log("Command received from phone:", payload.payload);
          const { action, value } = payload.payload;
          
          if (!playerRef.current && action !== 'next') {
            console.warn("Action blocked: Player not ready.");
            return;
          }

          switch (action) {
            case 'play':
              playerRef.current?.playVideo();
              break;
            case 'pause':
              playerRef.current?.pauseVideo();
              break;
            case 'volume':
              playerRef.current?.setVolume(value);
              break;
            case 'next':
              handleVideoEnd(pin);
              break;
            case 'replay':
              playerRef.current?.seekTo(0, true);
              playerRef.current?.playVideo();
              break;
            default:
              console.warn("Unknown action received:", action);
          }
        })
        .subscribe();
    }

    initializeRoom();

    return () => {
      if (roomChannel) supabase.removeChannel(roomChannel);
      if (dbSub) supabase.removeChannel(dbSub); 
    };
  }, []);

  const playerOpts: YouTubeProps['opts'] = {
    height: '100%',
    width: '100%',
    playerVars: {
      autoplay: 1,
      controls: 0, 
      disablekb: 1,
      modestbranding: 1,
      rel: 0,              
      iv_load_policy: 3,   
      cc_load_policy: 0,   
      fs: 0,              
    },
  };

  const onPlayerReady = (event: YouTubeEvent) => {
    playerRef.current = event.target;
    playerRef.current.setVolume(100);
    
    try {
      playerRef.current.unloadModule('captions');
      playerRef.current.unloadModule('cc');
    } catch (error) {
      console.log('Could not unload captions module', error);
    }
  };

  if (!roomCode) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0e17] text-white">
        <h1 className="text-2xl animate-pulse">Initializing Karakuki Room...</h1>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-[#0a0e17] text-white p-4 gap-4 overflow-hidden">
      
      {/* Top Section: Main Video Area */}
      <div className="flex-1 relative rounded-2xl overflow-hidden bg-black shadow-2xl border border-slate-800/50 flex items-center justify-center">
        {currentSong ? (
          <YouTube 
            videoId={currentSong.video_id}
            opts={playerOpts}
            onReady={onPlayerReady}
            onEnd={() => { if (roomCode) handleVideoEnd(roomCode); }}
            onError={onPlayerError}
            onPlay={() => channelRef.current?.send({ type: 'broadcast', event: 'sync-status', payload: { isPlaying: true } })}
            onPause={() => channelRef.current?.send({ type: 'broadcast', event: 'sync-status', payload: { isPlaying: false } })}
            className="absolute inset-0 w-full h-full pointer-events-none" 
          />
        ) : (
          <div className="flex flex-col items-center justify-center relative w-full h-full overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-violet-900/20 via-black to-black pointer-events-none"></div>

            <div className="relative mb-8 animate-bounce" style={{ animationDuration: '3s' }}>
              <div className="absolute inset-0 bg-fuchsia-500 blur-2xl opacity-20 rounded-full scale-150"></div>
              <Mic2 size={88} className="text-fuchsia-400 drop-shadow-[0_0_25px_rgba(217,70,239,0.8)] relative z-10" />
            </div>

            <h2 className="text-5xl md:text-7xl font-black tracking-tighter mb-4 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 z-10">
              Welcome to Karakuki
            </h2>

            <p className="text-xl md:text-2xl text-slate-300 font-medium tracking-widest uppercase z-10 mb-10 drop-shadow-lg">
              The stage is yours
            </p>

            <div className="z-10 px-8 py-3 rounded-full bg-slate-900/80 border border-violet-500/30 shadow-[0_0_30px_rgba(139,92,246,0.15)] backdrop-blur-sm flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
              </span>
              <p className="text-sm md:text-base text-slate-200 font-semibold tracking-wide">
                Scan the QR code below to reserve the first song
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Section: Queue & Room Info */}
      <div className="h-48 flex gap-4 shrink-0">
        
        {/* Left Box: Up Next Queue */}
        <div className="flex-1 min-w-0 overflow-hidden bg-slate-900/80 rounded-2xl p-5 border border-slate-800 flex flex-col shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <ListMusic size={20} className="text-slate-300" />
              Up Next
              {upcoming.length > 0 && (
                <span className="text-xs font-bold bg-slate-800 text-violet-300 px-2.5 py-0.5 rounded-full ml-1">
                  {upcoming.length} {upcoming.length === 1 ? 'song' : 'songs'}
                </span>
              )}
            </h3>
          </div>
          
          {/* Dynamic Queue Area Wrapper */}
          <div className="relative flex-1 min-h-0">
            <div className="flex overflow-hidden pb-2 gap-4 items-center w-full h-full">
              {upcoming.length > 0 ? (
                upcoming.map((song, idx) => (
                  <div key={song.id} className="flex-shrink-0 w-72 flex gap-3 bg-slate-800/50 p-3 rounded-xl border border-slate-700/50 items-center">
                    <div className="text-slate-500 font-bold w-6 text-center text-sm">#{idx + 1}</div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm text-slate-200 truncate">{song.title}</h4>
                      <p className="text-xs text-violet-300/80 truncate">Added by {song.added_by}</p>                    
                    </div>
                  </div>
                ))
              ) : (
                <div className="w-full h-full flex items-center justify-center border-2 border-dashed border-slate-700/50 rounded-xl bg-slate-800/20">
                  <p className="text-slate-500 text-sm font-medium">
                    The queue is empty. Scan the QR code to add a song!
                  </p>
                </div>
              )}
            </div>

            {upcoming.length > 0 && (
              <div className="absolute right-0 top-0 bottom-2 w-24 bg-gradient-to-l from-[#0f172a] to-transparent pointer-events-none rounded-r-xl"></div>
            )}
          </div>
        </div>

        {/* Right Box: Join the Party */}
        <div className="flex-none w-48 bg-slate-900/80 rounded-2xl p-4 border border-slate-800 flex flex-col items-center justify-center shadow-lg relative">
          <h2 className="text-sm font-bold mb-2 text-slate-200">Join the Party</h2>
          <div className="p-1.5 bg-white rounded-lg mb-2 shadow-inner">
            <QRCodeSVG value={qrUrl} size={90} level="M" />
          </div>
          <div className="flex items-center gap-2 text-violet-300 font-bold tracking-widest text-lg bg-violet-900/30 px-3 py-1 rounded-md">
            <MonitorSmartphone size={16} className="text-violet-400" />
            {roomCode}
          </div>
        </div>
      </div>
    </div>
  );
}