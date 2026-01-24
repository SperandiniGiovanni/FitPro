import React, { useState, useEffect } from 'react';
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, onSnapshot, serverTimestamp, updateDoc, deleteDoc } from 'firebase/firestore';
import { 
  Flame, LogOut, Loader2, Users, Search, Activity, Calendar, ChevronRight, ArrowLeft, Home, 
  Dumbbell, Utensils, Camera, Footprints, TrendingUp, Moon, CheckCircle2, Plus, Save, 
  ShieldCheck, User as UserIcon, Trash2, Ticket, Check, Zap, Copy, Key 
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
interface UserProfile { uid: string; name: string; email: string; role: UserRole; coachId?: string; photoURL?: string; onboardingComplete: boolean; }
interface ProgramExercise { id: string; name: string; sets: string; reps: string; rpe: string; }
interface ClientProgram { exercises: ProgramExercise[]; macros: { carbs: number; protein: number; fats: number; kcal: number; }; supplements: string[]; }
interface Invite { code: string; athleteName: string; ptId: string; status: 'pending' | 'accepted'; program: ClientProgram; }
interface DailyLog { uid: string; date: string; steps?: number; weight?: number; sleep?: number; stress?: number; energy?: number; workoutComplete?: boolean; }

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
  const [activeTab, setActiveTab] = useState<'monitor' | 'program'>('monitor');
  const [newAthleteName, setNewAthleteName] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [latestLog, setLatestLog] = useState<DailyLog | null>(null);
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
      setLatestLog(null);
      let docRef;
      if (selectedClientId) {
        docRef = doc(db, "users", selectedClientId, "program", "data");
        const today = new Date().toISOString().split('T')[0];
        const logSnap = await getDoc(doc(db, "daily_logs", `${selectedClientId}_${today}`));
        if (logSnap.exists()) setLatestLog(logSnap.data() as DailyLog);
      } else if (selectedInviteCode) {
        docRef = doc(db, "invites", selectedInviteCode);
      } else return;

      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as any;
        setProgram(data.program || data);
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
        <button onClick={() => { setSelectedClientId(null); setSelectedInviteCode(null); }} className="mb-6 flex items-center gap-2 text-gray-500"><ArrowLeft size={20}/> Torna alla lista</button>
        <div className="flex justify-between items-center mb-10">
           <h2 className="text-4xl font-black italic uppercase">{athleteName}</h2>
           <button onClick={saveProgram} className="bg-[#c6ff00] text-black px-8 py-3 rounded-2xl font-black flex items-center gap-2"><Save size={20}/> SALVA</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <section className="bg-[#111] p-8 rounded-[2rem] border border-white/5">
              <h3 className="text-blue-400 font-black mb-6 flex items-center gap-2 uppercase tracking-tighter"><Dumbbell/> Allenamento</h3>
              {program.exercises.map((ex, i) => (
                <div key={ex.id} className="flex gap-2 mb-3">
                   <input className="bg-black/50 p-3 rounded-xl flex-1 text-sm outline-none border border-white/5" value={ex.name} onChange={e => {
                     const exs = [...program.exercises]; exs[i].name = e.target.value; setProgram({...program, exercises: exs});
                   }} placeholder="Esercizio"/>
                   <button onClick={() => setProgram({...program, exercises: program.exercises.filter(e => e.id !== ex.id)})} className="text-red-500 p-2"><Trash2 size={16}/></button>
                </div>
              ))}
              <button onClick={() => setProgram({...program, exercises: [...program.exercises, {id: Date.now().toString(), name: '', sets: '', reps: '', rpe: ''}]})} className="w-full py-3 border border-dashed border-white/10 rounded-xl text-xs text-gray-500 mt-4">+ AGGIUNGI</button>
           </section>

           <section className="space-y-6">
              <div className="bg-[#111] p-8 rounded-[2rem] border border-white/5">
                <h3 className="text-orange-500 font-black mb-6 flex items-center gap-2 uppercase tracking-tighter"><Utensils/> Nutrizione</h3>
                <div className="grid grid-cols-2 gap-4">
                  {['kcal', 'protein', 'carbs', 'fats'].map(m => (
                    <div key={m}><label className="text-[10px] text-gray-500 uppercase font-black">{m}</label>
                    <input type="number" className="w-full bg-black/50 p-3 rounded-xl outline-none" value={(program.macros as any)[m]} onChange={e => setProgram({...program, macros: {...program.macros, [m]: parseInt(e.target.value) || 0}})}/></div>
                  ))}
                </div>
              </div>
           </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <header className="flex justify-between items-center mb-12">
        <h1 className="text-5xl font-black italic">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
        <button onClick={() => setShowInviteModal(true)} className="bg-[#c6ff00] text-black px-6 py-4 rounded-2xl font-black text-sm flex items-center gap-2 hover:scale-105 transition-all"><Plus size={20}/> NUOVO ATLETA</button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {invites.map(inv => (
          <div key={inv.code} className="bg-[#111] p-6 rounded-[2rem] border border-dashed border-white/20">
            <h4 className="font-black text-xl mb-1">{inv.athleteName}</h4>
            <p className="text-[#c6ff00] text-xs font-black mb-4">CODICE: {inv.code}</p>
            <button onClick={() => setSelectedInviteCode(inv.code)} className="w-full py-3 bg-white/5 rounded-xl text-[10px] font-black uppercase">Setup Piano</button>
          </div>
        ))}
        {clients.map(c => (
          <button key={c.uid} onClick={() => setSelectedClientId(c.uid)} className="bg-[#111] p-6 rounded-[2rem] border border-white/5 text-left group">
            <h4 className="font-black text-xl group-hover:text-[#c6ff00] transition-colors">{c.name}</h4>
            <p className="text-gray-500 text-xs mb-4">{c.email}</p>
            <div className="flex justify-between items-center text-[10px] font-black text-gray-600 uppercase tracking-widest border-t border-white/5 pt-4"><Activity size={14}/> Monitoraggio Attivo</div>
          </button>
        ))}
      </div>

      {showInviteModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-[#1a1a1a] p-10 rounded-[3rem] border border-white/10 w-full max-w-md">
            <h3 className="text-2xl font-black mb-6 uppercase italic">Nome Atleta</h3>
            <input className="w-full bg-black p-5 rounded-2xl outline-none border border-white/10 mb-6 text-xl font-bold" value={newAthleteName} onChange={e => setNewAthleteName(e.target.value)} placeholder="Esempio: Mario Rossi"/>
            <div className="flex gap-4">
               <button onClick={() => setShowInviteModal(false)} className="flex-1 text-gray-500 font-black uppercase text-xs">Annulla</button>
               <button onClick={async () => {
                 const code = generateInviteCode();
                 await setDoc(doc(db, "invites", code), { code, athleteName: newAthleteName, ptId: coach.uid, status: 'pending', program: { exercises: [], macros: { carbs: 0, protein: 0, fats: 0, kcal: 0 }, supplements: [] } });
                 setNewAthleteName(''); setShowInviteModal(false);
               }} className="flex-1 bg-[#c6ff00] text-black py-4 rounded-xl font-black uppercase text-xs">Crea Invito</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- CLIENT VIEW ---
const ClientView = ({ client }: { client: UserProfile }) => (
  <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-8">
     <div className="w-20 h-20 bg-[#c6ff00] rounded-3xl flex items-center justify-center mb-8 rotate-6"><Flame size={48} className="text-black"/></div>
     <h1 className="text-4xl font-black italic mb-4">CIAO, {client.name.toUpperCase()}</h1>
     <p className="text-gray-500 font-bold text-center">Il tuo Coach sta preparando il tuo piano. Torna tra poco!</p>
  </div>
);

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

  const login = () => signInWithPopup(auth, new GoogleAuthProvider());

  const handleInvite = async () => {
    if (!user) return;
    const snap = await getDoc(doc(db, "invites", inviteCode.toUpperCase()));
    if (snap.exists() && snap.data().status === 'pending') {
      const inv = snap.data() as Invite;
      const newProfile = { uid: user.uid, name: inv.athleteName, email: user.email, role: UserRole.CLIENT, coachId: inv.ptId, onboardingComplete: true };
      await setDoc(doc(db, "users", user.uid), newProfile);
      await updateDoc(doc(db, "invites", inviteCode.toUpperCase()), { status: 'accepted' });
      setProfile(newProfile as any);
    } else alert("Codice non valido");
  };

  if (loading) return <LoadingScreen />;

  if (!user) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-7xl font-black text-white italic mb-12 uppercase tracking-tighter">FitPro<span className="text-[#c6ff00]">V2</span></h1>
      <button onClick={login} className="w-full max-w-xs py-5 bg-white text-black font-black rounded-2xl">ACCEDI CON GOOGLE</button>
    </div>
  );

  if (!profile && !showInviteScreen) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-white">
      <h2 className="text-4xl font-black mb-12 italic uppercase">Benvenuto</h2>
      <div className="grid gap-6 w-full max-w-sm">
        <button onClick={async () => {
           const p = { uid: user.uid, name: user.displayName, email: user.email, role: UserRole.PT, onboardingComplete: true };
           await setDoc(doc(db, "users", user.uid), p); setProfile(p as any);
        }} className="p-10 bg-[#111] rounded-[2rem] border border-white/5 text-left"><ShieldCheck className="text-[#c6ff00] mb-4" size={40}/><h4 className="font-black text-2xl">Personal Trainer</h4></button>
        <button onClick={() => setShowInviteScreen(true)} className="p-10 bg-[#111] rounded-[2rem] border border-white/5 text-left"><UserIcon className="text-blue-500 mb-4" size={40}/><h4 className="font-black text-2xl">Atleta</h4></button>
      </div>
    </div>
  );

  if (showInviteScreen && !profile) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-white text-center">
      <Key size={48} className="text-[#c6ff00] mb-6"/><h2 className="text-3xl font-black mb-8 italic uppercase">Codice Invito</h2>
      <input className="w-full max-w-xs bg-[#111] border-2 border-white/10 rounded-2xl py-5 text-center text-2xl font-black text-[#c6ff00] mb-6 uppercase" value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="FIT-XXXXX"/>
      <button onClick={handleInvite} className="w-full max-w-xs py-5 bg-[#c6ff00] text-black font-black rounded-2xl uppercase">Attiva Account</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
       <button onClick={() => signOut(auth)} className="fixed top-6 right-6 z-[100] p-3 bg-red-500/10 text-red-500 rounded-full border border-red-500/20"><LogOut size={16}/></button>
       {profile?.role === UserRole.PT ? <PTView coach={profile} /> : <ClientView client={profile!} />}
    </div>
  );
}