'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { QRCodeSVG } from 'qrcode.react';
import YouTube, { YouTubeEvent, YouTubeProps } from 'react-youtube';
import { ListMusic, MonitorSmartphone, Mic2 } from 'lucide-react';
import { RealtimeChannel } from '@supabase/supabase-js';

export default function TvDisplay() {
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  
  // Restored to your original null state!
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null); 
  
  const playerRef = useRef<any>(null);

  useEffect(() => {
    let roomChannel: RealtimeChannel;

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

      // Set up the listener for the remote control broadcasts
      roomChannel = supabase.channel(`room:${pin}`);
      
      roomChannel
        .on('broadcast', { event: 'player-control' }, (payload) => {
          console.log("Command received from phone:", payload.payload);
          
          const { action, value } = payload.payload;
          
          if (!playerRef.current) return;

          switch (action) {
            case 'play':
              playerRef.current.playVideo();
              break;
            case 'pause':
              playerRef.current.pauseVideo();
              break;
            case 'volume':
              playerRef.current.setVolume(value);
              break;
          }
        })
        .subscribe();
    }

    initializeRoom();

    // Correctly placed cleanup function!
    return () => {
      if (roomChannel) {
        supabase.removeChannel(roomChannel);
      }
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
    },
  };

  const onPlayerReady = (event: YouTubeEvent) => {
    console.log('Player is ready', event.target);
    playerRef.current = event.target;
    playerRef.current.setVolume(100);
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
          {currentVideoId ? (
            <YouTube 
              videoId={currentVideoId} 
              opts={playerOpts} 
              onReady={onPlayerReady} 
              className="absolute inset-0 w-full h-full pointer-events-none" 
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 animate-pulse">
              <Mic2 size={72} className="mb-6 text-violet-500/50" />
              <h2 className="text-4xl font-light tracking-wide text-white mb-3">Welcome to Karakuki</h2>
              <p className="text-lg text-slate-300">The stage is yours.</p>
              <p className="text-sm text-slate-500 mt-2">Scan the QR code below to reserve the first song!</p>
            </div>
          )}
      </div>

      {/* Bottom Section: Split Layout */}
      <div className="h-48 flex gap-4 shrink-0">
        
        {/* Left Box: Up Next Queue */}
        <div className="flex-1 bg-slate-900/80 rounded-2xl p-5 border border-slate-800 flex flex-col shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <ListMusic size={20} className="text-slate-300" />
              Up Next 
            </h3>
          </div>
          
          {/* Dynamic Queue Area */}
          <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-700/50 rounded-xl bg-slate-800/20">
            <p className="text-slate-500 text-sm font-medium">
              The queue is empty. Scan the QR code to add a song!
            </p>
          </div>
        </div>

        {/* Right Box: Join the Party */}
        <div className="shrink-0 bg-slate-900/80 rounded-2xl p-4 border border-slate-800 flex flex-col items-center justify-center shadow-lg relative">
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