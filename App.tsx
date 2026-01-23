
import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  Timestamp,
  updateDoc,
  arrayUnion
} from 'firebase/firestore';
import { 
  Flame, 
  LogOut, 
  Loader2, 
  Users, 
  Search, 
  Activity, 
  Calendar, 
  ChevronRight, 
  ArrowLeft, 
  Home, 
  Dumbbell, 
  Utensils, 
  Camera, 
  Footprints, 
  TrendingUp, 
  Moon, 
  Zap, 
  CheckCircle2, 
  Plus, 
  Save, 
  ShieldCheck, 
  User as UserIcon,
  Video,
  Trash2,
  FileText
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

// --- CONFIGURAZIONE FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyD8XrvHGte9AqczdrNwLCYtOlJZIAwYD9k",
  authDomain: "fitpro-v2.firebaseapp.com",
  projectId: "fitpro-v2",
  storageBucket: "fitpro-v2.firebasestorage.app",
  messagingSenderId: "418352664121",
  appId: "1:418352664121:web:bc33219b8d97143f7907e8"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- TIPI ---
enum UserRole { PT = 'PT', CLIENT = 'CLIENT' }

interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  photoURL?: string;
  onboardingComplete: boolean;
}

interface Exercise {
  id: string;
  title: string;
  sets: number;
  reps: string;
  rpe: number;
  videoUrl: string;
  muscleGroup: string;
  notes?: string;
}

interface TrainingSplit {
  id: string;
  name: string;
  dayOfWeek: number;
  exercises: Exercise[];
}

interface DailyMetric {
  steps: number;
  weight: number;
  sleep: number;
  stress: number;
  energy: number;
  date: string;
}

// --- COMPONENTI UI INTERNI ---

const LoadingScreen = () => (
  <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
    <Loader2 className="w-12 h-12 text-[#c6ff00] animate-spin" />
  </div>
);

const LoginScreen = ({ onLogin, error }: { onLogin: () => void, error: string | null }) => (
  <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center">
    <div className="relative mb-12">
      <div className="absolute inset-0 bg-[#c6ff00] blur-[100px] opacity-10 rounded-full animate-pulse"></div>
      <div className="relative w-24 h-24 bg-gradient-to-br from-[#c6ff00] to-[#80ff00] rounded-[2rem] flex items-center justify-center rotate-6 shadow-[0_0_30px_rgba(198,255,0,0.3)]">
        <Flame size={56} className="text-black -rotate-6" />
      </div>
    </div>
    <h1 className="text-6xl font-black text-white mb-2 tracking-tighter italic">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
    <p className="text-gray-500 text-lg mb-12 font-medium max-w-xs">Performance Coaching Ecosystem.</p>
    {error && <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs">{error}</div>}
    <button onClick={onLogin} className="w-full max-w-sm py-5 bg-white text-black font-black rounded-2xl flex items-center justify-center gap-4 hover:opacity-90 transition-all shadow-xl">
      <img src="https://www.google.com/favicon.ico" className="w-6 h-6" alt="Google" /> ACCEDI CON GOOGLE
    </button>
  </div>
);

const OnboardingScreen = ({ onComplete }: { onComplete: (role: UserRole) => void }) => (
  <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-700">
    <h2 className="text-5xl font-black text-white mb-4 tracking-tighter">IDENTITÀ</h2>
    <p className="text-gray-500 mb-16 text-[10px] tracking-[0.3em] uppercase">Seleziona il tuo ruolo</p>
    <div className="w-full max-w-md space-y-6">
      <button onClick={() => onComplete(UserRole.PT)} className="w-full p-8 bg-[#1a1a1a] rounded-[2.5rem] border border-white/5 hover:border-[#c6ff00] transition-all text-left group">
        <ShieldCheck size={32} className="text-[#c6ff00] mb-4" />
        <h4 className="text-2xl font-black text-white mb-2">Personal Trainer</h4>
        <p className="text-gray-500 text-sm">Gestisci atleti e monitora performance.</p>
      </button>
      <button onClick={() => onComplete(UserRole.CLIENT)} className="w-full p-8 bg-[#1a1a1a] rounded-[2.5rem] border border-white/5 hover:border-blue-500 transition-all text-left group">
        <UserIcon size={32} className="text-blue-400 mb-4" />
        <h4 className="text-2xl font-black text-white mb-2">Atleta / Cliente</h4>
        <p className="text-gray-500 text-sm">Traccia allenamenti e check-in.</p>
      </button>
    </div>
  </div>
);

// --- COMPONENTE DASHBOARD PERSONAL TRAINER ---

const PTView = ({ coach }: { coach: UserProfile }) => {
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'monitor' | 'program'>('monitor');

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", UserRole.CLIENT));
    return onSnapshot(q, (snapshot) => {
      setClients(snapshot.docs.map(doc => doc.data() as UserProfile));
    });
  }, []);

  if (selectedClientId) {
    const client = clients.find(c => c.uid === selectedClientId);
    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <header className="px-8 py-4 bg-[#111] border-b border-white/5 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-6">
            <button onClick={() => setSelectedClientId(null)} className="p-2 hover:bg-white/5 rounded-xl transition-all"><ArrowLeft size={20} /></button>
            <div className="flex items-center gap-4">
              <img src={client?.photoURL} className="w-10 h-10 rounded-full border border-[#c6ff00]/20" />
              <div><h2 className="font-black text-lg">{client?.name}</h2><p className="text-[10px] text-[#c6ff00] font-bold uppercase tracking-widest italic">Monitoring Active</p></div>
            </div>
          </div>
          <nav className="flex gap-2 bg-black/40 p-1 rounded-xl">
            <button onClick={() => setActiveTab('monitor')} className={`px-6 py-2 text-[10px] font-black rounded-lg transition-all ${activeTab === 'monitor' ? 'bg-[#c6ff00] text-black' : 'text-gray-500'}`}>ANALISI</button>
            <button onClick={() => setActiveTab('program')} className={`px-6 py-2 text-[10px] font-black rounded-lg transition-all ${activeTab === 'program' ? 'bg-[#c6ff00] text-black' : 'text-gray-500'}`}>PROGRAMMA</button>
          </nav>
        </header>

        <main className="p-8 max-w-6xl mx-auto">
          {activeTab === 'monitor' ? (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {[
                    { l: 'Peso Attuale', v: '82.4 kg', s: '-0.5kg sett.', c: 'text-[#c6ff00]', i: <TrendingUp size={16}/> },
                    { l: 'Media Passi', v: '10,230', s: 'Target: 10k', c: 'text-blue-400', i: <Footprints size={16}/> },
                    { l: 'Qualità Sonno', v: '7.5/10', s: 'Stabile', c: 'text-indigo-400', i: <Moon size={16}/> },
                    { l: 'Energia', v: '8/10', s: 'Ottima', c: 'text-orange-500', i: <Flame size={16}/> },
                  ].map(stat => (
                    <div key={stat.l} className="bg-[#1a1a1a] p-6 rounded-3xl border border-white/5 shadow-xl">
                      <div className={`p-2 bg-white/5 w-fit rounded-lg mb-4 ${stat.c}`}>{stat.i}</div>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{stat.l}</p>
                      <p className={`text-2xl font-black ${stat.c}`}>{stat.v}</p>
                    </div>
                  ))}
               </div>
               <div className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5">
                  <h3 className="text-xl font-black mb-6 flex items-center gap-2 italic"><Camera size={20} className="text-[#c6ff00]"/> Gallery Check-in</h3>
                  <div className="grid grid-cols-3 gap-4">
                     {['Front', 'Side', 'Back'].map(view => (
                       <div key={view} className="aspect-[3/4] bg-black rounded-2xl overflow-hidden border border-white/5 relative group">
                         <img src={`https://picsum.photos/400/600?random=${view}`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                         <div className="absolute bottom-4 left-4 font-black text-[10px] uppercase tracking-widest">{view}</div>
                       </div>
                     ))}
                  </div>
               </div>
            </div>
          ) : (
            <div className="animate-in slide-in-from-right-4 duration-500">
               <div className="flex justify-between items-center mb-8">
                  <h2 className="text-3xl font-black italic">SCHEDA ALLENAMENTO</h2>
                  <button className="px-6 py-3 bg-[#c6ff00] text-black font-black rounded-xl text-xs flex items-center gap-2"><Save size={16}/> SALVA SCHEDA</button>
               </div>
               <div className="space-y-6">
                  {['Lunedì - Push', 'Mercoledì - Pull', 'Venerdì - Legs'].map(split => (
                    <div key={split} className="bg-[#1a1a1a] p-8 rounded-[2rem] border border-white/5">
                      <h4 className="font-black text-xl mb-4 text-[#c6ff00] italic uppercase">{split}</h4>
                      <div className="space-y-3">
                        {[1, 2, 3].map(ex => (
                          <div key={ex} className="flex gap-4 p-4 bg-black/20 rounded-xl border border-white/5 items-center">
                            <span className="text-gray-700 font-black text-lg">#{ex}</span>
                            <div className="flex-1">
                              <input placeholder="Nome Esercizio" className="bg-transparent border-b border-white/5 w-full outline-none py-1 font-bold text-sm" />
                            </div>
                            <div className="flex gap-2">
                               <input placeholder="Set" className="w-12 bg-black/40 text-center rounded-lg py-2 text-xs border border-white/5" />
                               <input placeholder="Rep" className="w-12 bg-black/40 text-center rounded-lg py-2 text-xs border border-white/5" />
                               <input placeholder="RPE" className="w-12 bg-black/40 text-center rounded-lg py-2 text-xs border border-white/5 text-[#c6ff00] font-bold" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
               </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-72 bg-[#111] border-r border-white/5 p-8 hidden md:flex flex-col">
        <h1 className="text-2xl font-black italic tracking-tighter mb-12">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
        <nav className="space-y-2 flex-1">
          <button className="w-full flex items-center gap-4 p-4 bg-[#c6ff00]/10 text-[#c6ff00] rounded-2xl font-black text-sm"><Users size={20}/> Atleti</button>
          <button className="w-full flex items-center gap-4 p-4 text-gray-500 hover:text-white rounded-2xl font-black text-sm transition-all"><Calendar size={20}/> Agenda</button>
        </nav>
        <div className="pt-8 border-t border-white/5 flex items-center gap-4">
           <img src={coach.photoURL} className="w-10 h-10 rounded-xl" />
           <div className="overflow-hidden"><p className="font-bold truncate text-sm">{coach.name}</p><p className="text-[10px] text-[#c6ff00] font-black uppercase">Coach</p></div>
        </div>
      </aside>

      <main className="flex-1 p-8 md:p-12 overflow-y-auto">
        <header className="flex justify-between items-end mb-12">
          <div><h2 className="text-4xl font-black tracking-tight mb-2">Atleti Attivi</h2><p className="text-gray-500 font-medium">Gestisci i tuoi {clients.length} clienti.</p></div>
          <div className="relative"><Search size={18} className="absolute left-4 top-3 text-gray-600"/><input placeholder="Cerca..." className="bg-[#111] border border-white/5 rounded-2xl py-3 pl-12 pr-6 w-64 outline-none focus:border-[#c6ff00] font-bold" /></div>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map(c => (
            <button key={c.uid} onClick={() => setSelectedClientId(c.uid)} className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 hover:border-[#c6ff00]/40 transition-all text-left group">
              <div className="flex items-center gap-4 mb-6">
                <img src={c.photoURL} className="w-14 h-14 rounded-2xl border-2 border-transparent group-hover:border-[#c6ff00] transition-all" />
                <div><h4 className="font-black text-lg leading-tight">{c.name}</h4><p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">{c.email}</p></div>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-white/5"><span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2"><Activity size={12} className="text-[#c6ff00]"/> Status: Attivo</span><ChevronRight size={18} className="text-gray-700 group-hover:text-white" /></div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
};

// --- COMPONENTE DASHBOARD CLIENTE (MOBILE-FIRST) ---

const ClientView = ({ client }: { client: UserProfile }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'train' | 'food' | 'check'>('home');
  const [metric, setMetric] = useState<DailyMetric>({ steps: 0, weight: 0, sleep: 7, stress: 3, energy: 8, date: '' });

  const renderContent = () => {
    switch(activeTab) {
      case 'home':
        return (
          <div className="p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <header><p className="text-[#c6ff00] font-black text-[10px] uppercase tracking-[0.3em] mb-1">Overview</p><h1 className="text-4xl font-black">Ciao, {client.name.split(' ')[0]}</h1></header>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4">Passi</p>
                <input type="number" placeholder="0" className="bg-transparent text-3xl font-black w-full outline-none text-[#c6ff00]" />
                <div className="w-full bg-white/5 h-1 rounded-full mt-4"><div className="bg-[#c6ff00] h-1 rounded-full w-1/2" /></div>
              </div>
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4">Peso kg</p>
                <input type="number" step="0.1" placeholder="0.0" className="bg-transparent text-3xl font-black w-full outline-none text-blue-400" />
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 space-y-6">
              <h3 className="text-sm font-black text-gray-500 uppercase tracking-widest italic">Biometrics</h3>
              {['Sleep', 'Stress', 'Energy'].map(stat => (
                <div key={stat} className="space-y-3">
                  <div className="flex justify-between text-xs font-black uppercase"><span>{stat}</span><span className="text-[#c6ff00]">8/10</span></div>
                  <input type="range" min="1" max="10" className="w-full accent-[#c6ff00]" />
                </div>
              ))}
              <button className="w-full py-5 bg-[#c6ff00] text-black font-black rounded-2xl text-xs shadow-xl shadow-[#c6ff00]/10">SALVA CHECK-IN</button>
            </div>
          </div>
        );
      case 'train':
        return (
          <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4">
            <header><p className="text-blue-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1">Workout</p><h1 className="text-4xl font-black">Push Day A</h1></header>
            <div className="space-y-4">
              {[1, 2, 3].map(ex => (
                <div key={ex} className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-black rounded-xl border border-[#c6ff00]/20 flex items-center justify-center font-black text-[#c6ff00] italic text-xs">#{ex}</div>
                      <div><h4 className="font-black text-lg">Bench Press</h4><p className="text-[10px] text-gray-500 font-black uppercase">Target: Power</p></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                    <div className="bg-black/40 p-3 rounded-2xl border border-white/5"><p className="text-[9px] text-gray-600 font-black uppercase mb-1">Set</p><p className="font-black">4</p></div>
                    <div className="bg-black/40 p-3 rounded-2xl border border-white/5"><p className="text-[9px] text-gray-600 font-black uppercase mb-1">Rep</p><p className="font-black">6-8</p></div>
                    <div className="bg-black/40 p-3 rounded-2xl border border-white/5"><p className="text-[9px] text-gray-600 font-black uppercase mb-1">RPE</p><p className="font-black text-[#c6ff00]">9</p></div>
                  </div>
                  <button className="w-full py-3 bg-white/5 rounded-xl text-[10px] font-black uppercase text-gray-500 border border-white/5">Add Exercise Note</button>
                </div>
              ))}
              <button className="w-full py-6 bg-[#c6ff00] text-black font-black rounded-[2rem] text-lg shadow-xl shadow-[#c6ff00]/10">FINE ALLENAMENTO</button>
            </div>
          </div>
        );
      case 'food':
        return (
          <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4 text-center">
            <header className="text-left"><p className="text-orange-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1">Nutrition</p><h1 className="text-4xl font-black italic">Daily Targets</h1></header>
            <div className="bg-[#1a1a1a] p-10 rounded-[4rem] border border-white/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12"><Utensils size={100}/></div>
              <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Calories</p>
              <h2 className="text-7xl font-black italic tracking-tighter">2,450<span className="text-lg text-gray-600">kcal</span></h2>
              <div className="grid grid-cols-3 gap-4 mt-12">
                 {[ { l: 'Carbs', v: '280g', c: 'bg-blue-500' }, { l: 'Pro', v: '180g', c: 'bg-[#c6ff00]' }, { l: 'Fats', v: '65g', c: 'bg-orange-500' } ].map(m => (
                   <div key={m.l}><div className="w-full h-1 bg-white/5 rounded-full mb-2 overflow-hidden"><div className={`h-full ${m.c}`} style={{width: '70%'}} /></div><p className="text-[9px] font-black text-gray-600 uppercase mb-1">{m.l}</p><p className="font-black text-sm">{m.v}</p></div>
                 ))}
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 text-left">
               <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-6 italic">Integrazione</h3>
               {['Creatine 5g', 'Omega 3', 'Multivitamin'].map(supp => (
                 <div key={supp} className="flex items-center justify-between p-4 bg-black/20 rounded-2xl border border-white/5 mb-2"><span className="text-sm font-bold text-gray-300">{supp}</span><CheckCircle2 size={18} className="text-[#c6ff00]" /></div>
               ))}
            </div>
          </div>
        );
      case 'check':
        return (
          <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4">
            <header><p className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.3em] mb-1">Progress</p><h1 className="text-4xl font-black italic">Check-in</h1></header>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5">
               <div className="flex justify-between items-center mb-8"><h3 className="text-sm font-black text-gray-500 uppercase italic">Gallery</h3><button className="p-3 bg-[#c6ff00] text-black rounded-2xl"><Plus size={18}/></button></div>
               <div className="grid grid-cols-3 gap-4">
                  {['Front', 'Side', 'Back'].map(v => (
                    <div key={v} className="aspect-[3/4] bg-black rounded-2xl border border-white/5 flex flex-col items-center justify-center gap-2 group active:scale-95 transition-all"><Camera size={24} className="text-gray-800 group-hover:text-[#c6ff00]" /><span className="text-[8px] font-black text-gray-700 uppercase">{v}</span></div>
                  ))}
               </div>
            </div>
            <button className="w-full p-6 bg-[#1a1a1a] rounded-[2rem] border border-white/5 flex justify-between items-center group active:bg-white/5 transition-all"><span className="font-black text-xs uppercase text-gray-400">Storico Peso</span><ChevronRight size={18} className="text-gray-700" /></button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] safe-area-bottom">
      <div className="pb-28">{renderContent()}</div>
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#1a1a1a]/80 backdrop-blur-2xl border-t border-white/5 px-8 pt-4 pb-10 flex justify-between items-center z-50 rounded-t-[3rem]">
        {[ { id: 'home', i: <Home/>, l: 'Home' }, { id: 'train', i: <Dumbbell/>, l: 'Train' }, { id: 'food', i: <Utensils/>, l: 'Fuel' }, { id: 'check', i: <Camera/>, l: 'Check' } ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex flex-col items-center gap-2 transition-all ${activeTab === tab.id ? 'text-[#c6ff00] scale-110' : 'text-gray-600'}`}>
            <div className={`p-2 rounded-2xl transition-all ${activeTab === tab.id ? 'bg-[#c6ff00]/10 border border-[#c6ff00]/20' : ''}`}>{tab.i}</div>
            <span className="text-[8px] font-black uppercase tracking-widest">{tab.l}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

// --- COMPONENTE RADICE APP ---

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        }
      }
      setLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error: any) {
      setAuthError("Errore accesso: assicurati che il dominio sia autorizzato in Firebase.");
    }
  };

  const handleOnboarding = async (role: UserRole) => {
    if (!currentUser) return;
    const newProfile: UserProfile = {
      uid: currentUser.uid,
      name: currentUser.displayName || "Utente",
      email: currentUser.email || "",
      role: role,
      onboardingComplete: true,
      photoURL: currentUser.photoURL || ""
    };
    await setDoc(doc(db, "users", currentUser.uid), newProfile);
    setProfile(newProfile);
  };

  if (loading) return <LoadingScreen />;
  if (!currentUser) return <LoginScreen onLogin={handleLogin} error={authError} />;
  if (!profile) return <OnboardingScreen onComplete={handleOnboarding} />;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <button onClick={() => signOut(auth)} className="fixed top-4 right-4 z-[100] p-3 bg-red-500/10 text-red-400 rounded-full border border-red-500/20 hover:bg-red-500 hover:text-white transition-all"><LogOut size={16}/></button>
      {profile.role === UserRole.PT ? <PTView coach={profile} /> : <ClientView client={profile} />}
    </div>
  );
};

export default App;
