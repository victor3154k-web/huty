import { motion, AnimatePresence } from "motion/react";
import { 
  Moon, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Settings, 
  Plus,
  Trash2,
  ExternalLink,
  Tv,
  Layers,
  Shield,
  Heart,
  Star,
  Lock
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import Hls from "hls.js";

interface Stream {
  id: string;
  name: string;
  url: string;
}

const DEFAULT_STREAMS: Stream[] = [];
const DEFAULT_SECRET_STREAMS: Stream[] = [];
const EMPTY_STREAM: Stream = { id: "0", name: "Nenhum Canal", url: "" };

export default function App() {
  const [normalStreams, setNormalStreams] = useState<Stream[]>(DEFAULT_STREAMS);
  const [secretStreams, setSecretStreams] = useState<Stream[]>(DEFAULT_SECRET_STREAMS);
  const [currentNormalStream, setCurrentNormalStream] = useState<Stream>(EMPTY_STREAM);
  const [currentSecretStream, setCurrentSecretStream] = useState<Stream>(EMPTY_STREAM);
  
  const [newStreamName, setNewStreamName] = useState("");
  const [newStreamUrl, setNewStreamUrl] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);

  const [isSecretMode, setIsSecretMode] = useState(false);
  const [showFavoritesDrawer, setShowFavoritesDrawer] = useState(false);
  const [secretFavorites, setSecretFavorites] = useState<Stream[]>(() => {
    const saved = localStorage.getItem("secret_favorites");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("secret_favorites", JSON.stringify(secretFavorites));
  }, [secretFavorites]);

  const toggleFavorite = (stream: Stream) => {
    setSecretFavorites(prev => {
      const isFav = prev.find(f => f.id === stream.id);
      if (isFav) return prev.filter(f => f.id !== stream.id);
      return [...prev, stream];
    });
  };

  const streams = isSecretMode ? secretStreams : normalStreams;
  const currentStream = isSecretMode ? currentSecretStream : currentNormalStream;
  
  const updateStreams = (newStreams: Stream[]) => {
    if (isSecretMode) setSecretStreams(newStreams);
    else setNormalStreams(newStreams);
  };

  const updateCurrentStream = (stream: Stream) => {
    if (isSecretMode) setCurrentSecretStream(stream);
    else setCurrentNormalStream(stream);
  };

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [storedPassword, setStoredPassword] = useState<string | null>(localStorage.getItem("secret_pwd"));
  const [isSettingPassword, setIsSettingPassword] = useState(!localStorage.getItem("secret_pwd"));

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const accentClass = isSecretMode ? "text-red-500" : "text-amoled-accent";
  const accentBgClass = isSecretMode ? "bg-red-500" : "bg-amoled-accent";

  const [holdProgress, setHoldProgress] = useState(0);
  const holdInterval = useRef<NodeJS.Timeout | null>(null);

  const handlePressStart = () => {
    setHoldProgress(0);
    holdInterval.current = setInterval(() => {
      setHoldProgress(prev => {
        if (prev >= 100) {
          if (holdInterval.current) clearInterval(holdInterval.current);
          setShowPasswordModal(true);
          setPasswordInput("");
          setIsSettingPassword(!localStorage.getItem("secret_pwd"));
          return 0;
        }
        return prev + 1;
      });
    }, 30);
  };

  const handlePressEnd = () => {
    if (holdInterval.current) {
      clearInterval(holdInterval.current);
      holdInterval.current = null;
    }
    setHoldProgress(0);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSettingPassword) {
      localStorage.setItem("secret_pwd", passwordInput);
      setStoredPassword(passwordInput);
      setIsSettingPassword(false);
      setPasswordInput("");
      if (isSecretMode) {
        setShowPasswordModal(false);
        alert("Senha alterada com sucesso!");
      } else {
        alert("Senha criada com sucesso! Agora digite-a para entrar.");
      }
    } else {
      if (passwordInput === storedPassword) {
        setIsSecretMode(!isSecretMode);
        setShowPasswordModal(false);
        setPasswordInput("");
      } else {
        alert("Senha incorreta!");
      }
    }
  };

  useEffect(() => {
    if (videoRef.current && currentStream.url) {
      const video = videoRef.current;
      if (Hls.isSupported()) {
        if (hlsRef.current) hlsRef.current.destroy();
        const hls = new Hls();
        hls.loadSource(currentStream.url);
        hls.attachMedia(video);
        hlsRef.current = hls;
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(e => console.log("Autoplay blocked:", e));
          setIsPlaying(true);
        });
        hls.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR: hls.startLoad(); break;
              case Hls.ErrorTypes.MEDIA_ERROR: hls.recoverMediaError(); break;
              default: hls.destroy(); break;
            }
          }
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = currentStream.url;
        video.addEventListener("loadedmetadata", () => {
          video.play().catch(e => console.log("Autoplay blocked:", e));
          setIsPlaying(true);
        });
      }
    }
    return () => { if (hlsRef.current) hlsRef.current.destroy(); };
  }, [currentStream]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const addStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (newStreamName && newStreamUrl) {
      const newStream = { id: Date.now().toString(), name: newStreamName, url: newStreamUrl };
      updateStreams([...streams, newStream]);
      setNewStreamName(""); setNewStreamUrl(""); setShowAddModal(false);
    }
  };

  const deleteStream = (id: string) => {
    const updatedStreams = streams.filter(s => s.id !== id);
    updateStreams(updatedStreams);
    if (currentStream.id === id) {
      if (updatedStreams.length > 0) updateCurrentStream(updatedStreams[0]);
      else updateCurrentStream(EMPTY_STREAM);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white font-sans">
      <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 ${accentBgClass} rounded-lg flex items-center justify-center transition-colors duration-500`}>
              <Tv className="w-5 h-5 text-black" />
            </div>
            <span className="font-display font-semibold text-xl tracking-tight">
              {isSecretMode ? 'Hot' : 'Classic'}
              <span className={`${accentClass} transition-colors duration-500`}>HLS</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            {isSecretMode && (
              <button onClick={() => setShowFavoritesDrawer(true)} className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full text-xs font-bold text-red-500 hover:bg-red-500/20 transition-colors uppercase tracking-wider">
                <Star className="w-4 h-4" /> Favoritos
              </button>
            )}
            {isSecretMode && (
              <button onClick={() => { setIsSettingPassword(true); setShowPasswordModal(true); setPasswordInput(""); }} className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-white/10 rounded-full text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors uppercase tracking-wider">
                <Lock className="w-4 h-4" /> Senha
              </button>
            )}
            {isSecretMode && (
              <button onClick={() => setIsSecretMode(false)} className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full text-xs font-bold text-red-500 hover:bg-red-500/20 transition-colors uppercase tracking-wider">
                Voltar Player Livre
              </button>
            )}
            <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-white/10 rounded-full text-sm font-semibold hover:bg-zinc-800 transition-colors">
              <Plus className="w-4 h-4" /> Adicionar Canal
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-grow pt-24 pb-20 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className={isSecretMode ? "secret-border-container" : ""}>
              {isSecretMode && <div className="secret-emoji top">💋 &nbsp; &nbsp; 🔥</div>}
              {isSecretMode && <div className="secret-emoji bottom">💋 &nbsp; &nbsp; 🔥</div>}
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative aspect-video bg-zinc-950 rounded-3xl overflow-hidden border border-white/5 shadow-2xl group">
                <video ref={videoRef} className="w-full h-full object-contain" onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} />
                <button onClick={() => videoRef.current?.requestFullscreen()} className="absolute top-4 right-4 p-3 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl hover:bg-black/60 transition-all z-20 md:hidden">
                  <Maximize className="w-5 h-5" />
                </button>
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <button onClick={togglePlay} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                      </button>
                      <div className="flex items-center gap-2 group/volume">
                        <button onClick={toggleMute} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                          {isMuted || volume === 0 ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                        </button>
                        <input type="range" min="0" max="1" step="0.1" value={volume} onChange={handleVolumeChange} className={`w-20 h-1 bg-zinc-700 rounded-full appearance-none cursor-pointer ${isSecretMode ? 'accent-red-500' : 'accent-amoled-accent'}`} />
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <button className="p-2 hover:bg-white/10 rounded-full transition-colors"><Settings className="w-6 h-6" /></button>
                      <button onClick={() => videoRef.current?.requestFullscreen()} className="p-2 hover:bg-white/10 rounded-full transition-colors"><Maximize className="w-6 h-6" /></button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="flex items-center justify-between p-6 amoled-card">
              <div>
                <h1 className="text-2xl font-bold mb-1">{currentStream.name}</h1>
                <p className="text-zinc-500 text-sm font-mono truncate max-w-md">{currentStream.url}</p>
              </div>
              <div className="flex gap-2">
                {isSecretMode && (
                  <button onClick={() => toggleFavorite(currentStream)} className={`p-3 rounded-xl transition-all ${secretFavorites.find(f => f.id === currentStream.id) ? 'bg-red-500 text-black' : 'bg-zinc-900 text-zinc-500 hover:bg-red-500/20 hover:text-red-500'}`}>
                    <Heart className={`w-5 h-5 ${secretFavorites.find(f => f.id === currentStream.id) ? 'fill-current' : ''}`} />
                  </button>
                )}
                <button onClick={() => deleteStream(currentStream.id)} className="p-3 bg-zinc-900 rounded-xl hover:bg-red-500/20 hover:text-red-500 transition-colors"><Trash2 className="w-5 h-5" /></button>
                <button onClick={() => videoRef.current?.requestFullscreen()} className="p-3 bg-zinc-900 rounded-xl hover:bg-zinc-800 transition-colors"><Maximize className="w-5 h-5" /></button>
                <button className="p-3 bg-zinc-900 rounded-xl hover:bg-zinc-800 transition-colors"><ExternalLink className="w-5 h-5" /></button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Layers className={`w-5 h-5 ${accentClass} transition-colors duration-500`} /> Canais Disponíveis
            </h2>
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {streams.map((stream) => (
                <div key={stream.id} className={isSecretMode ? "secret-border-container !rounded-2xl" : ""}>
                  {isSecretMode && <div className="secret-emoji top !text-[10px] !top-[-12px]">💋 &nbsp; 🔥</div>}
                  {isSecretMode && <div className="secret-emoji bottom !text-[10px] !bottom-[-12px]">💋 &nbsp; 🔥</div>}
                  <motion.div layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className={`group flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${currentStream.id === stream.id ? `${isSecretMode ? 'bg-red-500/10 border-red-500/30' : 'bg-amoled-accent/10 border-amoled-accent/30'}` : 'bg-zinc-950 border-white/5 hover:border-white/10'}`} onClick={() => updateCurrentStream(stream)}>
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-500 ${currentStream.id === stream.id ? `${accentBgClass} text-black` : 'bg-zinc-900 text-zinc-500'}`}><Play className="w-4 h-4" /></div>
                      <div>
                        <h3 className={`font-medium ${currentStream.id === stream.id ? 'text-white' : 'text-zinc-300'}`}>{stream.name}</h3>
                        <p className="text-xs text-zinc-600 truncate w-40">HLS Stream</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isSecretMode && (
                        <button onClick={(e) => { e.stopPropagation(); toggleFavorite(stream); }} className={`p-2 transition-all ${secretFavorites.find(f => f.id === stream.id) ? 'text-red-500' : 'text-zinc-500 hover:text-red-500'}`}>
                          <Heart className={`w-4 h-4 ${secretFavorites.find(f => f.id === stream.id) ? 'fill-current' : ''}`} />
                        </button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); updateCurrentStream(stream); setTimeout(() => { videoRef.current?.requestFullscreen(); }, 200); }} className={`p-2 text-zinc-500 hover:${accentClass} transition-all`}><Maximize className="w-4 h-4" /></button>
                      <button onClick={(e) => { e.stopPropagation(); deleteStream(stream.id); }} className="p-2 text-zinc-500 hover:text-red-500 transition-all"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAddModal(false)} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative w-full max-w-md bg-zinc-950 border border-white/10 rounded-[2rem] p-8 shadow-2xl">
              <h2 className="text-2xl font-bold mb-6">Novo Canal</h2>
              <form onSubmit={addStream} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Nome do Canal</label>
                  <input type="text" required value={newStreamName} onChange={(e) => setNewStreamName(e.target.value)} placeholder="Ex: Minha Live" className={`w-full bg-black border border-white/5 rounded-xl p-4 text-white focus:border-${isSecretMode ? 'red-500' : 'emerald-500'} outline-none transition-colors`} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">URL do Stream (.m3u8)</label>
                  <input type="url" required value={newStreamUrl} onChange={(e) => setNewStreamUrl(e.target.value)} placeholder="https://exemplo.com/stream.m3u8" className={`w-full bg-black border border-white/5 rounded-xl p-4 text-white focus:border-${isSecretMode ? 'red-500' : 'emerald-500'} outline-none transition-colors`} />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-4 bg-zinc-900 rounded-2xl font-bold hover:bg-zinc-800 transition-colors">Cancelar</button>
                  <button type="submit" className={`flex-1 py-4 ${accentBgClass} text-black rounded-2xl font-bold hover:scale-105 transition-transform`}>Adicionar</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSecretMode && showFavoritesDrawer && (
          <div className="fixed inset-0 z-[120] flex justify-end">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowFavoritesDrawer(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} className="relative w-full max-w-sm bg-zinc-950 border-l border-white/10 h-full p-8 shadow-2xl flex flex-col">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold flex items-center gap-2 text-red-500"><Star className="w-6 h-6" /> Favoritos</h2>
                <button onClick={() => setShowFavoritesDrawer(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><Plus className="w-6 h-6 rotate-45" /></button>
              </div>
              <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar space-y-4">
                {secretFavorites.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 text-zinc-600">
                    <Heart className="w-12 h-12 mb-4 opacity-10" />
                    <p>Sua lista está vazia</p>
                  </div>
                ) : (
                  secretFavorites.map((stream) => (
                    <motion.div key={`drawer-fav-${stream.id}`} layout className={`group flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${currentStream.id === stream.id ? 'bg-red-500/10 border-red-500/30' : 'bg-zinc-900/50 border-white/5 hover:border-white/10'}`} onClick={() => { updateCurrentStream(stream); setShowFavoritesDrawer(false); }}>
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${currentStream.id === stream.id ? 'bg-red-500 text-black' : 'bg-zinc-800 text-zinc-500'}`}><Play className="w-4 h-4" /></div>
                        <div className="min-w-0">
                          <h3 className="font-medium truncate text-zinc-200">{stream.name}</h3>
                        </div>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); toggleFavorite(stream); }} className="p-2 text-red-500 hover:scale-110 transition-transform"><Heart className="w-5 h-5 fill-current" /></button>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPasswordModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowPasswordModal(false)} className="absolute inset-0 bg-black/90 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative w-full max-w-md bg-zinc-950 border border-white/10 rounded-[2rem] p-8 shadow-2xl">
              <div className="text-center mb-8">
                <div className={`w-16 h-16 ${accentBgClass} rounded-2xl flex items-center justify-center mx-auto mb-4`}><Shield className="w-8 h-8 text-black" /></div>
                <h2 className="text-2xl font-bold">{isSettingPassword ? "Crie uma Senha" : "Área Restrita"}</h2>
              </div>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <input type="password" required autoFocus value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="••••••••" className={`w-full bg-black border border-white/5 rounded-xl p-4 text-white text-center text-2xl tracking-[0.5em] focus:border-${isSecretMode ? 'red-500' : 'emerald-500'} outline-none transition-colors`} />
                <button type="submit" className={`w-full py-4 ${accentBgClass} text-black rounded-2xl font-bold hover:scale-105 transition-transform`}>{isSettingPassword ? "Salvar Senha" : "Entrar"}</button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="border-t border-white/5 py-8 px-6 bg-black">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Tv className={`w-4 h-4 ${accentClass}`} />
            <span className="font-display font-semibold text-sm">{isSecretMode ? 'Hot' : 'Classic'} HLS</span>
          </div>
          <div className="relative">
            <p onMouseDown={handlePressStart} onMouseUp={handlePressEnd} onMouseLeave={handlePressEnd} onTouchStart={handlePressStart} onTouchEnd={handlePressEnd} className="text-zinc-600 text-xs cursor-default select-none relative z-10">Minimalist HLS Player © 2024</p>
            {holdProgress > 0 && <div className="absolute bottom-0 left-0 h-[1px] bg-white/20 transition-all duration-300" style={{ width: `${holdProgress}%` }} />}
          </div>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #18181b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #27272a; }
      `}</style>
    </div>
  );
}
