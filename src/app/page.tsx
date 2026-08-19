import Link from 'next/link';
import { Mic2, Tv, Smartphone, Sparkles, Zap, Users, Music2, Disc3 } from 'lucide-react';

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
          AI-Powered Karaoke Experience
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
      <section className="max-w-6xl mx-auto px-6 pb-20 w-full relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Feature 1: AI DJ Assistant */}
          <div className="p-6 rounded-3xl bg-[#0F1424]/90 border border-purple-500/30 relative overflow-hidden group hover:border-purple-500/60 transition-all shadow-xl">
            <div className="absolute top-0 right-0 w-28 h-28 bg-purple-600/10 blur-2xl group-hover:bg-purple-600/20 transition-all" />
            <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 mb-5">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">AI DJ Assistant</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Describe your mood, era, or difficulty in plain English or Tagalog. Karakuki AI curates matching instrumental tracks instantly.
            </p>
          </div>

          {/* Feature 2: Instant Sync */}
          <div className="p-6 rounded-3xl bg-[#0F1424]/90 border border-gray-800/80 hover:border-gray-700 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
              <Disc3 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Instant Sync</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Real-time room synchronization ensures commands, skips, and volume tweaks from any phone reflect on the screen in milliseconds.
            </p>
          </div>

          {/* Feature 3: Multiplayer Queue */}
          <div className="p-6 rounded-3xl bg-[#0F1424]/90 border border-gray-800/80 hover:border-gray-700 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-5">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Multiplayer Queue</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Everyone in the room can add songs, reorder priorities, and view what’s up next right from their own mobile browser.
            </p>
          </div>

          {/* Feature 4: Verified Backing Tracks */}
          <div className="p-6 rounded-3xl bg-[#0F1424]/90 border border-gray-800/80 hover:border-gray-700 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400 mb-5">
              <Music2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Pure Karaoke Tracks</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Automated video verification filters out official music videos and standard lyrics to deliver clean, embeddable karaoke backings.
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