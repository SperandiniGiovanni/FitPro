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
  Check,
  Zap,
  Copy,
  Layout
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
  const [activeTab, setActiveTab] = useState<'monitor' | 'training' | 'nutrition'>('monitor');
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
        
        // Data consistency for multi-day structure
        if (loadedProgram.exercises && !loadedProgram.days) {
          setProgram({
            days: [{ id: 'day1', name: 'Giorno 1', exercises: loadedProgram.exercises }],
            macros: loadedProgram.macros || { carbs: 0, protein: 0, fats: 0, kcal: 0 },
            supplements: loadedProgram.supplements || []
          });
        } else if (loadedProgram.days && Array.isArray(loadedProgram.days)) {
          setProgram(loadedProgram);
        } else {
          setProgram({
            days: [{ id: 'day1', name: 'Giorno 1', exercises: [] }],
            macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 },
            supplements: []
          });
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
      window.alert("Programma salvato correttamente!");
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
    if (window.confirm("Eliminare questa sessione di allenamento?")) {
      const newDays = program.days.filter((_, i) => i !== idx);
      setProgram({ ...program, days: newDays });
      setActiveDayIdx(0);
    }
  };

  const updateDayName = (val: string) => {
    const newDays = [...program.days];
    if (newDays[activeDayIdx]) {
      newDays[activeDayIdx].name = val;
      setProgram({ ...program, days: newDays });
    }
  };

  const addExercise = () => {
    const newDays = [...program.days];
    if (newDays[activeDayIdx]) {
      const newEx: ProgramExercise = { id: Date.now().toString(), name: '', sets: '', reps: '', rpe: '' };
      newDays[activeDayIdx].exercises.push(newEx);
      setProgram({ ...program, days: newDays });
    }
  };

  if (selectedClientId || selectedInviteCode) {
    const athlete = clients.find(c => c.uid === selectedClientId) || invites.find(i => i.code === selectedInviteCode);
    const displayName = athlete ? (selectedClientId ? (athlete as UserProfile).name : (athlete as Invite).athleteName) : "Atleta";

    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <header className="px-8 py-4 bg-[#111] border-b border-white/5 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-6">
            <button onClick={() => { setSelectedClientId(null); setSelectedInviteCode(null); setActiveTab('monitor'); }} className="p-2 hover:bg-white/5 rounded-xl transition-all text-gray-500">
              <ArrowLeft size={20} />
            </button>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-800 to-black border border-white/10 flex items-center justify-center font-black text-xs text-[#c6ff00]">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="font-black text-lg leading-none tracking-tight text-white">{displayName}</h2>
                <p className="text-[10px] text-[#c6ff00] font-black uppercase tracking-widest">{selectedInviteCode ? 'Configurazione' : 'Performance Tracking'}</p>
              </div>
            </div>
          </div>
          <nav className="flex gap-1.5 bg-black/40 p-1 rounded-2xl border border-white/5">
            {!selectedInviteCode && (
              <button onClick={() => setActiveTab('monitor')} className={`px-6 py-2.5 text-[10px] font-black rounded-xl transition-all ${activeTab === 'monitor' ? 'bg-[#c6ff00] text-black' : 'text-gray-500 hover:text-white'}`}>ANALISI</button>
            )}
            <button onClick={() => setActiveTab('training')} className={`px-6 py-2.5 text-[10px] font-black rounded-xl transition-all ${activeTab === 'training' || (selectedInviteCode && activeTab !== 'nutrition') ? 'bg-[#c6ff00] text-black' : 'text-gray-500 hover:text-white'}`}>WORKOUT</button>
            <button onClick={() => setActiveTab('nutrition')} className={`px-6 py-2.5 text-[10px] font-black rounded-xl transition-all ${activeTab === 'nutrition' ? 'bg-[#c6ff00] text-black' : 'text-gray-500 hover:text-white'}`}>NUTRIZIONE</button>
          </nav>
        </header>

        <main className="p-8 max-w-6xl mx-auto pb-32">
          {activeTab === 'monitor' && !selectedInviteCode ? (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-white">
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
          ) : activeTab === 'training' || (selectedInviteCode && activeTab !== 'nutrition') ? (
            <div className="animate-in slide-in-from-right-4 duration-500 space-y-12">
               <div className="flex justify-between items-center mb-6">
                  <h2 className="text-4xl font-black italic tracking-tighter uppercase leading-none text-white">Training Plan</h2>
                  <button onClick={saveProgram} className="px-10 py-5 bg-[#c6ff00] text-black font-black rounded-2xl text-[10px] uppercase flex items-center gap-3 shadow-2xl shadow-[#c6ff00]/20 active:scale-95 transition-all"><Save size={20}/> Salva Programma</button>
               </div>

               <div className="flex flex-col md:flex-row gap-8">
                  <div className="md:w-64 space-y-2 text-white">
                    <p className="text-[10px] font-black text-gray-600 uppercase mb-4 tracking-widest italic pl-2">Sessioni</p>
                    <div className="flex md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0">
                      {program.days.map((day, idx) => (
                        <button 
                          key={day.id} 
                          onClick={() => setActiveDayIdx(idx)}
                          className={`flex-shrink-0 md:w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left ${activeDayIdx === idx ? 'bg-blue-600 border-blue-400 text-white shadow-xl shadow-blue-500/20' : 'bg-[#111] border-white/5 text-gray-500 hover:border-white/20'}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${activeDayIdx === idx ? 'bg-white/20' : 'bg-white/5'}`}>D{idx + 1}</span>
                            <span className="text-xs font-black uppercase truncate max-w-[100px]">{day.name || 'Giorno ' + (idx+1)}</span>
                          </div>
                          {activeDayIdx === idx && <ChevronRight size={16} />}
                        </button>
                      ))}
                      {program.days.length < 7 && (
                        <button onClick={addNewDay} className="flex-shrink-0 md:w-full p-4 border-2 border-dashed border-white/5 rounded-2xl text-gray-500 hover:text-white hover:border-white/20 transition-all flex items-center justify-center gap-2 font-black text-[10px] uppercase">
                          <Plus size={16}/> Aggiungi Giorno
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1">
                    {program.days[activeDayIdx] ? (
                      <section className="bg-[#111] p-10 rounded-[3rem] border border-white/5 space-y-10 shadow-2xl text-white">
                         <div className="flex justify-between items-end gap-6 mb-4">
                            <div className="flex-1 text-white">
                               <label className="text-[10px] font-black text-gray-600 uppercase mb-3 block tracking-[0.2em] italic text-white/40">NOME SESSIONE</label>
                               <input 
                                  className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 font-black outline-none focus:border-blue-500 text-white text-xl placeholder:text-gray-800" 
                                  placeholder="es. Upper Body Power" 
                                  value={program.days[activeDayIdx].name}
                                  onChange={(e) => updateDayName(e.target.value)}
                               />
                            </div>
                            <button onClick={() => removeDay(activeDayIdx)} className="p-5 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500/20 border border-red-500/20 transition-all"><Trash2 size={24}/></button>
                         </div>

                         <div className="space-y-4">
                            {program.days[activeDayIdx].exercises.length > 0 ? program.days[activeDayIdx].exercises.map((ex, index) => (
                              <div key={ex.id} className="flex flex-wrap lg:flex-nowrap gap-4 p-5 bg-black/20 rounded-[2.5rem] border border-white/5 items-center group hover:border-blue-500/30 transition-all text-white">
                                 <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center font-black text-gray-600 italic group-hover:text-blue-500 transition-colors">#{index+1}</div>
                                 <input 
                                   placeholder="Nome Esercizio..." 
                                   className="bg-transparent border-b border-white/10 flex-1 outline-none py-3 font-black text-sm min-w-[200px] text-white focus:border-blue-500 transition-all" 
                                   value={ex.name}
                                   onChange={(e) => {
                                     const newDays = [...program.days];
                                     newDays[activeDayIdx].exercises[index].name = e.target.value;
                                     setProgram({ ...program, days: newDays });
                                   }}
                                 />
                                 <div className="flex gap-2">
                                   <div className="flex flex-col items-center">
                                     <span className="text-[8px] font-black text-gray-700 uppercase mb-1">Sets</span>
                                     <input placeholder="S" className="w-16 bg-black/40 text-center rounded-xl py-3 text-xs border border-white/10 font-black text-white focus:border-blue-500" value={ex.sets} onChange={(e) => {
                                       const newDays = [...program.days];
                                       newDays[activeDayIdx].exercises[index].sets = e.target.value;
                                       setProgram({ ...program, days: newDays });
                                     }} />
                                   </div>
                                   <div className="flex flex-col items-center">
                                     <span className="text-[8px] font-black text-gray-700 uppercase mb-1">Reps</span>
                                     <input placeholder="R" className="w-16 bg-black/40 text-center rounded-xl py-3 text-xs border border-white/10 font-black text-white focus:border-blue-500" value={ex.reps} onChange={(e) => {
                                       const newDays = [...program.days];
                                       newDays[activeDayIdx].exercises[index].reps = e.target.value;
                                       setProgram({ ...program, days: newDays });
                                     }} />
                                   </div>
                                   <div className="flex flex-col items-center">
                                     <span className="text-[8px] font-black text-gray-700 uppercase mb-1 text-white/40">RPE</span>
                                     <input placeholder="RPE" className="w-16 bg-black/40 text-center rounded-xl py-3 text-xs border border-white/10 font-black text-[#c6ff00] focus:border-[#c6ff00]" value={ex.rpe} onChange={(e) => {
                                       const newDays = [...program.days];
                                       newDays[activeDayIdx].exercises[index].rpe = e.target.value;
                                       setProgram({ ...program, days: newDays });
                                     }} />
                                   </div>
                                 </div>
                                 <button onClick={() => {
                                    const newDays = [...program.days];
                                    newDays[activeDayIdx].exercises = newDays[activeDayIdx].exercises.filter((_, i) => i !== index);
                                    setProgram({ ...program, days: newDays });
                                 }} className="p-3 text-gray-800 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={18}/></button>
                              </div>
                            )) : (
                              <div className="text-center py-20 bg-black/20 rounded-[3rem] border border-dashed border-white/10">
                                 <p className="text-gray-600 font-black italic uppercase tracking-[0.2em] text-xs">Aggiungi il primo esercizio.</p>
                              </div>
                            )}
                         </div>

                         <button onClick={addExercise} className="w-full py-8 border-2 border-dashed border-white/10 rounded-[2.5rem] flex items-center justify-center gap-3 text-gray-500 hover:text-blue-500 hover:border-blue-500/30 transition-all group italic font-black text-xs uppercase tracking-[0.3em]">
                            <Plus size={24}/> Aggiungi Esercizio alla Sessione
                         </button>
                      </section>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-96 bg-[#111] rounded-[3rem] border border-dashed border-white/5">
                        <Dumbbell size={48} className="text-gray-800 mb-4" />
                        <p className="text-gray-600 font-black italic uppercase tracking-widest text-xs">Seleziona una giornata</p>
                      </div>
                    )}
                  </div>
               </div>
            </div>
          ) : (
            <div className="animate-in slide-in-from-right-4 duration-500 space-y-12">
               <div className="flex justify-between items-center mb-6">
                  <h2 className="text-4xl font-black italic tracking-tighter uppercase leading-none text-white">Macro Setup</h2>
                  <button onClick={saveProgram} className="px-10 py-5 bg-[#c6ff00] text-black font-black rounded-2xl text-[10px] uppercase flex items-center gap-3 shadow-2xl shadow-[#c6ff00]/20 active:scale-95 transition-all text-black"><Save size={20}/> Salva Macro</button>
               </div>

               <section className="bg-[#111] p-12 rounded-[4rem] border border-white/5 shadow-2xl text-white">
                  <h3 className="text-3xl font-black italic flex items-center gap-4 text-orange-500 mb-12 uppercase tracking-tighter leading-none"><Utensils size={36}/> TARGET GIORNALIERI</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
                     {[
                       { k: 'kcal', l: 'Calorie', v: program.macros.kcal, c: 'focus:border-orange-500' },
                       { k: 'protein', l: 'Proteine', v: program.macros.protein, c: 'focus:border-orange-500' },
                       { k: 'carbs', l: 'Carboidrati', v: program.macros.carbs, c: 'focus:border-orange-500' },
                       { k: 'fats', l: 'Grassi', v: program.macros.fats, c: 'focus:border-orange-500' },
                     ].map(m => (
                       <div key={m.k}>
                         <label className="text-[10px] font-black text-gray-600 uppercase mb-3 block tracking-widest italic">{m.l}</label>
                         <input 
                           type="number" 
                           className={`w-full bg-black/40 border border-white/10 rounded-2xl p-6 font-black outline-none transition-all text-white text-2xl ${m.c}`} 
                           value={m.v || ''}
                           onChange={(e) => setProgram({ ...program, macros: { ...program.macros, [m.k as keyof typeof program.macros]: parseInt(e.target.value) || 0 } })}
                         />
                       </div>
                     ))}
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 uppercase mb-4 block tracking-widest italic text-white/40">Protocollo Integrazione</label>
                    <textarea 
                      className="w-full bg-black/40 border border-white/10 rounded-[2.5rem] p-8 font-bold text-sm outline-none focus:border-orange-500 min-h-[180px] text-white leading-relaxed" 
                      placeholder="es. Creatina, Whey, Omega 3..."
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
    <div className="flex min-h-screen text-white">
      <aside className="w-72 bg-[#111] border-r border-white/5 p-8 hidden md:flex flex-col">
        <h1 className="text-2xl font-black italic tracking-tighter mb-12 leading-none uppercase">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
        <nav className="space-y-3 flex-1">
          <button className="w-full flex items-center gap-4 p-4 bg-[#c6ff00]/10 text-[#c6ff00] rounded-2xl font-black text-sm"><Users size={20}/> Atleti Attivi</button>
          <button className="w-full flex items-center gap-4 p-4 text-gray-500 hover:text-white rounded-2xl font-black text-sm transition-all"><Layout size={20}/> Gestione Inviti</button>
        </nav>
        <div className="pt-8 border-t border-white/5 flex items-center gap-4">
           <img src={coach.photoURL} alt="Coach" className="w-10 h-10 rounded-xl border border-white/10" />
           <div className="overflow-hidden"><p className="font-bold truncate text-sm">{coach.name}</p><p className="text-[10px] text-[#c6ff00] font-black uppercase tracking-tighter italic">COACH ELITE</p></div>
        </div>
      </aside>

      <main className="flex-1 p-8 md:p-12 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-end gap-6 mb-12">
          <div><h2 className="text-5xl font-black tracking-tight mb-2 italic uppercase leading-none text-white">Team Dashboard</h2><p className="text-gray-500 font-medium tracking-wide">Gestisci i tuoi {clients.length} atleti d'elite.</p></div>
          <button onClick={() => setShowInviteModal(true)} className="px-8 py-5 bg-[#c6ff00] text-black font-black rounded-2xl text-[10px] uppercase flex items-center gap-2 shadow-2xl shadow-[#c6ff00]/20 active:scale-95 transition-all text-black"><Plus size={18}/> NUOVO SLOT ATLETA</button>
        </header>

        {invites.length > 0 && (
          <section className="mb-16 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.4em] mb-8 italic flex items-center gap-4 text-white">Slot in Sospeso <div className="h-[1px] flex-1 bg-white/5"></div></h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {invites.map(invite => (
                <div key={invite.code} className="bg-[#111] p-8 rounded-[2.5rem] border border-dashed border-white/10 flex flex-col justify-between group hover:border-[#c6ff00]/30 transition-all text-white">
                  <div className="mb-8">
                    <div className="flex justify-between items-start mb-6">
                      <h4 className="font-black text-xl truncate pr-2 uppercase italic text-white">{invite.athleteName}</h4>
                      <button onClick={() => deleteInvite(invite.code)} className="p-2 text-gray-800 hover:text-red-500 transition-colors"><Trash2 size={18}/></button>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-black/40 rounded-2xl border border-white/5 text-white">
                      <p className="text-[12px] text-[#c6ff00] font-black uppercase tracking-[0.2em] italic">{invite.code}</p>
                      <button onClick={() => { navigator.clipboard.writeText(invite.code); window.alert("Codice copiato!"); }} className="p-2 bg-white/5 rounded-lg text-gray-400 hover:text-white"><Copy size={16}/></button>
                    </div>
                  </div>
                  <button onClick={() => setSelectedInviteCode(invite.code)} className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all text-white">Setup Iniziale</button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.4em] mb-8 italic flex items-center gap-4 text-white">Roster Attivo <div className="h-[1px] flex-1 bg-white/5"></div></h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {clients.map(c => (
              <button key={c.uid} onClick={() => setSelectedClientId(c.uid)} className="bg-[#1a1a1a] p-8 rounded-[3rem] border border-white/5 hover:border-[#c6ff00]/40 transition-all text-left group hover:-translate-y-2 duration-500 shadow-2xl shadow-black text-white">
                <div className="flex items-center gap-6 mb-8 text-white text-white">
                  <img src={c.photoURL} alt={c.name} className="w-20 h-20 rounded-[2rem] border-2 border-transparent group-hover:border-[#c6ff00] transition-all object-cover shadow-xl" />
                  <div className="overflow-hidden"><h4 className="font-black text-2xl leading-tight truncate uppercase italic text-white">{c.name}</h4><p className="text-[10px] text-gray-500 uppercase font-black tracking-widest italic truncate text-white/40">{c.email}</p></div>
                </div>
                <div className="flex justify-between items-center pt-6 border-t border-white/5 text-white">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-3 text-white/50"><Activity size={14} className="text-[#c6ff00]"/> Live Monitoring</span>
                  <div className="p-2 bg-white/5 rounded-xl group-hover:bg-[#c6ff00] group-hover:text-black transition-all"><ChevronRight size={20} /></div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {showInviteModal && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="bg-[#111] w-full max-w-md p-10 rounded-[3.5rem] border border-white/10 shadow-2xl relative text-white">
              <h3 className="text-3xl font-black italic mb-2 tracking-tighter uppercase leading-none text-white">Crea Atleta</h3>
              <p className="text-gray-500 text-sm mb-10 font-medium italic">Genera un codice per un nuovo atleta d'elite.</p>
              <input 
                autoFocus
                className="w-full bg-black/60 border border-white/10 rounded-2xl p-6 font-black outline-none focus:border-[#c6ff00] mb-8 text-white text-lg placeholder:text-gray-800" 
                placeholder="Nome e Cognome..." 
                value={newAthleteName}
                onChange={(e) => setNewAthleteName(e.target.value)}
              />
              <div className="flex gap-4">
                <button onClick={() => setShowInviteModal(false)} className="flex-1 py-5 text-gray-500 font-black text-[10px] uppercase tracking-[0.3em]">Annulla</button>
                <button onClick={createInvite} className="flex-1 py-5 bg-[#c6ff00] text-black font-black rounded-2xl text-[10px] uppercase shadow-2xl shadow-[#c6ff00]/30 tracking-[0.3em] text-black">Crea Codice</button>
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
      <div className="w-24 h-2 bg-[#c6ff00] rounded-full mb-12 shadow-[0_0_20px_rgba(198,255,0,0.5)]"></div>
      <h2 className="text-6xl font-black text-white mb-4 tracking-tighter leading-none italic uppercase">Unlock<br/>Access</h2>
      <p className="text-gray-500 mb-16 font-medium uppercase text-[10px] tracking-[0.4em] italic text-white/50">Inserisci il codice FIT-XXXXX per attivare il profilo</p>
      <div className="w-full max-w-sm space-y-6">
        <input 
          className="w-full bg-[#111] border border-white/10 rounded-[2.5rem] p-8 text-center text-4xl font-black tracking-[0.3em] outline-none focus:border-[#c6ff00] text-[#c6ff00] uppercase placeholder:text-gray-900 shadow-inner" 
          placeholder="FIT-XXXXX" 
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        {error && <p className="text-red-500 text-[11px] font-black uppercase tracking-widest animate-pulse">{error}</p>}
        <button 
          onClick={verifyCode}
          disabled={loading || code.length < 5}
          className="w-full py-8 bg-white text-black font-black rounded-[2.5rem] text-sm uppercase flex items-center justify-center gap-4 disabled:opacity-20 transition-all active:scale-95 shadow-2xl text-black"
        >
          {loading ? <Loader2 className="animate-spin" size={24}/> : <Check size={24}/>} ATTIVA ACCOUNT ATLETA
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
      window.alert("Dati salvati!");
    } catch (e) { console.error(e); }
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'home':
        return (
          <div className="p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 text-white">
            <header><p className="text-[#c6ff00] font-black text-[10px] uppercase tracking-[0.4em] mb-2 italic">Athlete Hub</p><h1 className="text-6xl font-black italic tracking-tighter leading-none uppercase text-white">Ciao,<br/>{client.name.split(' ')[0]}</h1></header>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 group relative overflow-hidden shadow-xl text-white">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest italic text-white/50">Passi</p>
                <div className="flex items-center gap-2">
                  <input type="number" placeholder="0" className="bg-transparent text-4xl font-black w-full outline-none text-[#c6ff00] tracking-tighter" value={steps} onChange={(e) => setSteps(e.target.value)} />
                  <button onClick={() => saveDailyLog({ steps: parseInt(steps) })} className="p-3 bg-white/5 rounded-xl opacity-0 group-hover:opacity-100 transition-all text-[#c6ff00]"><Save size={18}/></button>
                </div>
              </div>
              <div className="bg-[#1a1a1a] p-6 rounded-[2.5rem] border border-white/5 group relative overflow-hidden shadow-xl text-white">
                <p className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest italic text-white/50">Peso kg</p>
                <div className="flex items-center gap-2">
                  <input type="number" step="0.1" placeholder="0.0" className="bg-transparent text-4xl font-black w-full outline-none text-blue-400 tracking-tighter" value={weight} onChange={(e) => setWeight(e.target.value)} />
                  <button onClick={() => saveDailyLog({ weight: parseFloat(weight) })} className="p-3 bg-white/5 rounded-xl opacity-0 group-hover:opacity-100 transition-all text-blue-400"><Save size={18}/></button>
                </div>
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-10 rounded-[3.5rem] border border-white/5 space-y-10 shadow-2xl text-white">
              <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-[0.3em] italic text-sm mb-6 flex items-center justify-between text-white">
                <span>Metriche Benessere</span>
                <span className="text-[10px] text-[#c6ff00] tracking-normal">DAILY</span>
              </h3>
              {['Sonno', 'Stress', 'Energia'].map(stat => (
                <div key={stat} className="space-y-4">
                  <div className="flex justify-between text-[11px] font-black uppercase tracking-wider text-white"><span>{stat}</span><span className="text-[#c6ff00]">8/10</span></div>
                  <input type="range" min="1" max="10" className="w-full accent-[#c6ff00] h-1" />
                </div>
              ))}
              <button onClick={() => saveDailyLog({})} className="w-full py-6 bg-[#c6ff00] text-black font-black rounded-[2.5rem] text-[10px] uppercase tracking-[0.3em] shadow-2xl shadow-[#c6ff00]/30 active:scale-95 transition-all text-black">Salva Dati</button>
            </div>
          </div>
        );
      case 'train':
        const currentDay = program?.days?.[selectedDayIdx];
        return (
          <div className="p-6 space-y-8 pb-32 animate-in slide-in-from-bottom-4 text-white">
            <header className="mb-10 text-white">
               <p className="text-blue-500 font-black text-[10px] uppercase tracking-[0.4em] mb-2 italic">Workout Protocol</p>
               <h1 className="text-5xl font-black italic tracking-tighter uppercase mb-6 leading-none">{currentDay?.name || 'Workout'}</h1>
               <div className="flex flex-wrap gap-3">
                  {program?.days?.map((day, idx) => (
                     <button 
                        key={day.id} 
                        onClick={() => setSelectedDayIdx(idx)}
                        className={`px-6 py-3 rounded-[1.2rem] text-[10px] font-black uppercase transition-all border ${selectedDayIdx === idx ? 'bg-blue-500 text-white border-blue-400 shadow-xl shadow-blue-500/30' : 'bg-white/5 text-gray-500 border-white/5 hover:bg-white/10'}`}
                     >
                        {day.name || 'D' + (idx+1)}
                     </button>
                  ))}
               </div>
            </header>

            <div className="space-y-6">
              {currentDay?.exercises.length ? currentDay.exercises.map((ex, idx) => (
                <div key={ex.id} className="bg-[#1a1a1a] p-8 rounded-[3.5rem] border border-white/5 shadow-xl text-white">
                  <div className="flex items-center gap-5 mb-8 text-white">
                    <div className="w-16 h-16 bg-black rounded-[1.5rem] border border-blue-500/20 flex items-center justify-center font-black text-blue-500 italic text-xl shadow-inner text-blue-500">#{idx+1}</div>
                    <div><h4 className="font-black text-2xl tracking-tighter leading-none mb-2 uppercase italic text-white">{ex.name}</h4><p className="text-[10px] text-gray-500 font-black uppercase tracking-widest italic text-white/50">Intensità: {ex.rpe} RPE</p></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center font-black italic text-white">
                    <div className="bg-black/40 p-5 rounded-[1.5rem] border border-white/5 text-white/50"><p className="text-[9px] uppercase mb-2">Sets</p><p className="text-2xl text-white">{ex.sets}</p></div>
                    <div className="bg-black/40 p-5 rounded-[1.5rem] border border-white/5 text-white/50"><p className="text-[9px] uppercase mb-2">Reps</p><p className="text-2xl text-white">{ex.reps}</p></div>
                    <div className="bg-black/40 p-5 rounded-[1.5rem] border border-white/5 text-white/30"><p className="text-[9px] uppercase mb-2">RPE</p><p className="text-2xl text-[#c6ff00]">{ex.rpe}</p></div>
                  </div>
                </div>
              )) : <div className="text-center py-24 bg-[#1a1a1a] rounded-[3.5rem] italic text-gray-700 border border-dashed border-white/10 uppercase font-black text-sm tracking-[0.2em] text-white">Nessuna scheda attiva.</div>}
              {currentDay?.exercises.length && (
                <button onClick={() => saveDailyLog({ workoutComplete: true })} className="w-full py-8 bg-blue-500 text-white font-black rounded-[2.5rem] text-[11px] uppercase tracking-[0.3em] shadow-2xl shadow-blue-500/40 active:scale-95 mt-6 transition-all text-white">Allenamento Completato</button>
              )}
            </div>
          </div>
        );
      case 'food':
        const macros = program?.macros || { kcal: 0, protein: 0, carbs: 0, fats: 0 };
        return (
          <div className="p-6 space-y-8 pb-32 animate-in slide-in-from-bottom-4 text-center text-white">
            <header className="text-left text-white"><p className="text-orange-500 font-black text-[10px] uppercase tracking-[0.4em] mb-2 italic text-orange-500">Fuel for performance</p><h1 className="text-5xl font-black italic tracking-tighter uppercase text-white leading-none">Nutrition</h1></header>
            <div className="bg-[#1a1a1a] p-12 rounded-[4.5rem] border border-white/5 relative overflow-hidden text-center shadow-2xl text-white">
              <div className="absolute top-0 right-0 p-12 opacity-5 rotate-12 text-white"><Utensils size={150}/></div>
              <p className="text-gray-500 text-[11px] font-black uppercase tracking-[0.3em] mb-3 italic text-white/50">Daily Target</p>
              <h2 className="text-8xl font-black italic tracking-tighter leading-none mb-16 text-white">{macros.kcal}<span className="text-xl text-gray-700 ml-3 italic tracking-normal text-white/40">kcal</span></h2>
              <div className="grid grid-cols-3 gap-6 italic font-black text-white">
                 {[ 
                   { l: 'Carbs', v: (macros.carbs || 0) + 'g', c: 'bg-blue-500' }, 
                   { l: 'Pro', v: (macros.protein || 0) + 'g', c: 'bg-[#c6ff00]' }, 
                   { l: 'Fats', v: (macros.fats || 0) + 'g', c: 'bg-orange-500' } 
                 ].map(m => (
                   <div key={m.l} className="flex flex-col items-center">
                     <div className="w-full h-1 bg-white/5 rounded-full mb-4 overflow-hidden text-white/20">
                        <div className={`h-full ${m.c} shadow-[0_0_15px_rgba(255,255,255,0.1)]`} style={{width: '75%'}} />
                     </div>
                     <p className="text-[10px] text-gray-700 uppercase mb-2 tracking-widest text-white/40">{m.l}</p>
                     <p className="text-2xl tracking-tighter leading-none text-white">{m.v}</p>
                   </div>
                 ))}
              </div>
            </div>
            <div className="bg-[#1a1a1a] p-10 rounded-[3.5rem] border border-white/5 text-left shadow-2xl text-white">
               <h3 className="text-[11px] font-black text-gray-500 uppercase tracking-[0.2em] mb-8 italic text-white/40">Integrazione Consigliata</h3>
               <div className="space-y-3">
                 {program?.supplements.length ? program.supplements.map(s => (
                   <div key={s} className="flex items-center justify-between p-5 bg-black/20 rounded-[1.8rem] border border-white/5 hover:border-orange-500/20 transition-all text-white">
                      <span className="text-sm font-bold text-gray-300 italic uppercase tracking-tight text-white">{s}</span>
                      <CheckCircle2 size={24} className="text-orange-500" />
                   </div>
                 )) : <p className="text-gray-700 text-xs italic font-black uppercase tracking-widest text-white/20">Nessun protocollo attivo.</p>}
               </div>
            </div>
          </div>
        );
      case 'check':
        return (
          <div className="p-6 space-y-8 pb-32 animate-in slide-in-from-bottom-4 text-white">
             <header className="text-white"><p className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.4em] mb-2 italic">Progress Monitoring</p><h1 className="text-5xl font-black italic tracking-tighter uppercase leading-none text-white">Visual Log</h1></header>
             <div className="bg-[#1a1a1a] p-10 rounded-[4rem] border border-white/5 shadow-2xl text-white">
                <div className="flex justify-between items-center mb-10">
                  <h3 className="text-[11px] font-black text-gray-500 uppercase italic tracking-[0.2em] text-white/40">Check Fotografico</h3>
                  <button className="p-5 bg-indigo-500 text-white rounded-[1.5rem] shadow-xl shadow-indigo-500/30 text-white"><Plus size={24}/></button>
                </div>
                <div className="grid grid-cols-3 gap-4 italic font-black text-white">
                   {['FRONT', 'SIDE', 'BACK'].map(v => (
                     <div key={v} className="aspect-[3/4] bg-black rounded-[2rem] border border-white/5 flex flex-col items-center justify-center gap-4 group active:scale-95 transition-all cursor-pointer">
                       <Camera size={28} className="text-gray-800 group-hover:text-indigo-400 transition-colors" />
                       <span className="text-[9px] font-black text-gray-700 uppercase tracking-widest text-white">{v}</span>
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
      <div className="max-w-md mx-auto">{renderContent()}</div>
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#1a1a1a]/80 backdrop-blur-3xl border-t border-white/5 px-8 pt-5 pb-10 flex justify-between items-center z-50 rounded-t-[3.5rem] shadow-2xl shadow-black">
        {[ { id: 'home', i: <Home/>, l: 'Hub' }, { id: 'train', i: <Dumbbell/>, l: 'Train' }, { id: 'food', i: <Utensils/>, l: 'Fuel' }, { id: 'check', i: <Camera/>, l: 'Log' } ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex flex-col items-center gap-3 transition-all ${activeTab === tab.id ? 'text-[#c6ff00] scale-110' : 'text-gray-600 hover:text-white'}`}>
            <div className={`p-3 rounded-[1.5rem] transition-all border ${activeTab === tab.id ? 'bg-[#c6ff00]/10 border-[#c6ff00]/20 shadow-[0_0_15px_rgba(198,255,0,0.1)]' : 'border-transparent text-white/20'}`}>{tab.i}</div>
            <span className="text-[9px] font-black uppercase tracking-[0.2em] leading-none text-white">{tab.l}</span>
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
    catch (e) { setAuthError("Errore Google Auth. Riprova."); }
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
    // Crea il profilo utente
    await setDoc(doc(db, "users", currentUser.uid), newProfile);
    // Clona il programma dall'invito al database dell'utente (quello personalizzato dal PT)
    await setDoc(doc(db, "users", currentUser.uid, "program", "data"), invite.program);
    // Segna l'invito come accettato
    await updateDoc(doc(db, "invites", invite.code), { status: 'accepted' });
    
    setProfile(newProfile);
    setShowRoleSelection(false);
    setIsJoiningAthlete(false);
  };

  if (loading) return <LoadingScreen />;
  if (!currentUser) return <LoginScreen onLogin={handleLogin} error={authError} />;

  if (showRoleSelection) {
    if (isJoiningAthlete) return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-white">
        <button onClick={() => setIsJoiningAthlete(false)} className="fixed top-8 left-8 p-3 bg-white/5 rounded-2xl text-gray-500 hover:text-white transition-all text-white">
          <ArrowLeft size={24}/>
        </button>
        <InviteScreen onVerify={handleInviteVerified} />
      </div>
    );
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-700 text-white">
        <h2 className="text-6xl font-black italic tracking-tighter mb-4 uppercase leading-none text-white">FitPro<span className="text-[#c6ff00]">V2</span></h2>
        <p className="text-gray-500 uppercase text-[10px] tracking-[0.5em] font-black mb-16 italic text-white/40">Identità del Sistema</p>
        <div className="w-full max-w-md space-y-6">
          <button onClick={() => setIsJoiningAthlete(true)} className="w-full p-10 bg-[#111] rounded-[3rem] border border-white/5 hover:border-[#c6ff00] transition-all text-left group shadow-2xl text-white">
             <div className="p-5 bg-[#c6ff00]/10 text-[#c6ff00] rounded-2xl w-fit mb-6 border border-[#c6ff00]/20 shadow-lg shadow-[#c6ff00]/10 transition-all group-hover:scale-110 text-[#c6ff00]"><UserIcon size={32}/></div>
             <h4 className="text-2xl font-black mb-2 uppercase italic text-white">Sono un Atleta</h4>
             <p className="text-gray-600 text-sm font-medium text-white/40">Ho ricevuto un codice esclusivo dal mio coach.</p>
          </button>
          <button onClick={initPTAccount} className="w-full p-10 bg-[#111] rounded-[3rem] border border-white/5 hover:border-blue-500 transition-all text-left group shadow-2xl text-white">
             <div className="p-5 bg-blue-500/10 text-blue-500 rounded-2xl w-fit mb-6 border border-blue-400/20 shadow-lg shadow-blue-500/10 transition-all group-hover:scale-110 text-blue-500"><ShieldCheck size={32}/></div>
             <h4 className="text-2xl font-black mb-2 uppercase italic text-white">Sono un Coach</h4>
             <p className="text-gray-600 text-sm font-medium text-white/40">Voglio gestire la performance del mio team.</p>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <button onClick={() => signOut(auth)} className="fixed top-6 right-8 z-[100] p-4 bg-red-500/10 text-red-400 rounded-2xl border border-red-500/20 hover:bg-red-500 hover:text-white transition-all shadow-xl active:scale-95 text-red-400">
        <LogOut size={20}/>
      </button>
      {profile?.role === UserRole.PT ? <PTView coach={profile} /> : profile ? <ClientView client={profile} /> : <LoadingScreen />}
    </div>
  );
};

export default App;