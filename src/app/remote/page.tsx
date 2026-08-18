'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  Search,
  ListMusic,
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Mic2,
  Volume2,
  User,
  Edit2,
  Loader2,
  Plus,
  Trash2,
  GripVertical,
  ScanLine,
  X,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';
import { RealtimeChannel } from '@supabase/supabase-js';
import { searchYouTube, SearchResult } from '@/app/actions/youtube';
import { Scanner } from '@yudiel/react-qr-scanner';
import AIAssistant from './components/AIAssistant';

type Tab = 'search' | 'queue';

function QueueRow({ item, idx, userName, isPlaying, onRemove }: any) {
  const controls = useDragControls();
  const isMine = item.added_by === userName;

  let cardStyle = 'bg-slate-900/50 border-slate-800/80';
  if (isPlaying) cardStyle = 'bg-violet-900/40 border-violet-700';
  else if (isMine) cardStyle = 'bg-slate-800/60 border-violet-500/40 shadow-violet-900/10';

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      className={`flex gap-3 p-2 rounded-xl border items-center shadow-sm transition-all select-none ${cardStyle}`}
    >
      <div className="shrink-0 w-5 text-center text-slate-500 text-xs font-medium ml-1">
        #{idx + 1}
      </div>
      <div className="relative w-20 h-14 shrink-0 rounded-lg overflow-hidden bg-slate-800 pointer-events-none">
        <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <h4
          className={`font-medium text-sm line-clamp-2 leading-snug ${
            isPlaying || isMine ? 'text-violet-300' : 'text-slate-200'
          }`}
        >
          {item.title}
        </h4>
        <p className="text-xs text-slate-500 truncate mt-0.5">
          {isMine ? 'Added by You' : `Added by ${item.added_by}`}
        </p>
      </div>
      {isPlaying ? (
        <div className="shrink-0 mr-3 text-violet-400 flex items-center gap-1">
          <Mic2 size={16} className="animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Playing</span>
        </div>
      ) : (
        <div className="shrink-0 flex items-center gap-1 pr-1">
          {isMine && (
            <button
              onClick={() => onRemove(item.id)}
              className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg active:scale-95 transition-all cursor-pointer"
            >
              <Trash2 size={18} />
            </button>
          )}
          <div
            onPointerDown={(e) => controls.start(e)}
            style={{ touchAction: 'none' }}
            className="p-1.5 text-slate-500 active:text-violet-400 cursor-grab active:cursor-grabbing"
          >
            <GripVertical size={20} />
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

function RemoteContent() {
  const searchParams = useSearchParams();
  const roomCode = searchParams.get('room');
  const router = useRouter();

  const [joinCode, setJoinCode] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(100);
  const [activeTab, setActiveTab] = useState<Tab>('search');
  const [userName, setUserName] = useState('');
  const [isNameSet, setIsNameSet] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // AI Assistant State
  const [isAIOpen, setIsAIOpen] = useState(false);

  // Queue State
  const [queue, setQueue] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formatDuration = (seconds: number) => {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m + ':' + s.toString().padStart(2, '0');
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const results = await searchYouTube(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleManualJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.length !== 4) return;

    setIsChecking(true);
    setJoinError('');

    const { data } = await supabase
      .from('rooms')
      .select('code')
      .eq('code', joinCode)
      .eq('status', 'active')
      .single();

    setIsChecking(false);
    if (data) {
      router.push(`/remote?room=${joinCode}`);
    } else {
      setJoinError('Room not found or no longer active.');
    }
  };

  const handleScan = (text: string) => {
    if (!text) return;

    try {
      const url = new URL(text);
      const room = url.searchParams.get('room');
      if (room) {
        setIsScanning(false);
        router.push(`/remote?room=${room}`);
      } else {
        setJoinError('Invalid Karakuki QR code.');
        setIsScanning(false);
      }
    } catch {
      setJoinError('Could not read QR code.');
      setIsScanning(false);
    }
  };

  useEffect(() => {
    const savedName = localStorage.getItem('karakuki_name');
    if (savedName) {
      setUserName(savedName);
      setIsNameSet(true);
    }
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    const roomChannel = supabase.channel('room:' + roomCode);

    roomChannel
      .on('broadcast', { event: 'sync-status' }, (payload) => {
        setIsPlaying(payload.payload.isPlaying);
      })
      .subscribe((eventStatus) => {
        if (eventStatus === 'SUBSCRIBED') {
          console.log('Successfully joined room ' + roomCode);
          setChannel(roomChannel);
          setStatus('connected');
        } else if (eventStatus === 'CHANNEL_ERROR') {
          setStatus('error');
        }
      });

    const fetchQueue = async () => {
      const { data } = await supabase
        .from('queue_items')
        .select('*')
        .eq('room_code', roomCode)
        .in('status', ['pending', 'playing'])
        .order('created_at', { ascending: true });
      if (data) setQueue(data);
    };

    fetchQueue();

    const queueChannel = supabase
      .channel('queue:' + roomCode)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_items',
          filter: `room_code=eq.${roomCode}`,
        },
        () => {
          fetchQueue();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(roomChannel);
      supabase.removeChannel(queueChannel);
    };
  }, [roomCode]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (userName.trim().length > 0) {
      const finalName = userName.trim();
      localStorage.setItem('karakuki_name', finalName);
      setUserName(finalName);
      setIsNameSet(true);
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    const savedName = localStorage.getItem('karakuki_name');
    if (savedName) {
      setUserName(savedName);
      setIsNameSet(true);
      setIsEditing(false);
    }
  };

  const addToQueue = async (video: SearchResult) => {
    if (!roomCode || !userName) return;

    setIsAdding(video.id);
    setErrorMessage(null);

    const { error } = await supabase.from('queue_items').insert({
      room_code: roomCode,
      video_id: video.id,
      title: video.title,
      channel_title: video.channel,
      thumbnail_url: video.thumbnail,
      added_by: userName,
      status: 'pending',
    });

    if (error) {
      console.error('Error adding to queue:', error);
      setErrorMessage(error.message);
    }

    setIsAdding(null);
  };

  const handleAIAddToQueue = async (song: { videoId: string; title: string; artist: string }) => {
    if (!roomCode || !userName) return;

    setIsAdding(song.videoId);
    setErrorMessage(null);

    const { error } = await supabase.from('queue_items').insert({
      room_code: roomCode,
      video_id: song.videoId,
      title: song.title,
      channel_title: song.artist,
      thumbnail_url: `https://img.youtube.com/vi/${song.videoId}/hqdefault.jpg`,
      added_by: userName,
      status: 'pending',
    });

    if (error) {
      console.error('Error adding AI recommendation to queue:', error);
      setErrorMessage(error.message);
    }

    setIsAdding(null);
  };

  const removeFromQueue = async (itemId: string) => {
    setQueue((prevQueue) => prevQueue.filter((item) => item.id !== itemId));
    const { error } = await supabase.from('queue_items').delete().eq('id', itemId);

    if (error) {
      console.error('Error removing from queue:', error);
    }
  };

  const handleReorder = async (newOrder: any[]) => {
    setQueue(newOrder);
    const pendingSongs = newOrder.filter((item) => item.status === 'pending');
    if (pendingSongs.length <= 1) return;
    const originalTimes = pendingSongs
      .map((item) => new Date(item.created_at).getTime())
      .sort((a, b) => a - b);
    for (let i = 0; i < pendingSongs.length; i++) {
      const newTimestamp = new Date(originalTimes[i]).toISOString();
      await supabase
        .from('queue_items')
        .update({ created_at: newTimestamp })
        .eq('id', pendingSongs[i].id);
    }
  };

  const sendControl = (action: 'play' | 'pause' | 'next' | 'replay') => {
    if (action === 'play') setIsPlaying(true);
    if (action === 'pause') setIsPlaying(false);

    if (channel) {
      channel.send({
        type: 'broadcast',
        event: 'player-control',
        payload: { action, user: userName },
      });
    }
  };

  const sendVolume = (newVolume: number) => {
    setVolume(newVolume);
    if (channel) {
      channel.send({
        type: 'broadcast',
        event: 'player-control',
        payload: { action: 'volume', value: newVolume },
      });
    }
  };

  if (!roomCode) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-[#0a0e17] text-white p-6">
        <div className="w-full max-w-sm flex flex-col items-center gap-6 bg-slate-900/50 p-8 rounded-3xl border border-slate-800 shadow-2xl">
          <div className="w-20 h-20 bg-violet-600/20 rounded-full flex items-center justify-center mb-2">
            <Mic2 size={40} className="text-violet-500" />
          </div>
          <div className="text-center w-full">
            <h1 className="text-2xl font-bold text-slate-200 mb-2">Join a Party</h1>
            <p className="text-slate-400 text-sm mb-6">Scan the TV or enter the PIN to start singing.</p>
            {isScanning ? (
              <div className="w-full flex flex-col gap-4 animate-in fade-in zoom-in duration-200">
                {cameraError ? (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 text-center flex flex-col items-center gap-3">
                    <p className="text-red-400 text-sm font-medium">{cameraError}</p>
                    <button
                      onClick={() => {
                        setIsScanning(false);
                        setCameraError('');
                      }}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-white font-medium py-3 rounded-xl transition-all border border-slate-700"
                    >
                      Use PIN Code Instead
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="rounded-xl overflow-hidden border-2 border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] bg-slate-950 aspect-square flex items-center justify-center">
                      <Scanner
                        onScan={(result) => {
                          if (result && result.length > 0) {
                            handleScan(result[0].rawValue);
                          }
                        }}
                        onError={(error: any) => {
                          console.error('Scanner Error:', error);
                          if (
                            error?.name === 'NotAllowedError' ||
                            error?.kind === 'permission-denied' ||
                            error?.message?.includes('Permission')
                          ) {
                            setCameraError(
                              'Camera access was denied by your browser. Please enable permissions or use the 4-digit code.'
                            );
                          } else {
                            setCameraError(
                              'Could not access the camera. Your device might require an HTTPS connection.'
                            );
                          }
                        }}
                        components={{ finder: false }}
                      />
                    </div>
                    <button
                      onClick={() => {
                        setIsScanning(false);
                        setCameraError('');
                      }}
                      className="w-full text-slate-400 hover:text-white font-medium py-3 rounded-xl transition-all cursor-pointer border border-slate-700 hover:bg-slate-800"
                    >
                      Cancel Scan
                    </button>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={handleManualJoin} className="w-full flex flex-col gap-4">
                <div>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4-Digit Code"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 text-center text-white focus:outline-none focus:border-violet-500 transition-colors shadow-inner text-2xl tracking-widest font-mono"
                    required
                  />
                  {joinError && <p className="text-red-400 text-xs mt-2 font-medium">{joinError}</p>}
                </div>
                <button
                  type="submit"
                  disabled={isChecking || joinCode.length !== 4}
                  className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:bg-slate-700 disabled:shadow-none text-white font-bold py-4 rounded-xl active:scale-95 transition-all shadow-lg shadow-violet-900/50 cursor-pointer flex justify-center items-center gap-2"
                >
                  {isChecking ? <Loader2 size={20} className="animate-spin" /> : 'Enter Room'}
                </button>

                <div className="flex items-center gap-3 my-2 opacity-50">
                  <div className="h-px bg-slate-700 flex-1"></div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">OR</span>
                  <div className="h-px bg-slate-700 flex-1"></div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsScanning(true);
                    setJoinError('');
                  }}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 rounded-xl active:scale-95 transition-all cursor-pointer flex justify-center items-center gap-2 border border-slate-700"
                >
                  <ScanLine size={20} className="text-violet-400" />
                  Scan QR Code
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!isNameSet) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-[#0a0e17] text-white p-6">
        <form
          onSubmit={handleSaveName}
          className="w-full max-w-sm flex flex-col items-center gap-6 bg-slate-900/50 p-8 rounded-3xl border border-slate-800 shadow-2xl"
        >
          <div className="w-20 h-20 bg-violet-600/20 rounded-full flex items-center justify-center mb-2">
            <Mic2 size={40} className="text-violet-500" />
          </div>

          <div className="text-center w-full">
            <h1 className="text-2xl font-bold text-slate-200 mb-2">
              {isEditing ? 'Edit your name' : "Who's singing?"}
            </h1>
            <p className="text-slate-400 text-sm mb-6">
              {isEditing
                ? 'Change your display name for the party.'
                : 'Enter your name so everyone knows who added the next banger.'}
            </p>

            <div className="relative w-full mb-6">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Your Name..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-violet-500 transition-colors shadow-inner text-lg"
                autoFocus
                required
                maxLength={20}
              />
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="submit"
                className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-4 rounded-xl active:scale-95 transition-all shadow-lg shadow-violet-900/50 cursor-pointer"
              >
                {isEditing ? 'Save Name' : 'Join Party'}
              </button>

              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-full text-slate-400 hover:text-white font-medium py-3 rounded-xl active:scale-95 transition-all cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[#0a0e17] text-white font-sans overflow-hidden select-none">
      {/* Header */}
      <div className="shrink-0 p-4 bg-slate-900/80 border-b border-slate-800 flex justify-between items-center z-20">
        <h1 className="font-bold text-lg text-violet-400 flex items-center gap-2">
          <Mic2 size={20} />
          Karakuki
        </h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setIsNameSet(false);
              setIsEditing(true);
            }}
            className="flex items-center gap-1.5 bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 px-2.5 py-1.5 rounded-lg active:scale-95 transition-all cursor-pointer text-slate-300 hover:text-white group"
            title="Edit Name"
          >
            <User size={12} className="text-violet-400" />
            <span className="text-xs font-medium truncate max-w-[70px]">{userName}</span>
            <Edit2 size={10} className="opacity-50 group-hover:opacity-100" />
          </button>
          <div className="h-4 w-px bg-slate-700"></div>

          <div className="flex items-center gap-2">
            <div
              className={
                'w-2 h-2 rounded-full ' +
                (status === 'connected' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse')
              }
            ></div>
            <div className="text-xs bg-slate-800 px-3 py-1 rounded-full text-slate-300 font-mono tracking-widest font-bold">
              {roomCode}
            </div>

            {/* Exit Party Button */}
            <button
              onClick={() => setShowExitConfirm(true)}
              className="ml-1 p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg active:scale-95 transition-all cursor-pointer"
              title="Exit Party"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-hidden p-4 pb-2 relative z-10 flex flex-col">
        {activeTab === 'search' && (
          <div className="flex flex-col gap-3 h-full">
            <form onSubmit={handleSearch} className="relative shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={20} />

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for a song..."
                className="w-full bg-slate-900/80 border border-slate-800 rounded-xl py-3 pl-10 pr-12 text-white focus:outline-none focus:border-violet-500 transition-colors shadow-inner"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1.5 active:scale-95 transition-all cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={18} />
                </button>
              )}
            </form>

            {/* Ask Karakuki AI Button */}
            <button
              type="button"
              onClick={() => setIsAIOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-violet-900/60 to-fuchsia-900/60 hover:from-violet-800/80 hover:to-fuchsia-800/80 border border-violet-500/30 hover:border-violet-500/60 rounded-xl text-white font-medium text-sm transition-all shadow-lg active:scale-98 cursor-pointer shrink-0"
            >
              <Sparkles size={16} className="text-violet-400" />
              <span>Ask Karakuki AI</span>
            </button>

            {errorMessage && (
              <div className="bg-red-500/20 border border-red-500 text-red-300 p-3 rounded-xl text-sm mb-2 shrink-0">
                <strong>Error:</strong> {errorMessage}
                <br />
                <span className="text-xs opacity-80">
                  Did the TV app save this Room Code in the Supabase 'rooms' table?
                </span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {isSearching ? (
                <div className="flex flex-col items-center justify-center h-48 text-violet-400">
                  <Loader2 size={32} className="animate-spin mb-3" />
                  <p className="text-sm font-medium text-slate-400">Searching YouTube...</p>
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map((video) => (
                  <div
                    key={video.id}
                    className="flex gap-3 bg-slate-900/50 p-2 rounded-xl border border-slate-800/80 items-center shadow-sm"
                  >
                    <div className="relative w-24 h-16 shrink-0 rounded-lg overflow-hidden bg-slate-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                      <div className="absolute bottom-1 right-1 bg-black/80 text-[10px] px-1.5 py-0.5 rounded text-white font-medium">
                        {formatDuration(video.duration)}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm text-slate-200 line-clamp-2 leading-snug">
                        {video.title}
                      </h4>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{video.channel}</p>
                    </div>

                    <button
                      onClick={() => addToQueue(video)}
                      disabled={isAdding === video.id}
                      className="shrink-0 w-10 h-10 bg-violet-600/20 text-violet-400 hover:bg-violet-600 hover:text-white rounded-full flex items-center justify-center active:scale-95 transition-all mr-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAdding === video.id ? (
                        <Loader2 size={20} className="animate-spin" />
                      ) : (
                        <Plus size={20} />
                      )}
                    </button>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-slate-800/50 rounded-xl bg-slate-900/30">
                  <Search size={32} className="text-slate-600 mb-3" />
                  <p className="text-slate-500 text-sm font-medium">Search results will appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'queue' && (
          <div className="flex flex-col h-full">
            <h2 className="text-xl font-bold text-slate-200 mb-4 shrink-0">Up Next</h2>
            {queue.length > 0 ? (
              <Reorder.Group
                axis="y"
                values={queue}
                onReorder={handleReorder}
                className="flex-1 overflow-y-auto pr-1 space-y-3"
              >
                {queue.map((item, idx) => (
                  <QueueRow
                    key={item.id}
                    item={item}
                    idx={idx}
                    userName={userName}
                    isPlaying={item.status === 'playing'}
                    onRemove={removeFromQueue}
                  />
                ))}
              </Reorder.Group>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-800/50 rounded-xl bg-slate-900/30 min-h-[200px]">
                <ListMusic size={32} className="text-slate-600 mb-3" />
                <p className="text-slate-500 text-sm font-medium">The queue is empty.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stacked Player */}
      <div className="shrink-0 w-full px-4 mb-4 z-20">
        <div className="bg-slate-900/95 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-4 shadow-xl backdrop-blur-md">
          <div className="text-center overflow-hidden px-2">
            <p className="text-base font-bold truncate text-slate-200">
              {queue.find((q) => q.status === 'playing')?.title || 'Nothing playing'}
            </p>
            <p className="text-sm text-slate-400 truncate">
              {queue.find((q) => q.status === 'playing')
                ? `Added by ${queue.find((q) => q.status === 'playing')?.added_by}`
                : queue.find((q) => q.status === 'pending')
                ? `Up next: ${queue.find((q) => q.status === 'pending')?.title}`
                : 'Queue is empty'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-8">
            <button
              onClick={() => sendControl('replay')}
              className="p-2 text-slate-400 hover:text-slate-200 active:scale-95 transition-all cursor-pointer"
            >
              <RotateCcw size={24} />
            </button>

            <button
              onClick={() => sendControl(isPlaying ? 'pause' : 'play')}
              className="p-3.5 bg-violet-600 hover:bg-violet-500 rounded-full active:scale-95 transition-all cursor-pointer shadow-lg shadow-violet-900/50"
            >
              {isPlaying ? <Pause size={22} className="text-white" /> : <Play size={22} className="text-white ml-1" />}
            </button>

            <button
              onClick={() => sendControl('next')}
              className="p-2 text-slate-400 hover:text-slate-200 active:scale-95 transition-all cursor-pointer"
            >
              <SkipForward size={24} />
            </button>
          </div>
          <div className="flex items-center gap-3 px-2">
            <Volume2 size={18} className="text-slate-500 shrink-0" />
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(e) => sendVolume(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Bottom Navigation Tabs */}
      <div className="shrink-0 w-full bg-slate-900/95 border-t border-slate-800 flex justify-around py-3 px-4 z-50 backdrop-blur-md">
        <button
          onClick={() => setActiveTab('search')}
          className={
            'flex-1 flex flex-col items-center gap-1 py-2 active:scale-95 transition-colors cursor-pointer ' +
            (activeTab === 'search' ? 'text-violet-400' : 'text-slate-500 hover:text-slate-300')
          }
        >
          <Search size={22} />
          <span className="text-[10px] font-medium">Search</span>
        </button>

        <button
          onClick={() => setActiveTab('queue')}
          className={
            'flex-1 flex flex-col items-center gap-1 py-2 active:scale-95 transition-colors cursor-pointer ' +
            (activeTab === 'queue' ? 'text-violet-400' : 'text-slate-500 hover:text-slate-300')
          }
        >
          <ListMusic size={22} />
          <span className="text-[10px] font-medium">Queue</span>
        </button>
      </div>

      {/* AI Assistant Modal */}
      {roomCode && (
        <AIAssistant
          isOpen={isAIOpen}
          roomCode={roomCode}
          onClose={() => setIsAIOpen(false)}
          onAddToQueue={handleAIAddToQueue}
        />
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl flex flex-col items-center text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mb-4">
              <LogOut size={32} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Leave Party?</h3>
            <p className="text-slate-400 text-sm mb-6">
              You will need to scan the QR code or enter the PIN to rejoin the room.
            </p>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-medium py-3 rounded-xl transition-all cursor-pointer active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  window.location.href = '/remote';
                }}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-medium py-3 rounded-xl transition-all cursor-pointer shadow-lg shadow-red-900/20 active:scale-95"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RemotePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#0a0e17] text-white">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <Mic2 size={32} className="text-violet-500" />
            <p>Connecting to room...</p>
          </div>
        </div>
      }
    >
      <RemoteContent />
    </Suspense>
  );
}