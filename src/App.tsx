
import React, { useState, useEffect } from 'react';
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
  serverTimestamp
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
  CheckCircle2, 
  Plus, 
  Save, 
  ShieldCheck, 
  User as UserIcon,
  Trash2
} from 'lucide-react';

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

interface ProgramExercise {
  id: string;
  name: string;
  sets: string;
  reps: string;
  rpe: string;
}

interface ClientProgram {
  exercises: ProgramExercise[];
  macros: {
    carbs: number;
    protein: number;
    fats: number;
    kcal: number;
  };
  supplements: string[];
}

// --- COMPONENTI UI BASE ---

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
      <img src="https://www.google.com/favicon.ico" className="w-6 h-6" alt="Google Logo" /> ACCEDI CON GOOGLE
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
        <p className="text-gray-500 text-sm font-medium">Gestisci atleti e definisci programmi.</p>
      </button>
      <button onClick={() => onComplete(UserRole.CLIENT)} className="w-full p-8 bg-[#1a1a1a] rounded-[2.5rem] border border-white/5 hover:border-blue-500 transition-all text-left group">
        <UserIcon size={32} className="text-blue-400 mb-4" />
        <h4 className="text-2xl font-black text-white mb-2">Atleta / Cliente</h4>
        <p className="text-gray-500 text-sm font-medium">Segui il programma e traccia progressi.</p>
      </button>
    </div>
  </div>
);

// --- COMPONENTE DASHBOARD PERSONAL TRAINER ---

const PTView = ({ coach }: { coach: UserProfile }) => {
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'monitor' | 'program'>('monitor');
  const [program, setProgram] = useState<ClientProgram>({
    exercises: [],
    macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 },
    supplements: []
  });

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", UserRole.CLIENT));
    return onSnapshot(q, (snapshot) => {
      setClients(snapshot.docs.map(doc => doc.data() as UserProfile));
    });
  }, []);

  useEffect(() => {
    if (selectedClientId) {
      const fetchProgram = async () => {
        const docRef = doc(db, "users", selectedClientId, "program", "data");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProgram(docSnap.data() as ClientProgram);
        } else {
          setProgram({
            exercises: [],
            macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 },
            supplements: []
          });
        }
      };
      fetchProgram();
    }
  }, [selectedClientId]);

  const saveProgram = async () => {
    if (!selectedClientId) return;
    try {
      const docRef = doc(db, "users", selectedClientId, "program", "data");
      await setDoc(docRef, program);
      alert("Programma salvato con successo!");
    } catch (e) {
      console.error(e);
    }
  };

  const addExercise = () => {
    const newEx: ProgramExercise = { id: Date.now().toString(), name: '', sets: '', reps: '', rpe: '' };
    setProgram({ ...program, exercises: [...program.exercises, newEx] });
  };

  const removeExercise = (id: string) => {
    setProgram({ ...program, exercises: program.exercises.filter(e => e.id !== id) });
  };

  if (selectedClientId) {
    const client = clients.find(c => c.uid === selectedClientId);
    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <header className="px-8 py-4 bg-[#111] border-b border-white/5 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-6">
            <button onClick={() => setSelectedClientId(null)} className="p-2 hover:bg-white/5 rounded-xl transition-all"><ArrowLeft size={20} /></button>
            <div className="flex items-center gap-4">
              <img src={client?.photoURL} alt="Client" className="w-10 h-10 rounded-full border border-[#c6ff00]/20" />
              <div><h2 className="font-black text-lg">{client?.name}</h2><p className="text-[10px] text-[#c6ff00] font-bold uppercase tracking-widest italic tracking-tight">Athlete Dashboard</p></div>
            </div>
          </div>
          <nav className="flex gap-2 bg-black/40 p-1 rounded-xl">
            <button onClick={() => setActiveTab('monitor')} className={`px-6 py-2 text-[10px] font-black rounded-lg transition-all ${activeTab === 'monitor' ? 'bg-[#c6ff00] text-black' : 'text-gray-500'}`}>MONITOR</button>
            <button onClick={() => setActiveTab('program')} className={`px-6 py-2 text-[10px] font-black rounded-lg transition-all ${activeTab === 'program' ? 'bg-[#c6ff00] text-black' : 'text-gray-500'}`}>COACHING</button>
          </nav>
        </header>

        <main className="p-8 max-w-5xl mx-auto pb-32">
          {activeTab === 'monitor' ? (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {[
                    { l: 'Peso', v: '82.4 kg', c: 'text-[#c6ff00]', i: <TrendingUp size={16}/> },
                    { l: 'Passi', v: '9,430', c: 'text-blue-400', i: <Footprints size={16}/> },
                    { l: 'Sonno', v: '7.5/10', c: 'text-indigo-400', i: <Moon size={16}/> },
                    { l: 'Energia', v: '8/10', c: 'text-orange-500', i: <Flame size={16}/> },
                  ].map(stat => (
                    <div key={stat.l} className="bg-[#1a1a1a] p-6 rounded-3xl border border-white/5">
                      <div className={`p-2 bg-white/5 w-fit rounded-lg mb-4 ${stat.c}`}>{stat.i}</div>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{stat.l}</p>
                      <p className={`text-2xl font-black ${stat.c}`}>{stat.v}</p>
                    </div>
                  ))}
               </div>
               <div className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5">
                  <h3 className="text-xl font-black mb-6 italic flex items-center gap-2"><Camera size={20} className="text-[#c6ff00]"/> Progress Photos</h3>
                  <div className="grid grid-cols-3 gap-4 italic">
                     {['FRONT', 'SIDE', 'BACK'].map(v => (
                       <div key={v} className="aspect-[3/4] bg-black rounded-2xl border border-white/5 flex items-center justify-center text-[10px] font-black text-gray-800">{v}</div>
                     ))}
                  </div>
               </div>
            </div>
          ) : (
            <div className="animate-in slide-in-from-right-4 duration-500 space-y-12">
               <div className="flex justify-between items-center">
                  <h2 className="text-3xl font-black italic">PROGRAM EDITOR</h2>
                  <button onClick={saveProgram} className="px-8 py-4 bg-[#c6ff00] text-black font-black rounded-2xl text-xs flex items-center gap-2 shadow-xl shadow-[#c6ff00]/10 active:scale-95 transition-all"><Save size={18}/> SALVA TUTTO</button>
               </div>

               {/* Scheda Allenamento */}
               <section className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5">
                  <div className="flex justify-between items-center mb-8">
                     <h3 className="text-xl font-black italic flex items-center gap-3 text-blue-400"><Dumbbell size={24}/> Training Split</h3>
                     <button onClick={addExercise} className="p-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all"><Plus size={20}/></button>
                  </div>
                  <div className="space-y-4">
                     {program.exercises.map((ex, index) => (
                       <div key={ex.id} className="flex flex-wrap md:flex-nowrap gap-4 p-4 bg-black/20 rounded-2xl border border-white/5 items-center group">
                          <span className="text-gray-700 font-black text-lg w-8 italic">#{index + 1}</span>
                          <input 
                            placeholder="Esercizio" 
                            className="bg-transparent border-b border-white/5 flex-1 outline-none py-2 font-bold text-sm min-w-[200px]" 
                            value={ex.name}
                            onChange={(e) => {
                              const newExs = [...program.exercises];
                              newExs[index].name = e.target.value;
                              setProgram({ ...program, exercises: newExs });
                            }}
                          />
                          <div className="flex gap-2">
                            <input placeholder="Sets" className="w-14 bg-black/40 text-center rounded-xl py-2 text-xs border border-white/5" value={ex.sets} onChange={(e) => {
                              const newExs = [...program.exercises];
                              newExs[index].sets = e.target.value;
                              setProgram({ ...program, exercises: newExs });
                            }} />
                            <input placeholder="Reps" className="w-14 bg-black/40 text-center rounded-xl py-2 text-xs border border-white/5" value={ex.reps} onChange={(e) => {
                              const newExs = [...program.exercises];
                              newExs[index].reps = e.target.value;
                              setProgram({ ...program, exercises: newExs });
                            }} />
                            <input placeholder="RPE" className="w-14 bg-black/40 text-center rounded-xl py-2 text-xs border border-white/5 font-black text-[#c6ff00]" value={ex.rpe} onChange={(e) => {
                              const newExs = [...program.exercises];
                              newExs[index].rpe = e.target.value;
                              setProgram({ ...program, exercises: newExs });
                            }} />
                          </div>
                          <button onClick={() => removeExercise(ex.id)} className="p-2 text-gray-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={18}/></button>
                       </div>
                     ))}
                  </div>
               </section>

               {/* Target Nutrizionali */}
               <section className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5">
                  <h3 className="text-xl font-black italic flex items-center gap-3 text-orange-500 mb-8"><Utensils size={24}/> Nutrizione & Fuel</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                     {[
                       { k: 'kcal', l: 'Target Calorie', v: program.macros.kcal },
                       { k: 'protein', l: 'Proteine (g)', v: program.macros.protein },
                       { k: 'carbs', l: 'Carboidrati (g)', v: program.macros.carbs },
                       { k: 'fats', l: 'Grassi (g)', v: program.macros.fats },
                     ].map(m => (
                       <div key={m.k}>
                         <label className="text-[10px] font-black text-gray-600 uppercase mb-2 block tracking-widest">{m.l}</label>
                         <input 
                           type="number" 
                           className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 font-black outline-none focus:border-orange-500 transition-all" 
                           value={m.v || ''}
                           onChange={(e) => {
                             setProgram({ ...program, macros: { ...program.macros, [m.k]: parseInt(e.target.value) || 0 } });
                           }}
                         />
                       </div>
                     ))}
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 uppercase mb-2 block tracking-widest italic">Protocollo Integrazione (separati da virgola)</label>
                    <textarea 
                      className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 font-bold text-sm outline-none focus:border-orange-500 min-h-[100px]" 
                      placeholder="es. Creatina 5g, Omega 3, Whey..."
                      value={program.supplements.join(', ')}
                      onChange={(e) => {
                        setProgram({ ...program, supplements: e.target.value.split(',').map(s => s.trim()) });
                      }}
                    />
                  </div>
               </section>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-72 bg-[#111] border-r border-white/5 p-8 hidden md:flex flex-col">
        <h1 className="text-2xl font-black italic tracking-tighter mb-12 italic">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
        <nav className="space-y-2 flex-1">
          <button className="w-full flex items-center gap-4 p-4 bg-[#c6ff00]/10 text-[#c6ff00] rounded-2xl font-black text-sm"><Users size={20}/> Atleti</button>
          <button className="w-full flex items-center gap-4 p-4 text-gray-500 hover:text-white rounded-2xl font-black text-sm transition-all"><Calendar size={20}/> Agenda</button>
        </nav>
        <div className="pt-8 border-t border-white/5 flex items-center gap-4">
           <img src={coach.photoURL} alt="Coach" className="w-10 h-10 rounded-xl" />
           <div className="overflow-hidden"><p className="font-bold truncate text-sm">{coach.name}</p><p className="text-[10px] text-[#c6ff00] font-black uppercase italic tracking-tighter">Personal Trainer</p></div>
        </div>
      </aside>

      <main className="flex-1 p-8 md:p-12 overflow-y-auto">
        <header className="flex justify-between items-end mb-12">
          <div><h2 className="text-5xl font-black tracking-tight mb-2 italic">Roster Atleti</h2><p className="text-gray-500 font-medium">Gestione di {clients.length} atleti attivi.</p></div>
          <div className="relative hidden lg:block"><Search size={18} className="absolute left-4 top-3 text-gray-600"/><input placeholder="Cerca atleta..." className="bg-[#111] border border-white/5 rounded-2xl py-3 pl-12 pr-6 w-64 outline-none focus:border-[#c6ff00] font-bold" /></div>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map(c => (
            <button key={c.uid} onClick={() => setSelectedClientId(c.uid)} className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 hover:border-[#c6ff00]/40 transition-all text-left group hover:-translate-y-1 duration-300">
              <div className="flex items-center gap-4 mb-6">
                <img src={c.photoURL} alt={c.name} className="w-16 h-16 rounded-[1.5rem] border-2 border-transparent group-hover:border-[#c6ff00] transition-all" />
                <div><h4 className="font-black text-xl leading-tight">{c.name}</h4><p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">{c.email}</p></div>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-white/5"><span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2"><Activity size={12} className="text-[#c6ff00]"/> STATUS: OK</span><ChevronRight size={18} className="text-gray-700 group-hover:text-white" /></div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
};

// --- COMPONENTE DASHBOARD CLIENTE ---

const ClientView = ({ client }: { client: UserProfile }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'train' | 'food' | 'check'>('home');
  const [program, setProgram] = useState<ClientProgram | null>(null);
  const [weight, setWeight] = useState<string>('');
  const [steps, setSteps] = useState<string>('');

  useEffect(() => {
    const docRef = doc(db, "users", client.uid, "program", "data");
    return onSnapshot(docRef, (snap) => {
      if (snap.exists()) setProgram(snap.data() as ClientProgram);
    });
  }, [client.uid]);

  const saveDailyLog = async (type: string, value: any) => {
    const today = new Date().toISOString().split('T')[0];
    const logId = `${client.uid}_${today}`;
    try {
      await setDoc(doc(db, "daily_logs", logId), {
        uid: client.uid,
        userName: client.name,
        date: today,
        timestamp: serverTimestamp(),
        [type]: value
      }, { merge: true });
      alert("Dato salvato!");
    } catch (e) {
      console.error(e);
    }
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'home':
        return (
          <div className="p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <header><p className="text-[#c6ff00] font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Welcome back</p><h1 className="text-5xl font-black italic tracking-tighter leading-none">Ciao, {client.name.split(' ')[0]}</h1></header>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 group">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest">Passi</p>
                <div className="flex items-center gap-2">
                  <input type="number" placeholder="0" className="bg-transparent text-4xl font-black w-full outline-none text-[#c6ff00] tracking-tighter" value={steps} onChange={(e) => setSteps(e.target.value)} />
                  <button onClick={() => saveDailyLog('steps', parseInt(steps))} className="p-2 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Save size={14}/></button>
                </div>
                <div className="w-full bg-white/5 h-1.5 rounded-full mt-4 overflow-hidden"><div className="bg-[#c6ff00] h-full rounded-full w-1/2 shadow-[0_0_10px_#c6ff00]" /></div>
              </div>
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 group">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest">Peso kg</p>
                <div className="flex items-center gap-2">
                  <input type="number" step="0.1" placeholder="0.0" className="bg-transparent text-4xl font-black w-full outline-none text-blue-400 tracking-tighter" value={weight} onChange={(e) => setWeight(e.target.value)} />
                  <button onClick={() => saveDailyLog('weight', parseFloat(weight))} className="p-2 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-all"><Save size={14}/></button>
                </div>
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 space-y-8">
              <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest italic">Daily Check-in</h3>
              {['Sleep Quality', 'Stress Level', 'Energy'].map(stat => (
                <div key={stat} className="space-y-4">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-wider"><span>{stat}</span><span className="text-[#c6ff00]">8/10</span></div>
                  <input type="range" min="1" max="10" className="w-full accent-[#c6ff00]" />
                </div>
              ))}
              <button onClick={() => saveDailyLog('metrics_done', true)} className="w-full py-6 bg-[#c6ff00] text-black font-black rounded-[2rem] text-xs shadow-2xl shadow-[#c6ff00]/20 active:scale-95 transition-all">CONFERMA CHECK-IN</button>
            </div>
          </div>
        );
      case 'train':
        return (
          <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4">
            <header><p className="text-blue-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Workout Session</p><h1 className="text-4xl font-black italic tracking-tighter">TODAY PLAN</h1></header>
            <div className="space-y-4">
              {program?.exercises.length ? program.exercises.map((ex, idx) => (
                <div key={ex.id} className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-black rounded-2xl border border-[#c6ff00]/20 flex items-center justify-center font-black text-[#c6ff00] italic text-sm">#{idx + 1}</div>
                      <div><h4 className="font-black text-xl tracking-tight leading-none mb-1">{ex.name}</h4><p className="text-[10px] text-gray-500 font-black uppercase tracking-widest italic">Intensity: {ex.rpe} RPE</p></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5"><p className="text-[9px] text-gray-600 font-black uppercase mb-1">Set</p><p className="font-black text-lg">{ex.sets}</p></div>
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5"><p className="text-[9px] text-gray-600 font-black uppercase mb-1">Rep</p><p className="font-black text-lg">{ex.reps}</p></div>
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5"><p className="text-[9px] text-gray-600 font-black uppercase mb-1">RPE</p><p className="font-black text-lg text-[#c6ff00]">{ex.rpe}</p></div>
                  </div>
                </div>
              )) : (
                <div className="text-center py-20 bg-[#1a1a1a] rounded-[2.5rem] border border-dashed border-white/5">
                  <p className="text-gray-500 font-bold italic">Nessun allenamento assegnato.</p>
                </div>
              )}
              {program?.exercises.length && (
                <button onClick={() => saveDailyLog('workout_complete', true)} className="w-full py-6 bg-blue-500 text-white font-black rounded-[2rem] text-xs shadow-2xl shadow-blue-500/20 active:scale-95 transition-all mt-8">COMPLETA SESSIONE</button>
              )}
            </div>
          </div>
        );
      case 'food':
        const macros = program?.macros || { kcal: 0, protein: 0, carbs: 0, fats: 0 };
        return (
          <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4 text-center">
            <header className="text-left"><p className="text-orange-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Fuel your body</p><h1 className="text-4xl font-black italic tracking-tighter">NUTRITION</h1></header>
            <div className="bg-[#1a1a1a] p-10 rounded-[4rem] border border-white/5 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12"><Utensils size={100}/></div>
              <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Target Calorie</p>
              <h2 className="text-7xl font-black italic tracking-tighter">{macros.kcal}<span className="text-lg text-gray-600">kcal</span></h2>
              <div className="grid grid-cols-3 gap-4 mt-12">
                 {[ 
                   { l: 'Carbs', v: macros.carbs + 'g', c: 'bg-blue-500' }, 
                   { l: 'Pro', v: macros.protein + 'g', c: 'bg-[#c6ff00]' }, 
                   { l: 'Fats', v: macros.fats + 'g', c: 'bg-orange-500' } 
                 ].map(m => (
                   <div key={m.l}>
                     <div className="w-full h-1 bg-white/5 rounded-full mb-3 overflow-hidden"><div className={`h-full ${m.c}`} style={{width: '75%'}} /></div>
                     <p className="text-[9px] font-black text-gray-600 uppercase mb-1 tracking-widest">{m.l}</p>
                     <p className="font-black text-sm">{m.v}</p>
                   </div>
                 ))}
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 text-left">
               <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-6 italic">Integrazione Consigliata</h3>
               <div className="space-y-2">
                 {program?.supplements.length ? program.supplements.map(supp => (
                   <div key={supp} className="flex items-center justify-between p-4 bg-black/20 rounded-2xl border border-white/5"><span className="text-sm font-bold text-gray-300">{supp}</span><CheckCircle2 size={18} className="text-[#c6ff00]" /></div>
                 )) : <p className="text-gray-600 text-xs italic">Nessuna integrazione definita.</p>}
               </div>
            </div>
          </div>
        );
      case 'check':
        return (
          <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4">
            <header><p className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Visual Progress</p><h1 className="text-4xl font-black italic tracking-tighter leading-none">CHECK-IN PHOTO</h1></header>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5">
               <div className="flex justify-between items-center mb-8"><h3 className="text-[10px] font-black text-gray-500 uppercase italic tracking-widest">Capture Station</h3><button className="p-4 bg-[#c6ff00] text-black rounded-2xl shadow-xl shadow-[#c6ff00]/20"><Plus size={20}/></button></div>
               <div className="grid grid-cols-3 gap-4 italic">
                  {['FRONT', 'SIDE', 'BACK'].map(v => (
                    <div key={v} className="aspect-[3/4] bg-black rounded-2xl border border-white/5 flex flex-col items-center justify-center gap-2 group active:scale-95 transition-all"><Camera size={24} className="text-gray-800 group-hover:text-[#c6ff00] transition-colors" /><span className="text-[8px] font-black text-gray-700 uppercase">{v}</span></div>
                  ))}
               </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] safe-area-bottom pb-32">
      <div>{renderContent()}</div>
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#1a1a1a]/80 backdrop-blur-2xl border-t border-white/5 px-8 pt-4 pb-10 flex justify-between items-center z-50 rounded-t-[3rem]">
        {[ { id: 'home', i: <Home/>, l: 'Home' }, { id: 'train', i: <Dumbbell/>, l: 'Train' }, { id: 'food', i: <Utensils/>, l: 'Fuel' }, { id: 'check', i: <Camera/>, l: 'Check' } ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex flex-col items-center gap-2 transition-all ${activeTab === tab.id ? 'text-[#c6ff00] scale-110' : 'text-gray-600'}`}>
            <div className={`p-2 rounded-2xl transition-all ${activeTab === tab.id ? 'bg-[#c6ff00]/10 border border-[#c6ff00]/20' : ''}`}>{tab.i}</div>
            <span className="text-[8px] font-black uppercase tracking-widest leading-none">{tab.l}</span>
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
