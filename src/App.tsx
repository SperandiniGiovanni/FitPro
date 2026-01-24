import React, { useState, useEffect } from 'react';
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, onSnapshot, updateDoc } from 'firebase/firestore';
import { 
  Flame, LogOut, Loader2, Activity, ArrowLeft, 
  Dumbbell, Utensils, Plus, Save, 
  ShieldCheck, User as UserIcon, Trash2, Key, CheckCircle2, Footprints, Scale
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
interface UserProfile { uid: string; name: string; email: string; role: UserRole; coachId?: string; onboardingComplete: boolean; }
interface ProgramExercise { id: string; name: string; sets: string; reps: string; rpe: string; }
interface ClientProgram { exercises: ProgramExercise[]; macros: { carbs: number; protein: number; fats: number; kcal: number; }; supplements: string[]; }
interface Invite { code: string; athleteName: string; ptId: string; status: 'pending' | 'accepted'; program: ClientProgram; }
interface DailyLog { weight: string; steps: string; workoutDone: boolean; date: string; }

// --- UTILS ---
const generateInviteCode = () => 'FIT-' + Math.random().toString(36).substring(2, 7).toUpperCase();

const LoadingScreen = () => (
  <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
    <Loader2 className="w-12 h-12 text-[#c6ff00] animate-spin" />
  </div>
);

// --- DASHBOARD PT ---
const PTView = ({ coach }: { coach: UserProfile }) => {
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedInviteCode, setSelectedInviteCode] = useState<string | null>(null);
  const [newAthleteName, setNewAthleteName] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [clientLog, setClientLog] = useState<DailyLog | null>(null);
  const [program, setProgram] = useState<ClientProgram>({ exercises: [], macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 }, supplements: [] });

  useEffect(() => {
    const qC = query(collection(db, "users"), where("coachId", "==", coach.uid));
    const unsubClients = onSnapshot(qC, (snapshot) => setClients(snapshot.docs.map(doc => doc.data() as UserProfile)));
    const qI = query(collection(db, "invites"), where("ptId", "==", coach.uid), where("status", "==", "pending"));
    const unsubInvites = onSnapshot(qI, (snapshot) => setInvites(snapshot.docs.map(doc => doc.data() as Invite)));
    return () => { unsubClients(); unsubInvites(); };
  }, [coach.uid]);

  useEffect(() => {
    const fetchData = async () => {
      if (selectedClientId) {
        const docSnap = await getDoc(doc(db, "users", selectedClientId, "program", "data"));
        if (docSnap.exists()) setProgram(docSnap.data() as ClientProgram);
        const today = new Date().toISOString().split('T')[0];
        const logSnap = await getDoc(doc(db, "users", selectedClientId, "logs", today));
        if (logSnap.exists()) setClientLog(logSnap.data() as DailyLog);
        else setClientLog(null);
      } else if (selectedInviteCode) {
        const invSnap = await getDoc(doc(db, "invites", selectedInviteCode));
        if (invSnap.exists()) setProgram(invSnap.data().program);
      }
    };
    fetchData();
  }, [selectedClientId, selectedInviteCode]);

  const saveProgram = async () => {
    if (selectedClientId) await setDoc(doc(db, "users", selectedClientId, "program", "data"), program);
    else if (selectedInviteCode) await updateDoc(doc(db, "invites", selectedInviteCode), { program: program });
    alert("Piano Salvato!");
  };

  if (selectedClientId || selectedInviteCode) {
    const athleteName = selectedClientId ? clients.find(c => c.uid === selectedClientId)?.name : invites.find(i => i.code === selectedInviteCode)?.athleteName;
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white p-6">
        <button onClick={() => { setSelectedClientId(null); setSelectedInviteCode(null); }} className="mb-6 flex items-center gap-2 text-gray-500 font-bold"><ArrowLeft size={20}/> Lista Atleti</button>
        <div className="flex justify-between items-center mb-8">
           <h2 className="text-3xl font-black italic uppercase">{athleteName}</h2>
           <button onClick={saveProgram} className="bg-[#c6ff00] text-black px-6 py-2 rounded-xl font-black flex items-center gap-2"><Save size={18}/> SALVA</button>
        </div>
        
        {clientLog && (
          <div className="bg-[#c6ff00]/10 border border-[#c6ff00]/20 p-4 rounded-2xl mb-6 flex gap-6">
             <div><p className="text-[10px] uppercase font-bold text-gray-400">Peso Oggi</p><p className="font-black text-[#c6ff00]">{clientLog.weight} kg</p></div>
             <div><p className="text-[10px] uppercase font-bold text-gray-400">Passi</p><p className="font-black text-[#c6ff00]">{clientLog.steps}</p></div>
             <div><p className="text-[10px] uppercase font-bold text-gray-400">Allenamento</p><p className="font-black text-[#c6ff00]">{clientLog.workoutDone ? 'SI' : 'NO'}</p></div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <section className="bg-[#111] p-6 rounded-3xl border border-white/5">
              <h3 className="text-blue-400 font-black mb-4 flex items-center gap-2 uppercase tracking-tighter"><Dumbbell size={18}/> Programma</h3>
              {program.exercises.map((ex, i) => (
                <div key={ex.id} className="flex gap-2 mb-2">
                   <input className="bg-black/40 p-3 rounded-lg flex-1 text-sm outline-none border border-white/5" value={ex.name} onChange={e => {
                     const exs = [...program.exercises]; exs[i].name = e.target.value; setProgram({...program, exercises: exs});
                   }} placeholder="Esercizio"/>
                   <button onClick={() => setProgram({...program, exercises: program.exercises.filter(e => e.id !== ex.id)})} className="text-red-900"><Trash2 size={16}/></button>
                </div>
              ))}
              <button onClick={() => setProgram({...program, exercises: [...program.exercises, {id: Date.now().toString(), name: '', sets: '', reps: '', rpe: ''}]})} className="w-full py-2 border border-dashed border-white/10 rounded-lg text-[10px] text-gray-500 mt-2">+ AGGIUNGI</button>
           </section>
           <section className="bg-[#111] p-6 rounded-3xl border border-white/5">
              <h3 className="text-orange-500 font-black mb-4 flex items-center gap-2 uppercase tracking-tighter"><Utensils size={18}/> Target Macro</h3>
              <div className="grid grid-cols-2 gap-4">
                {['kcal', 'protein', 'carbs', 'fats'].map(m => (
                  <div key={m}><label className="text-[10px] text-gray-500 uppercase font-black">{m}</label>
                  <input type="number" className="w-full bg-black/40 p-3 rounded-lg outline-none" value={(program.macros as any)[m]} onChange={e => setProgram({...program, macros: {...program.macros, [m]: parseInt(e.target.value) || 0}})}/></div>
                ))}
              </div>
           </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6">
      <header className="flex justify-between items-center mb-10">
        <h1 className="text-3xl font-black italic">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
        <button onClick={() => setShowInviteModal(true)} className="bg-[#c6ff00] text-black p-3 rounded-xl font-black"><Plus size={24}/></button>
      </header>
      <div className="space-y-4">
        {invites.map(inv => (
          <div key={inv.code} className="bg-[#111] p-5 rounded-2xl border border-dashed border-white/20 flex justify-between items-center">
            <div><h4 className="font-black uppercase">{inv.athleteName}</h4><p className="text-[#c6ff00] text-[10px] font-black">INVITO: {inv.code}</p></div>
            <button onClick={() => setSelectedInviteCode(inv.code)} className="bg-white/5 px-4 py-2 rounded-lg text-[10px] font-black uppercase">Configura</button>
          </div>
        ))}
        {clients.map(c => (
          <button key={c.uid} onClick={() => setSelectedClientId(c.uid)} className="w-full bg-[#111] p-5 rounded-2xl border border-white/5 text-left flex justify-between items-center group">
            <div><h4 className="font-black uppercase group-hover:text-[#c6ff00]">{c.name}</h4><p className="text-gray-500 text-[10px]">{c.email}</p></div>
            <Activity size={18} className="text-gray-700"/>
          </button>
        ))}
      </div>
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-6 z-50">
          <div className="bg-[#1a1a1a] p-8 rounded-3xl w-full max-w-sm">
            <h3 className="font-black mb-4 uppercase italic">Nuovo Atleta</h3>
            <input className="w-full bg-black p-4 rounded-xl mb-4" value={newAthleteName} onChange={e => setNewAthleteName(e.target.value)} placeholder="Nome e Cognome"/>
            <div className="flex gap-2">
               <button onClick={() => setShowInviteModal(false)} className="flex-1 text-xs font-bold">Annulla</button>
               <button onClick={async () => {
                 const code = generateInviteCode();
                 await setDoc(doc(db, "invites", code), { code, athleteName: newAthleteName, ptId: coach.uid, status: 'pending', program: { exercises: [], macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 }, supplements: [] } });
                 setNewAthleteName(''); setShowInviteModal(false);
               }} className="flex-1 bg-[#c6ff00] text-black py-3 rounded-xl font-black">CREA</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- CLIENT VIEW ---
const ClientView = ({ client }: { client: UserProfile }) => {
  const [program, setProgram] = useState<ClientProgram | null>(null);
  const [log, setLog] = useState<DailyLog>({ weight: '', steps: '', workoutDone: false, date: new Date().toISOString().split('T')[0] });

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "users", client.uid, "program", "data"), (doc) => {
      if (doc.exists()) setProgram(doc.data() as ClientProgram);
    });
    return unsub;
  }, [client.uid]);

  const saveLog = async () => {
    await setDoc(doc(db, "users", client.uid, "logs", log.date), log);
    alert("Check-in salvato!");
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6 pb-24">
      <div className="flex items-center gap-4 mb-8">
         <div className="w-12 h-12 bg-[#c6ff00] rounded-xl flex items-center justify-center rotate-3"><Flame size={24} className="text-black"/></div>
         <div><h1 className="text-xl font-black uppercase italic">Il Tuo Piano</h1><p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">{client.name}</p></div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
         <div className="bg-[#111] p-4 rounded-2xl border border-white/5">
            <p className="text-[10px] font-black text-orange-500 mb-1 uppercase">Calorie</p>
            <p className="text-2xl font-black italic">{program?.macros.kcal || 0}</p>
         </div>
         <div className="bg-[#111] p-4 rounded-2xl border border-white/5">
            <p className="text-[10px] font-black text-blue-500 mb-1 uppercase">Pro/Carb/Fat</p>
            <p className="text-sm font-black text-gray-400">{program?.macros.protein}g / {program?.macros.carbs}g / {program?.macros.fats}g</p>
         </div>
      </div>

      <section className="bg-[#111] p-6 rounded-3xl border border-white/5 mb-6">
         <h3 className="font-black mb-4 flex items-center gap-2 uppercase italic text-[#c6ff00]"><Scale size={18}/> Check-in Oggi</h3>
         <div className="grid grid-cols-2 gap-4 mb-4">
            <input className="bg-black p-3 rounded-xl outline-none text-sm" type="number" placeholder="Peso (kg)" value={log.weight} onChange={e => setLog({...log, weight: e.target.value})}/>
            <input className="bg-black p-3 rounded-xl outline-none text-sm" type="number" placeholder="Passi" value={log.steps} onChange={e => setLog({...log, steps: e.target.value})}/>
         </div>
         <button onClick={() => setLog({...log, workoutDone: !log.workoutDone})} className={`w-full py-3 rounded-xl mb-4 font-black text-xs transition-all ${log.workoutDone ? 'bg-[#c6ff00] text-black' : 'bg-white/5 text-gray-500'}`}>
            {log.workoutDone ? 'ALLENAMENTO COMPLETATO' : 'HAI TRAINING OGGI?'}
         </button>
         <button onClick={saveLog} className="w-full bg-white text-black py-3 rounded-xl font-black text-xs uppercase">Invia Dati al Coach</button>
      </section>

      <section className="space-y-3">
         <h3 className="font-black uppercase italic text-gray-500 text-sm">Esercizi Programmati</h3>
         {program?.exercises.map((ex) => (
           <div key={ex.id} className="bg-[#111] p-4 rounded-2xl border border-white/5 flex items-center justify-between">
              <span className="font-black uppercase text-sm">{ex.name}</span>
              <CheckCircle2 size={18} className="text-gray-800"/>
           </div>
         ))}
      </section>
    </div>
  );
};

// --- APP ROOT ---
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showInviteScreen, setShowInviteScreen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      }
      setLoading(false);
    });
  }, []);

  const handleInvite = async () => {
    if (!user) return;
    const snap = await getDoc(doc(db, "invites", inviteCode.toUpperCase()));
    if (snap.exists() && snap.data().status === 'pending') {
      const inv = snap.data() as Invite;
      const newProfile = { uid: user.uid, name: inv.athleteName, email: user.email || '', role: UserRole.CLIENT, coachId: inv.ptId, onboardingComplete: true };
      await setDoc(doc(db, "users", user.uid), newProfile);
      await updateDoc(doc(db, "invites", inviteCode.toUpperCase()), { status: 'accepted' });
      setProfile(newProfile as any);
    } else alert("Codice non valido");
  };

  if (loading) return <LoadingScreen />;

  if (!user) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6">
      <h1 className="text-5xl font-black text-white italic mb-10">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
      <button onClick={() => signInWithPopup(auth, new GoogleAuthProvider())} className="w-full max-w-xs py-4 bg-white text-black font-black rounded-xl">LOGIN GOOGLE</button>
    </div>
  );

  if (!profile && !showInviteScreen) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-white">
      <h2 className="text-3xl font-black mb-10 uppercase italic">Chi sei?</h2>
      <div className="grid gap-4 w-full max-w-sm">
        <button onClick={async () => {
           const p = { uid: user.uid, name: user.displayName || 'Coach', email: user.email || '', role: UserRole.PT, onboardingComplete: true };
           await setDoc(doc(db, "users", user.uid), p); setProfile(p as any);
        }} className="p-8 bg-[#111] rounded-3xl border border-white/5 text-left"><ShieldCheck className="text-[#c6ff00] mb-2" size={32}/><h4 className="font-black text-xl">Personal Trainer</h4></button>
        <button onClick={() => setShowInviteScreen(true)} className="p-8 bg-[#111] rounded-3xl border border-white/5 text-left"><UserIcon className="text-blue-500 mb-2" size={32}/><h4 className="font-black text-xl">Atleta</h4></button>
      </div>
    </div>
  );

  if (showInviteScreen && !profile) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-white">
      <Key size={40} className="text-[#c6ff00] mb-4"/><h2 className="text-2xl font-black mb-6 uppercase">Inserisci Codice</h2>
      <input className="w-full max-w-xs bg-[#111] border border-white/10 rounded-xl py-4 text-center text-xl font-black text-[#c6ff00] mb-4 uppercase" value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="FIT-XXXXX"/>
      <button onClick={handleInvite} className="w-full max-w-xs py-4 bg-[#c6ff00] text-black font-black rounded-xl uppercase">Attiva</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
       <button onClick={() => signOut(auth)} className="fixed top-4 right-4 z-[100] p-2 bg-red-500/10 text-red-500 rounded-lg border border-red-500/20"><LogOut size={14}/></button>
       {profile?.role === UserRole.PT ? <PTView coach={profile} /> : <ClientView client={profile!} />}
    </div>
  );
}