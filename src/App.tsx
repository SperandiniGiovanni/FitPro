import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, onSnapshot, updateDoc } from 'firebase/firestore';
import { 
  Flame, LogOut, Loader2, Users, ChevronRight, ArrowLeft, 
  Dumbbell, Utensils, Plus, Save, ShieldCheck, User as UserIcon, Trash2, Key 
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
interface Exercise { name: string; sets: string; reps: string; rpe: string; }
interface Program {
  workout: Exercise[];
  macros: { carbs: number; pro: number; fats: number };
  supplements: string;
}
interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  inviteCode?: string;
  coachId?: string;
  program?: Program;
}

// --- LOADING SCREEN ---
const LoadingScreen = () => (
  <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
    <Loader2 className="w-12 h-12 text-[#c6ff00] animate-spin" />
  </div>
);

// --- DASHBOARD PERSONAL TRAINER ---
const PTView = ({ coach }: { coach: UserProfile }) => {
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [newClientName, setNewClientName] = useState('');

  useEffect(() => {
    const q = query(collection(db, "users"), where("coachId", "==", coach.uid));
    return onSnapshot(q, (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
    });
  }, [coach.uid]);

  const createInvite = async () => {
    if (!newClientName) return;
    const code = 'FIT-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    const tempId = 'temp_' + Date.now();
    await setDoc(doc(db, "users", tempId), {
      name: newClientName,
      inviteCode: code,
      coachId: coach.uid,
      role: UserRole.CLIENT,
      onboardingComplete: false,
      program: { workout: [], macros: { carbs: 0, pro: 0, fats: 0 }, supplements: "" }
    });
    setNewClientName('');
    alert(`Atleta Creato! Codice: ${code}`);
  };

  const saveProgram = async () => {
    if (!selectedClientId || !editingProgram) return;
    await updateDoc(doc(db, "users", selectedClientId), { program: editingProgram });
    alert("Piano aggiornato!");
  };

  if (selectedClientId) {
    const client = clients.find(c => (c as any).id === selectedClientId || c.uid === selectedClientId);
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white p-6 pb-24">
        <button onClick={() => setSelectedClientId(null)} className="flex items-center gap-2 text-gray-400 mb-8"><ArrowLeft size={20}/> Lista Atleti</button>
        <h2 className="text-3xl font-black mb-8 uppercase italic">Setup: {client?.name}</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111] p-6 rounded-3xl border border-white/5">
            <h3 className="text-lg font-black mb-4 flex items-center gap-2 text-[#c6ff00]"><Dumbbell size={18}/> ALLENAMENTO</h3>
            {editingProgram?.workout.map((ex, idx) => (
              <div key={idx} className="flex gap-2 mb-2 bg-black/20 p-2 rounded-xl">
                <input className="bg-transparent text-sm flex-1 outline-none" value={ex.name} onChange={e => {
                  const w = [...editingProgram.workout]; w[idx].name = e.target.value; setEditingProgram({...editingProgram, workout: w});
                }} placeholder="Esercizio"/>
                <button onClick={() => {
                  const w = editingProgram.workout.filter((_, i) => i !== idx); setEditingProgram({...editingProgram, workout: w});
                }}><Trash2 size={14} className="text-red-500"/></button>
              </div>
            ))}
            <button onClick={() => setEditingProgram(p => p ? {...p, workout: [...p.workout, {name:'', sets:'', reps:'', rpe:''}]} : null)} className="w-full py-2 mt-4 border border-dashed border-white/10 rounded-xl text-xs text-gray-500">+ AGGIUNGI ESERCIZIO</button>
          </div>
          <div className="space-y-6">
            <div className="bg-[#111] p-6 rounded-3xl border border-white/5">
              <h3 className="text-lg font-black mb-4 flex items-center gap-2 text-blue-400"><Utensils size={18}/> MACROS</h3>
              <div className="grid grid-cols-3 gap-2">
                {['carbs', 'pro', 'fats'].map(m => (
                  <div key={m} className="bg-black/40 p-2 rounded-xl text-center">
                    <p className="text-[8px] uppercase text-gray-500 mb-1">{m}</p>
                    <input type="number" className="bg-transparent text-center font-black w-full" value={(editingProgram?.macros as any)[m]} onChange={e => setEditingProgram(p => p ? {...p, macros: {...p.macros, [m]: parseInt(e.target.value) || 0}} : null)}/>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={saveProgram} className="w-full py-5 bg-[#c6ff00] text-black font-black rounded-2xl shadow-lg">SALVA PIANO</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 text-white min-h-screen">
      <h1 className="text-4xl font-black italic mb-8">FITPRO<span className="text-[#c6ff00]">V2</span></h1>
      <div className="bg-[#111] p-6 rounded-3xl border border-white/5 mb-10">
        <h3 className="font-black mb-4 text-sm uppercase tracking-widest text-gray-400">Nuovo Atleta</h3>
        <div className="flex gap-4">
          <input className="flex-1 bg-black border border-white/10 rounded-xl px-4 text-sm outline-none" placeholder="Nome Atleta" value={newClientName} onChange={e => setNewClientName(e.target.value)}/>
          <button onClick={createInvite} className="bg-[#c6ff00] text-black px-6 rounded-xl font-black text-sm flex items-center gap-2"><Plus size={18}/> CREA</button>
        </div>
      </div>
      <div className="grid gap-4">
        {clients.map(c => (
          <div key={(c as any).id || c.uid} className="bg-[#111] p-5 rounded-3xl border border-white/5 flex justify-between items-center group">
            <div><h4 className="font-black text-lg">{c.name}</h4><p className="text-[10px] text-gray-500">{c.inviteCode ? `Codice: ${c.inviteCode}` : 'Attivo ✅'}</p></div>
            <button onClick={() => { setSelectedClientId((c as any).id || c.uid); setEditingProgram(c.program || null); }} className="p-3 bg-white/5 rounded-2xl group-hover:bg-[#c6ff00] group-hover:text-black transition-all"><ChevronRight size={20}/></button>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- APP ROOT ---
const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [tempCode, setTempCode] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      }
      setLoading(false);
    });
  }, []);

  const handleCodeAccess = async () => {
    if (!currentUser) return;
    const q = query(collection(db, "users"), where("inviteCode", "==", tempCode.toUpperCase()));
    return onSnapshot(q, async (snap) => {
      if (!snap.empty) {
        const tempDoc = snap.docs[0];
        const data = tempDoc.data();
        const finalProfile = { ...data, uid: currentUser.uid, inviteCode: null, onboardingComplete: true };
        await setDoc(doc(db, "users", currentUser.uid), finalProfile);
        setProfile(finalProfile as any);
      } else { alert("Codice non valido"); }
    });
  };

  if (loading) return <LoadingScreen />;
  if (!currentUser) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 bg-[#c6ff00] rounded-3xl flex items-center justify-center mb-8 rotate-6 shadow-2xl"><Flame size={48} /></div>
      <h1 className="text-6xl font-black text-white italic mb-12 uppercase tracking-tighter">FitPro</h1>
      <button onClick={() => signInWithPopup(auth, new GoogleAuthProvider())} className="w-full max-w-xs py-5 bg-white text-black font-black rounded-2xl">ACCEDI CON GOOGLE</button>
    </div>
  );

  if (showCodeInput && !profile) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center text-white">
      <Key size={48} className="text-[#c6ff00] mb-6"/><h2 className="text-3xl font-black mb-8 italic">INSERISCI CODICE</h2>
      <input className="w-full max-w-xs bg-[#111] border-2 border-white/10 rounded-2xl py-4 text-center text-2xl font-black text-[#c6ff00] mb-6 uppercase" value={tempCode} onChange={e => setTempCode(e.target.value)} placeholder="FIT-XXXXX"/>
      <button onClick={handleCodeAccess} className="w-full max-w-xs py-5 bg-[#c6ff00] text-black font-black rounded-2xl">ATTIVA</button>
    </div>
  );

  if (!profile) return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-white">
      <h2 className="text-4xl font-black mb-12 italic uppercase">Chi sei?</h2>
      <div className="grid gap-6 w-full max-w-sm">
        <button onClick={async () => {
          const p = { uid: currentUser.uid, name: currentUser.displayName, email: currentUser.email, role: UserRole.PT };
          await setDoc(doc(db, "users", currentUser.uid), p); setProfile(p as any);
        }} className="p-8 bg-[#111] rounded-[2rem] border border-white/5 text-left"><ShieldCheck className="text-[#c6ff00] mb-4" size={32}/><h4 className="font-black text-xl">Personal Trainer</h4></button>
        <button onClick={() => setShowCodeInput(true)} className="p-8 bg-[#111] rounded-[2rem] border border-white/5 text-left"><UserIcon className="text-blue-500 mb-4" size={32}/><h4 className="font-black text-xl">Atleta</h4></button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <button onClick={() => signOut(auth)} className="fixed top-6 right-6 z-[100] p-3 bg-red-500/10 text-red-500 rounded-full border border-red-500/20"><LogOut size={16}/></button>
      {profile.role === UserRole.PT ? <PTView coach={profile} /> : <div className="p-10 text-center font-black italic text-gray-600 uppercase">Dashboard Atleta: {profile.name}</div>}
    </div>
  );
};

export default App;