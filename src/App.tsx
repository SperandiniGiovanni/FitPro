
import React, { useState, useEffect } from 'react';
import { initializeApp } from "firebase/app";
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
  serverTimestamp,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { 
  Flame, 
  LogOut, 
  Loader2, 
  Users, 
  Activity, 
  ChevronRight, 
  ArrowLeft, 
  Home, 
  Dumbbell, 
  Utensils, 
  Camera, 
  Footprints, 
  TrendingUp, 
  CheckCircle2, 
  Plus, 
  Save, 
  ShieldCheck, 
  User as UserIcon,
  Trash2,
  Ticket,
  Check,
  Zap,
  Copy,
  Calendar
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
  coachId?: string;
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

interface TrainingDay {
  id: string;
  name: string;
  exercises: ProgramExercise[];
}

interface ClientProgram {
  days: TrainingDay[];
  macros: {
    carbs: number;
    protein: number;
    fats: number;
    kcal: number;
  };
  supplements: string[];
}

interface Invite {
  code: string;
  athleteName: string;
  ptId: string;
  status: 'pending' | 'accepted';
  program: ClientProgram;
}

interface DailyLog {
  uid: string;
  date: string;
  steps?: number;
  weight?: number;
  sleep?: number;
  stress?: number;
  energy?: number;
  workoutComplete?: boolean;
}

// --- UTILS ---
const generateInviteCode = () => {
  return 'FIT-' + Math.random().toString(36).substring(2, 7).toUpperCase();
};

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
    <h1 className="text-6xl font-black text-white mb-2 tracking-tighter italic leading-none">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
    <p className="text-gray-500 text-lg mb-12 font-medium max-w-xs uppercase tracking-widest text-[10px]">High Performance Coaching</p>
    {error && <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs">{error}</div>}
    <button onClick={onLogin} className="w-full max-w-sm py-5 bg-white text-black font-black rounded-2xl flex items-center justify-center gap-4 hover:opacity-90 transition-all shadow-xl active:scale-95">
      <img src="https://www.google.com/favicon.ico" className="w-6 h-6" alt="Google Logo" /> ACCEDI CON GOOGLE
    </button>
  </div>
);

// --- DASHBOARD PERSONAL TRAINER ---

const PTView = ({ coach }: { coach: UserProfile }) => {
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedInviteCode, setSelectedInviteCode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'monitor' | 'program'>('monitor');
  const [newAthleteName, setNewAthleteName] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [latestLog, setLatestLog] = useState<DailyLog | null>(null);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  
  const [program, setProgram] = useState<ClientProgram>({
    days: [{ id: 'day1', name: 'Giorno 1', exercises: [] }],
    macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 },
    supplements: []
  });

  useEffect(() => {
    const qC = query(collection(db, "users"), where("coachId", "==", coach.uid));
    const unsubClients = onSnapshot(qC, (snapshot) => {
      setClients(snapshot.docs.map(doc => doc.data() as UserProfile));
    });

    const qI = query(collection(db, "invites"), where("ptId", "==", coach.uid), where("status", "==", "pending"));
    const unsubInvites = onSnapshot(qI, (snapshot) => {
      setInvites(snapshot.docs.map(doc => doc.data() as Invite));
    });

    return () => { unsubClients(); unsubInvites(); };
  }, [coach.uid]);

  useEffect(() => {
    const fetchData = async () => {
      setLatestLog(null);
      let docRef;
      if (selectedClientId) {
        docRef = doc(db, "users", selectedClientId, "program", "data");
        const today = new Date().toISOString().split('T')[0];
        const logId = `${selectedClientId}_${today}`;
        const logSnap = await getDoc(doc(db, "daily_logs", logId));
        if (logSnap.exists()) setLatestLog(logSnap.data() as DailyLog);
      } else if (selectedInviteCode) {
        docRef = doc(db, "invites", selectedInviteCode);
      } else return;

      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as any;
        const loadedProgram = data.program || data;
        
        // Handle migration from flat exercises to multi-day structure if needed
        if (loadedProgram.exercises && !loadedProgram.days) {
          setProgram({
            days: [{ id: 'day1', name: 'Legacy Program', exercises: loadedProgram.exercises }],
            macros: loadedProgram.macros || { carbs: 0, protein: 0, fats: 0, kcal: 0 },
            supplements: loadedProgram.supplements || []
          });
        } else {
          setProgram(loadedProgram);
        }
      } else {
        setProgram({ 
          days: [{ id: 'day1', name: 'Giorno 1', exercises: [] }], 
          macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 }, 
          supplements: [] 
        });
      }
      setActiveDayIdx(0);
    };
    fetchData();
  }, [selectedClientId, selectedInviteCode]);

  const saveProgram = async () => {
    try {
      if (selectedClientId) {
        await setDoc(doc(db, "users", selectedClientId, "program", "data"), program);
      } else if (selectedInviteCode) {
        await updateDoc(doc(db, "invites", selectedInviteCode), { program: program });
      }
      window.alert("Programma aggiornato correttamente!");
    } catch (e) { console.error(e); }
  };

  const createInvite = async () => {
    if (!newAthleteName) return;
    const code = generateInviteCode();
    const invite: Invite = {
      code,
      athleteName: newAthleteName,
      ptId: coach.uid,
      status: 'pending',
      program: { days: [{ id: 'day1', name: 'Giorno 1', exercises: [] }], macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 }, supplements: [] }
    };
    await setDoc(doc(db, "invites", code), invite);
    setNewAthleteName('');
    setShowInviteModal(false);
  };

  const deleteInvite = async (code: string) => {
    if (window.confirm("Eliminare lo slot invito?")) {
      await deleteDoc(doc(db, "invites", code));
    }
  };

  const addNewDay = () => {
    if (program.days.length >= 7) return;
    const newDay: TrainingDay = {
      id: Date.now().toString(),
      name: `Giorno ${program.days.length + 1}`,
      exercises: []
    };
    setProgram({ ...program, days: [...program.days, newDay] });
    setActiveDayIdx(program.days.length);
  };

  const removeDay = (idx: number) => {
    if (program.days.length <= 1) return;
    if (window.confirm("Sei sicuro di voler eliminare questa giornata di allenamento?")) {
      const newDays = program.days.filter((_, i) => i !== idx);
      setProgram({ ...program, days: newDays });
      setActiveDayIdx(0);
    }
  };

  const updateDayName = (name: string) => {
    const newDays = [...program.days];
    newDays[activeDayIdx].name = name;
    setProgram({ ...program, days: newDays });
  };

  const addExercise = () => {
    const newDays = [...program.days];
    const newEx: ProgramExercise = { id: Date.now().toString(), name: '', sets: '', reps: '', rpe: '' };
    newDays[activeDayIdx].exercises.push(newEx);
    setProgram({ ...program, days: newDays });
  };

  if (selectedClientId || selectedInviteCode) {
    const athlete = clients.find(c => c.uid === selectedClientId) || invites.find(i => i.code === selectedInviteCode);
    const displayName = athlete ? (selectedClientId ? (athlete as UserProfile).name : (athlete as Invite).athleteName) : "Atleta";

    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <header className="px-8 py-4 bg-[#111] border-b border-white/5 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-6">
            <button onClick={() => { setSelectedClientId(null); setSelectedInviteCode(null); }} className="p-2 hover:bg-white/5 rounded-xl transition-all"><ArrowLeft size={20} /></button>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-[#1a1a1a] border border-white/10 flex items-center justify-center font-black text-xs">
                {displayName.charAt(0)}
              </div>
              <div>
                <h2 className="font-black text-lg leading-none">{displayName}</h2>
                <p className="text-[10px] text-[#c6ff00] font-black uppercase tracking-widest">{selectedInviteCode ? 'Slot Pre-config' : 'Monitoraggio Attivo'}</p>
              </div>
            </div>
          </div>
          <nav className="flex gap-2 bg-black/40 p-1 rounded-xl">
            {!selectedInviteCode && (
              <button onClick={() => setActiveTab('monitor')} className={`px-6 py-2 text-[10px] font-black rounded-lg transition-all ${activeTab === 'monitor' ? 'bg-[#c6ff00] text-black' : 'text-gray-500'}`}>ANALISI</button>
            )}
            <button onClick={() => setActiveTab('program')} className={`px-6 py-2 text-[10px] font-black rounded-lg transition-all ${activeTab === 'program' || selectedInviteCode ? 'bg-[#c6ff00] text-black' : 'text-gray-500'}`}>EDITOR</button>
          </nav>
        </header>

        <main className="p-8 max-w-5xl mx-auto pb-32">
          {activeTab === 'monitor' && !selectedInviteCode ? (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { l: 'Peso', v: latestLog?.weight ? `${latestLog.weight} kg` : '-', c: 'text-[#c6ff00]', i: <TrendingUp size={16}/> },
                    { l: 'Passi', v: latestLog?.steps ? latestLog.steps.toLocaleString() : '-', c: 'text-blue-400', i: <Footprints size={16}/> },
                    { l: 'Energia', v: latestLog?.energy ? `${latestLog.energy}/10` : '-', c: 'text-orange-500', i: <Zap size={16}/> },
                    { l: 'Allenamento', v: latestLog?.workoutComplete ? 'OK' : 'NO', c: 'text-indigo-400', i: <Dumbbell size={16}/> },
                  ].map(stat => (
                    <div key={stat.l} className="bg-[#1a1a1a] p-6 rounded-3xl border border-white/5">
                      <div className={`p-2 bg-white/5 w-fit rounded-lg mb-4 ${stat.c}`}>{stat.i}</div>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{stat.l}</p>
                      <p className={`text-2xl font-black ${stat.c}`}>{stat.v}</p>
                    </div>
                  ))}
               </div>
            </div>
          ) : (
            <div className="animate-in slide-in-from-right-4 duration-500 space-y-12">
               <div className="flex justify-between items-center">
                  <h2 className="text-3xl font-black italic tracking-tighter uppercase">Athlete Setup</h2>
                  <button onClick={saveProgram} className="px-8 py-4 bg-[#c6ff00] text-black font-black rounded-2xl text-xs flex items-center gap-2 shadow-xl shadow-[#c6ff00]/10 active:scale-95 transition-all"><Save size={18}/> SALVA TUTTO</button>
               </div>

               <section className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5">
                  <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-6">
                     <h3 className="text-xl font-black italic flex items-center gap-3 text-blue-400 uppercase tracking-tight"><Dumbbell size={24}/> Training Plan</h3>
                     <div className="flex gap-2">
                        {program.days.map((day, idx) => (
                           <button 
                              key={day.id} 
                              onClick={() => setActiveDayIdx(idx)}
                              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${activeDayIdx === idx ? 'bg-blue-500 text-white' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}
                           >
                              Day {idx + 1}
                           </button>
                        ))}
                        {program.days.length < 7 && (
                           <button onClick={addNewDay} className="p-2 bg-[#c6ff00]/10 text-[#c6ff00] rounded-xl hover:bg-[#c6ff00]/20 transition-all"><Plus size={16}/></button>
                        )}
                     </div>
                  </div>

                  <div className="mb-8 flex items-end gap-4">
                     <div className="flex-1">
                        <label className="text-[10px] font-black text-gray-600 uppercase mb-2 block tracking-widest italic">Nome Sessione</label>
                        <input 
                           className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 font-black outline-none focus:border-blue-500 text-white" 
                           placeholder="es. Upper Body Power" 
                           value={program.days[activeDayIdx]?.name || ''}
                           onChange={(e) => updateDayName(e.target.value)}
                        />
                     </div>
                     <button onClick={() => removeDay(activeDayIdx)} className="p-4 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500/20 transition-all"><Trash2 size={24}/></button>
                  </div>

                  <div className="space-y-4 mb-8">
                     {program.days[activeDayIdx]?.exercises.map((ex, index) => (
                       <div key={ex.id} className="flex flex-wrap md:flex-nowrap gap-4 p-4 bg-black/20 rounded-2xl border border-white/5 items-center group">
                          <span className="text-gray-700 font-black text-lg w-8 italic">#{index+1}</span>
                          <input 
                            placeholder="Nome Esercizio" 
                            className="bg-transparent border-b border-white/5 flex-1 outline-none py-2 font-bold text-sm min-w-[200px]" 
                            value={ex.name}
                            onChange={(e) => {
                              const newDays = [...program.days];
                              newDays[activeDayIdx].exercises[index].name = e.target.value;
                              setProgram({ ...program, days: newDays });
                            }}
                          />
                          <div className="flex gap-2">
                            <input placeholder="Sets" className="w-14 bg-black/40 text-center rounded-xl py-2 text-xs border border-white/5 font-bold" value={ex.sets} onChange={(e) => {
                              const newDays = [...program.days];
                              newDays[activeDayIdx].exercises[index].sets = e.target.value;
                              setProgram({ ...program, days: newDays });
                            }} />
                            <input placeholder="Reps" className="w-14 bg-black/40 text-center rounded-xl py-2 text-xs border border-white/5 font-bold" value={ex.reps} onChange={(e) => {
                              const newDays = [...program.days];
                              newDays[activeDayIdx].exercises[index].reps = e.target.value;
                              setProgram({ ...program, days: newDays });
                            }} />
                            <input placeholder="RPE" className="w-14 bg-black/40 text-center rounded-xl py-2 text-xs border border-white/5 font-black text-[#c6ff00]" value={ex.rpe} onChange={(e) => {
                              const newDays = [...program.days];
                              newDays[activeDayIdx].exercises[index].rpe = e.target.value;
                              setProgram({ ...program, days: newDays });
                            }} />
                          </div>
                          <button onClick={() => {
                             const newDays = [...program.days];
                             newDays[activeDayIdx].exercises = newDays[activeDayIdx].exercises.filter((_, i) => i !== index);
                             setProgram({ ...program, days: newDays });
                          }} className="p-2 text-gray-700 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 size={18}/></button>
                       </div>
                     ))}
                  </div>

                  <button onClick={addExercise} className="w-full py-4 border-2 border-dashed border-white/5 rounded-2xl flex items-center justify-center gap-2 text-gray-500 hover:text-[#c6ff00] hover:border-[#c6ff00]/20 transition-all group italic font-black text-xs uppercase tracking-widest">
                     <Plus size={16}/> Aggiungi Esercizio
                  </button>
               </section>

               <section className="bg-[#111] p-8 rounded-[2.5rem] border border-white/5">
                  <h3 className="text-xl font-black italic flex items-center gap-3 text-orange-500 mb-8 uppercase tracking-tight"><Utensils size={24}/> Nutrizione</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                     {[
                       { k: 'kcal', l: 'Target Calorie', v: program.macros.kcal },
                       { k: 'protein', l: 'Pro (g)', v: program.macros.protein },
                       { k: 'carbs', l: 'Carbs (g)', v: program.macros.carbs },
                       { k: 'fats', l: 'Grassi (g)', v: program.macros.fats },
                     ].map(m => (
                       <div key={m.k}>
                         <label className="text-[10px] font-black text-gray-600 uppercase mb-2 block tracking-widest">{m.l}</label>
                         <input 
                           type="number" 
                           className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 font-black outline-none focus:border-orange-500 transition-all text-white" 
                           value={m.v || ''}
                           onChange={(e) => setProgram({ ...program, macros: { ...program.macros, [m.k as keyof typeof program.macros]: parseInt(e.target.value) || 0 } })}
                         />
                       </div>
                     ))}
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 uppercase mb-2 block tracking-widest italic">Integrazione & Protocolli</label>
                    <textarea 
                      className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 font-bold text-sm outline-none focus:border-orange-500 min-h-[100px] text-white" 
                      placeholder="es. Creatina 5g, Omega 3, Whey..."
                      value={program.supplements.join(', ')}
                      onChange={(e) => setProgram({ ...program, supplements: e.target.value.split(',').map(s => s.trim()) })}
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
        <h1 className="text-2xl font-black italic tracking-tighter mb-12 italic leading-none uppercase">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
        <nav className="space-y-2 flex-1">
          <button className="w-full flex items-center gap-4 p-4 bg-[#c6ff00]/10 text-[#c6ff00] rounded-2xl font-black text-sm"><Users size={20}/> Atleti</button>
          <button className="w-full flex items-center gap-4 p-4 text-gray-500 hover:text-white rounded-2xl font-black text-sm transition-all"><Ticket size={20}/> Inviti</button>
        </nav>
        <div className="pt-8 border-t border-white/5 flex items-center gap-4">
           <img src={coach.photoURL} alt="Coach" className="w-10 h-10 rounded-xl" />
           <div className="overflow-hidden"><p className="font-bold truncate text-sm">{coach.name}</p><p className="text-[10px] text-[#c6ff00] font-black uppercase tracking-tighter italic">COACH PROFILE</p></div>
        </div>
      </aside>

      <main className="flex-1 p-8 md:p-12 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-end gap-6 mb-12">
          <div><h2 className="text-5xl font-black tracking-tight mb-2 italic uppercase">Dashboard PT</h2><p className="text-gray-500 font-medium tracking-wide">Gestione {clients.length} atleti attivi e {invites.length} inviti.</p></div>
          <button onClick={() => setShowInviteModal(true)} className="px-6 py-4 bg-[#c6ff00] text-black font-black rounded-2xl text-xs flex items-center gap-2 shadow-xl shadow-[#c6ff00]/10 active:scale-95 transition-all"><Plus size={18}/> CREA PROFILO ATLETA</button>
        </header>

        {invites.length > 0 && (
          <section className="mb-12">
            <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.3em] mb-6 italic">Slot Atleti in Onboarding</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {invites.map(invite => (
                <div key={invite.code} className="bg-[#111] p-6 rounded-[2rem] border border-dashed border-white/10 flex flex-col justify-between group">
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-black text-lg truncate pr-2">{invite.athleteName}</h4>
                      <button onClick={() => deleteInvite(invite.code)} className="text-gray-700 hover:text-red-500"><Trash2 size={16}/></button>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                      <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest italic">{invite.code}</p>
                      <button onClick={() => { navigator.clipboard.writeText(invite.code); window.alert("Codice copiato!"); }} className="text-[#c6ff00]"><Copy size={14}/></button>
                    </div>
                  </div>
                  <button onClick={() => setSelectedInviteCode(invite.code)} className="w-full py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Setup Preventivo</button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.3em] mb-6 italic">Atleti Attivi</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map(c => (
              <button key={c.uid} onClick={() => setSelectedClientId(c.uid)} className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 hover:border-[#c6ff00]/40 transition-all text-left group hover:-translate-y-1 duration-300">
                <div className="flex items-center gap-4 mb-6">
                  <img src={c.photoURL} alt={c.name} className="w-16 h-16 rounded-[1.5rem] border-2 border-transparent group-hover:border-[#c6ff00] transition-all object-cover" />
                  <div className="overflow-hidden"><h4 className="font-black text-xl leading-tight truncate">{c.name}</h4><p className="text-[10px] text-gray-500 uppercase font-black tracking-widest italic truncate">{c.email}</p></div>
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-white/5">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <Activity size={12} className="text-[#c6ff00]"/> MONITORAGGIO ATTIVO
                  </span>
                  <ChevronRight size={18} className="text-gray-700 group-hover:text-white" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {showInviteModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="bg-[#111] w-full max-w-md p-8 rounded-[3rem] border border-white/10 shadow-2xl">
              <h3 className="text-2xl font-black italic mb-2 tracking-tighter uppercase">Nuovo Atleta</h3>
              <p className="text-gray-500 text-sm mb-8 font-medium italic">Verrà creato uno slot con codice univoco.</p>
              <input 
                autoFocus
                className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 font-bold outline-none focus:border-[#c6ff00] mb-6 text-white" 
                placeholder="Nome e Cognome..." 
                value={newAthleteName}
                onChange={(e) => setNewAthleteName(e.target.value)}
              />
              <div className="flex gap-4">
                <button onClick={() => setShowInviteModal(false)} className="flex-1 py-4 text-gray-500 font-black text-[10px] uppercase tracking-widest">Annulla</button>
                <button onClick={createInvite} className="flex-1 py-4 bg-[#c6ff00] text-black font-black rounded-xl text-[10px] uppercase shadow-xl shadow-[#c6ff00]/10 tracking-widest">Crea & Genera</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// --- COMPONENTE SCHERMATA CODICE INVITO (ATLETA) ---

const InviteScreen = ({ onVerify }: { onVerify: (invite: Invite) => void }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const verifyCode = async () => {
    setLoading(true);
    setError(null);
    try {
      const docRef = doc(db, "invites", code.trim().toUpperCase());
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().status === 'pending') {
        onVerify(docSnap.data() as Invite);
      } else {
        setError("Codice non valido o già riscattato.");
      }
    } catch (e) { setError("Errore di connessione."); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-700">
      <div className="w-20 h-2 bg-[#c6ff00] rounded-full mb-12 accent-glow"></div>
      <h2 className="text-5xl font-black text-white mb-4 tracking-tighter leading-none italic uppercase">Unlock<br/>Access</h2>
      <p className="text-gray-500 mb-12 font-medium uppercase text-[10px] tracking-[0.3em] italic">Inserisci il codice FIT-XXXXX del tuo PT</p>
      <div className="w-full max-w-sm space-y-4">
        <input 
          className="w-full bg-[#111] border border-white/10 rounded-[2rem] p-6 text-center text-3xl font-black tracking-[0.2em] outline-none focus:border-[#c6ff00] text-[#c6ff00] uppercase placeholder:text-gray-900" 
          placeholder="FIT-XXXXX" 
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        {error && <p className="text-red-500 text-[10px] font-black uppercase tracking-widest">{error}</p>}
        <button 
          onClick={verifyCode}
          disabled={loading || code.length < 5}
          className="w-full py-6 bg-white text-black font-black rounded-[2rem] text-sm uppercase flex items-center justify-center gap-3 disabled:opacity-20 transition-all active:scale-95 shadow-2xl"
        >
          {loading ? <Loader2 className="animate-spin" size={20}/> : <Check size={20}/>} ATTIVA ACCOUNT
        </button>
      </div>
    </div>
  );
};

// --- COMPONENTE DASHBOARD CLIENTE ---

const ClientView = ({ client }: { client: UserProfile }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'train' | 'food' | 'check'>('home');
  const [program, setProgram] = useState<ClientProgram | null>(null);
  const [steps, setSteps] = useState<string>('');
  const [weight, setWeight] = useState<string>('');
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  useEffect(() => {
    const docRef = doc(db, "users", client.uid, "program", "data");
    return onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as any;
        if (data.exercises && !data.days) {
          setProgram({
            days: [{ id: 'day1', name: 'Legacy Program', exercises: data.exercises }],
            macros: data.macros || { kcal: 0, protein: 0, carbs: 0, fats: 0 },
            supplements: data.supplements || []
          });
        } else {
          setProgram(data as ClientProgram);
        }
      }
    });
  }, [client.uid]);

  const saveDailyLog = async (data: Partial<DailyLog>) => {
    const today = new Date().toISOString().split('T')[0];
    const logId = `${client.uid}_${today}`;
    try {
      await setDoc(doc(db, "daily_logs", logId), {
        uid: client.uid,
        date: today,
        timestamp: serverTimestamp(),
        ...data
      }, { merge: true });
      window.alert("Tracking salvato con successo!");
    } catch (e) { console.error(e); }
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'home':
        return (
          <div className="p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <header><p className="text-[#c6ff00] font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Athlete Dashboard</p><h1 className="text-5xl font-black italic tracking-tighter leading-none uppercase">Hello, {client.name.split(' ')[0]}</h1></header>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 group relative overflow-hidden">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest italic">Steps</p>
                <div className="flex items-center gap-2">
                  <input type="number" placeholder="0" className="bg-transparent text-4xl font-black w-full outline-none text-[#c6ff00] tracking-tighter" value={steps} onChange={(e) => setSteps(e.target.value)} />
                  <button onClick={() => saveDailyLog({ steps: parseInt(steps) })} className="p-2 opacity-0 group-hover:opacity-100 transition-all text-[#c6ff00]"><Save size={16}/></button>
                </div>
              </div>
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 group relative overflow-hidden">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest italic">Weight kg</p>
                <div className="flex items-center gap-2">
                  <input type="number" step="0.1" placeholder="0.0" className="bg-transparent text-4xl font-black w-full outline-none text-blue-400 tracking-tighter" value={weight} onChange={(e) => setWeight(e.target.value)} />
                  <button onClick={() => saveDailyLog({ weight: parseFloat(weight) })} className="p-2 opacity-0 group-hover:opacity-100 transition-all text-blue-400"><Save size={16}/></button>
                </div>
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 space-y-8">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest italic text-sm mb-6 flex items-center justify-between">
                <span>Daily Performance</span>
                <span className="text-[10px] text-[#c6ff00] tracking-normal">MONITOR</span>
              </h3>
              {['Sleep Quality', 'Stress', 'Energy'].map(stat => (
                <div key={stat} className="space-y-4">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-wider"><span>{stat}</span><span className="text-[#c6ff00]">8/10</span></div>
                  <input type="range" min="1" max="10" className="w-full accent-[#c6ff00]" />
                </div>
              ))}
              <button onClick={() => saveDailyLog({})} className="w-full py-6 bg-[#c6ff00] text-black font-black rounded-[2rem] text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-[#c6ff00]/20 active:scale-95 transition-all">Report Completo</button>
            </div>
          </div>
        );
      case 'train':
        const currentDay = program?.days?.[selectedDayIdx];
        return (
          <div className="p-6 space-y-6 pb-24 animate-in slide-in-from-bottom-4">
            <header className="mb-8">
               <p className="text-blue-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Workout Session</p>
               <h1 className="text-4xl font-black italic tracking-tighter uppercase mb-4">{currentDay?.name || 'Today Workout'}</h1>
               <div className="flex flex-wrap gap-2">
                  {program?.days?.map((day, idx) => (
                     <button 
                        key={day.id} 
                        onClick={() => setSelectedDayIdx(idx)}
                        className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${selectedDayIdx === idx ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'bg-white/5 text-gray-500'}`}
                     >
                        {day.name}
                     </button>
                  ))}
               </div>
            </header>

            <div className="space-y-4">
              {currentDay?.exercises.length ? currentDay.exercises.map((ex, idx) => (
                <div key={ex.id} className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-black rounded-2xl border border-[#c6ff00]/20 flex items-center justify-center font-black text-[#c6ff00] italic text-sm">#{idx+1}</div>
                    <div><h4 className="font-black text-xl tracking-tight leading-none mb-1 uppercase">{ex.name}</h4><p className="text-[10px] text-gray-500 font-black uppercase tracking-widest italic">Target: {ex.rpe} RPE</p></div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center font-black italic">
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
                      <p className="text-[9px] text-gray-600 uppercase mb-1">Set</p>
                      <p className="text-lg">{ex.sets}</p>
                    </div>
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
                      <p className="text-[9px] text-gray-600 uppercase mb-1">Rep</p>
                      <p className="text-lg">{ex.reps}</p>
                    </div>
                    <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
                      <p className="text-[9px] text-gray-600 uppercase mb-1">RPE</p>
                      <p className="text-lg text-[#c6ff00]">{ex.rpe}</p>
                    </div>
                  </div>
                </div>
              )) : <div className="text-center py-20 bg-[#1a1a1a] rounded-[2.5rem] italic text-gray-600 border border-dashed border-white/10">In attesa che il PT carichi la scheda per questo giorno.</div>}
              {currentDay?.exercises.length && (
                <button onClick={() => saveDailyLog({ workoutComplete: true })} className="w-full py-6 bg-blue-500 text-white font-black rounded-[2rem] text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/20 active:scale-95 mt-4">Fine Allenamento</button>
              )}
            </div>
          </div>
        );
      case 'food':
        const macros = program?.macros || { kcal: 0, protein: 0, carbs: 0, fats: 0 };
        return (
          <div className="p-6 space-y-6 pb-24 animate-in slide-in-from-bottom-4 text-center">
            <header className="text-left"><p className="text-orange-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Fuel your performance</p><h1 className="text-4xl font-black italic tracking-tighter uppercase">Nutrition</h1></header>
            <div className="bg-[#1a1a1a] p-10 rounded-[4rem] border border-white/5 relative overflow-hidden text-center">
              <div className="absolute top-0 right-0 p-10 opacity-5 rotate-12"><Utensils size={120}/></div>
              <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Daily Target</p>
              <h2 className="text-7xl font-black italic tracking-tighter leading-none mb-12">{macros.kcal}<span className="text-lg text-gray-600 ml-2 italic tracking-normal">kcal</span></h2>
              <div className="grid grid-cols-3 gap-4 italic font-black">
                 {[ 
                   { l: 'Carbs', v: (macros.carbs || 0) + 'g', c: 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]' }, 
                   { l: 'Pro', v: (macros.protein || 0) + 'g', c: 'bg-[#c6ff00] shadow-[0_0_10px_rgba(198,255,0,0.3)]' }, 
                   { l: 'Fats', v: (macros.fats || 0) + 'g', c: 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.3)]' } 
                 ].map(m => (
                   <div key={m.l} className="flex flex-col items-center">
                     <div className="w-full h-1 bg-white/5 rounded-full mb-3 overflow-hidden">
                        <div className={`h-full ${m.c}`} style={{width: '70%'}} />
                     </div>
                     <p className="text-[9px] text-gray-600 uppercase mb-1 tracking-widest">{m.l}</p>
                     <p className="text-lg tracking-tighter leading-none">{m.v}</p>
                   </div>
                 ))}
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 text-left">
               <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-6 italic">Integrazione Consigliata</h3>
               <div className="space-y-2">
                 {program?.supplements.length ? program.supplements.map(s => (
                   <div key={s} className="flex items-center justify-between p-4 bg-black/20 rounded-2xl border border-white/5">
                      <span className="text-sm font-bold text-gray-300 italic">{s}</span>
                      <CheckCircle2 size={18} className="text-[#c6ff00]" />
                   </div>
                 )) : <p className="text-gray-600 text-xs italic">Nessun protocollo di integrazione attivo.</p>}
               </div>
            </div>
          </div>
        );
      case 'check':
        return (
          <div className="p-6 space-y-6 pb-24 animate-in slide-in-from-bottom-4">
             <header><p className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.3em] mb-1 italic">Visual Progress</p><h1 className="text-4xl font-black italic tracking-tighter uppercase leading-none">Check-in Photo</h1></header>
             <div className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-[10px] font-black text-gray-500 uppercase italic tracking-widest">Capture Session</h3>
                  <button className="p-4 bg-[#c6ff00] text-black rounded-2xl shadow-xl shadow-[#c6ff00]/10"><Plus size={20}/></button>
                </div>
                <div className="grid grid-cols-3 gap-4 italic font-black">
                   {['FRONT', 'SIDE', 'BACK'].map(v => (
                     <div key={v} className="aspect-[3/4] bg-black rounded-2xl border border-white/5 flex flex-col items-center justify-center gap-2 group active:scale-95 transition-all">
                       <Camera size={24} className="text-gray-800 group-hover:text-[#c6ff00] transition-colors" />
                       <span className="text-[8px] font-black text-gray-700 uppercase">{v}</span>
                     </div>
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
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [isJoiningAthlete, setIsJoiningAthlete] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
          setShowRoleSelection(false);
        } else {
          setShowRoleSelection(true);
        }
      }
      setLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    setAuthError(null);
    try { await signInWithPopup(auth, new GoogleAuthProvider()); } 
    catch (e) { setAuthError("Errore accesso Google. Riprova."); }
  };

  const initPTAccount = async () => {
    if (!currentUser) return;
    const newProfile: UserProfile = {
      uid: currentUser.uid,
      name: currentUser.displayName || "Coach",
      email: currentUser.email || "",
      role: UserRole.PT,
      onboardingComplete: true,
      photoURL: currentUser.photoURL || ""
    };
    await setDoc(doc(db, "users", currentUser.uid), newProfile);
    setProfile(newProfile);
    setShowRoleSelection(false);
  };

  const handleInviteVerified = async (invite: Invite) => {
    if (!currentUser) return;
    const newProfile: UserProfile = {
      uid: currentUser.uid,
      name: currentUser.displayName || invite.athleteName,
      email: currentUser.email || "",
      role: UserRole.CLIENT,
      coachId: invite.ptId,
      onboardingComplete: true,
      photoURL: currentUser.photoURL || ""
    };
    await setDoc(doc(db, "users", currentUser.uid), newProfile);
    await setDoc(doc(db, "users", currentUser.uid, "program", "data"), invite.program);
    await updateDoc(doc(db, "invites", invite.code), { status: 'accepted' });
    setProfile(newProfile);
    setShowRoleSelection(false);
    setIsJoiningAthlete(false);
  };

  if (loading) return <LoadingScreen />;
  if (!currentUser) return <LoginScreen onLogin={handleLogin} error={authError} />;

  if (showRoleSelection) {
    if (isJoiningAthlete) return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8">
        <button onClick={() => setIsJoiningAthlete(false)} className="fixed top-8 left-8 p-3 bg-white/5 rounded-2xl text-gray-500">
          <ArrowLeft size={20}/>
        </button>
        <InviteScreen onVerify={handleInviteVerified} />
      </div>
    );
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-700">
        <h2 className="text-4xl font-black italic tracking-tighter mb-4 uppercase">Identità FitPro</h2>
        <p className="text-gray-500 uppercase text-[10px] tracking-[0.3em] font-black mb-12">Seleziona il tuo ruolo nel sistema</p>
        <div className="w-full max-w-md space-y-6">
          <button onClick={() => setIsJoiningAthlete(true)} className="w-full p-8 bg-[#111] rounded-[2.5rem] border border-white/5 hover:border-[#c6ff00] transition-all text-left group">
             <div className="p-4 bg-[#c6ff00]/10 text-[#c6ff00] rounded-2xl w-fit mb-4"><UserIcon size={24}/></div>
             <h4 className="text-xl font-black mb-1">Sono un Atleta</h4>
             <p className="text-gray-600 text-xs font-medium">Ho ricevuto un codice dal mio PT.</p>
          </button>
          <button onClick={initPTAccount} className="w-full p-8 bg-[#111] rounded-[2.5rem] border border-white/5 hover:border-blue-500 transition-all text-left group">
             <div className="p-4 bg-blue-500/10 text-blue-500 rounded-2xl w-fit mb-4"><ShieldCheck size={24}/></div>
             <h4 className="text-xl font-black mb-1">Sono un Coach</h4>
             <p className="text-gray-600 text-xs font-medium">Voglio gestire i miei atleti d'elite.</p>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <button onClick={() => signOut(auth)} className="fixed top-4 right-4 z-[100] p-3 bg-red-500/10 text-red-400 rounded-full border border-red-500/20 hover:bg-red-500 hover:text-white transition-all">
        <LogOut size={16}/>
      </button>
      {profile?.role === UserRole.PT ? <PTView coach={profile} /> : profile ? <ClientView client={profile} /> : <LoadingScreen />}
    </div>
  );
};

export default App;
