import Link from 'next/link';
import { Mic2, Tv, Smartphone, Sparkles, Zap, Users } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0e17] text-white flex flex-col font-sans selection:bg-violet-500/30">
      
      {/* Navbar */}
      <nav className="w-full p-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-2 text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">
          <Mic2 size={24} className="text-violet-400" />
          Karakuki
        </div>
        <div className="flex gap-4">
          <Link 
            href="/remote" 
            className="text-sm font-medium text-slate-300 hover:text-white transition-colors py-2 px-4"
          >
            Join Room
          </Link>
          <Link 
            href="/tv" 
            className="text-sm font-bold bg-violet-600/20 text-violet-400 hover:bg-violet-600 hover:text-white border border-violet-500/30 py-2 px-5 rounded-full transition-all"
          >
            Host Party
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 relative max-w-5xl mx-auto w-full py-20">
        
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-violet-900/20 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/50 border border-slate-700/50 text-cyan-400 text-xs font-bold tracking-widest uppercase mb-8 z-10">
          <Sparkles size={14} />
          The Ultimate Smart Karaoke
        </div>

        <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-6 text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-slate-500 z-10 leading-tight">
          Turn any screen into a <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400">
            karaoke stage.
          </span>
        </h1>

        <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl z-10 font-medium">
          No apps to download. No bulky songbooks. Just connect your TV, scan the QR code, and let your friends control the queue directly from their phones.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 z-10 w-full sm:w-auto">
          <Link 
            href="/tv" 
            className="flex items-center justify-center gap-3 bg-violet-600 hover:bg-violet-500 text-white px-8 py-4 rounded-2xl font-bold text-lg transition-all shadow-[0_0_30px_rgba(139,92,246,0.3)] active:scale-95"
          >
            <Tv size={24} />
            Start Hosting
          </Link>
          
          <Link 
            href="/remote" 
            className="flex items-center justify-center gap-3 bg-slate-800 hover:bg-slate-700 text-white px-8 py-4 rounded-2xl font-bold text-lg transition-all border border-slate-700 hover:border-slate-600 active:scale-95"
          >
            <Smartphone size={24} />
            Join a Party
          </Link>
        </div>
      </main>

      {/* Features Section */}
      <section className="bg-slate-900/50 border-t border-slate-800 py-24">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="flex flex-col items-center text-center p-6 bg-slate-900 rounded-3xl border border-slate-800 shadow-lg">
            <div className="w-14 h-14 bg-cyan-500/10 text-cyan-400 flex items-center justify-center rounded-2xl mb-6">
              <Zap size={28} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Instant Sync</h3>
            <p className="text-slate-400 text-sm">
              Real-time database connections mean the second you tap play, pause, or skip on your phone, the TV responds instantly.
            </p>
          </div>

          <div className="flex flex-col items-center text-center p-6 bg-slate-900 rounded-3xl border border-slate-800 shadow-lg">
            <div className="w-14 h-14 bg-violet-500/10 text-violet-400 flex items-center justify-center rounded-2xl mb-6">
              <Users size={28} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Multiplayer Queue</h3>
            <p className="text-slate-400 text-sm">
              Everyone in the room can connect and add their favorite tracks to a shared, drag-and-drop queue.
            </p>
          </div>

          <div className="flex flex-col items-center text-center p-6 bg-slate-900 rounded-3xl border border-slate-800 shadow-lg">
            <div className="w-14 h-14 bg-fuchsia-500/10 text-fuchsia-400 flex items-center justify-center rounded-2xl mb-6">
              <Mic2 size={28} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Endless Library</h3>
            <p className="text-slate-400 text-sm">
              Powered by YouTube search, giving you access to millions of instrumentals, lyric videos, and acoustic covers.
            </p>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-8 text-slate-600 text-sm border-t border-slate-900 bg-[#0a0e17]">
        <p>© {new Date().getFullYear()} Karakuki. Built for late-night singing.</p>
      </footer>
    </div>
  );
}