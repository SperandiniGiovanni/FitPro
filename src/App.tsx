import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, onSnapshot, updateDoc } from 'firebase/firestore';
import { 
  Flame, LogOut, Loader2, Users, Search, Activity, ChevronRight, ArrowLeft, 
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

// --- DASHBOARD PERSONAL TRAINER ---
const PTView = ({ coach }: { coach: UserProfile }) => {
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [newClientName, setNewClientName] = useState('');

  useEffect(() => {
    const q = query(collection(db, "users"), where("coachId", "==", coach.uid));
    return onSnapshot(q, (snapshot) => {
      setClients(snapshot.docs.map(doc => doc.data() as UserProfile));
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
    alert(`Atleta Creato! Codice Univoco: ${code}`);
  };

  const saveProgram = async () => {
    if (!selectedClientId || !editingProgram) return;
    await updateDoc(doc(db, "users", selectedClientId), { program: editingProgram });
    alert("Piano aggiornato!");
  };

  if (selectedClientId) {
    const client = clients.find(c => c.uid === selectedClientId || (c as any).id === selectedClientId);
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
                <input className="w-10 bg-black text-center text-xs rounded" value={ex.sets} onChange={e => {
                   const w = [...editingProgram.workout]; w[idx].sets = e.target.value; setEditingProgram({...editingProgram, workout: w});
                }} placeholder="S"/>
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
            <button onClick={saveProgram} className="w-full py-5 bg-[#c6ff00] text-black font-black rounded-2xl shadow-lg">SALVA PIANO COMPLETO</button>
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
          <input className="flex-1 bg-black border border-white/10 rounded-xl px-4 text-sm outline-none focus:border-[#c6ff00]" placeholder="Nome e Cognome Atleta" value={newClientName} onChange={e => setNewClientName(e.target.value)}/>
          <button onClick={createInvite} className="bg-[#c6ff00] text-black px-6 rounded-xl font-black text-sm flex items-center gap-2"><Plus size={18}/> GENERA CODICE</button>
        </div>
      </div>

      <h2 className="text-xl font-black mb-6 flex items-center gap-2"><Users size={20} className="text-[#c6ff00]"/> I TUOI ATLETI</h2>
      <div className="grid gap-4">
        {clients.map(c => (
          <div key={c.uid || (c as any).id} className="bg-[#111] p-5 rounded-3xl border border-white/5 flex justify-between items-center group">
            <div>
              <h4 className="font-black text-lg">{c.name}</h4>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">
                {c.inviteCode ? `Codice: ${c.inviteCode}` : 'Registrato ✅'}
              </p>
            </div>
            <button onClick={() => { setSelectedClientId(c.uid || (c as any).id); setEditingProgram(c.program || null); }} className="p-3 bg-white/5 rounded-2xl group-hover:bg-[#c6ff00] group-hover:text-black transition-all">
              <ChevronRight size={20}/>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- ACCESSO ATLETA CON CODICE ---
const CodeAccess = ({ onAccess }: { onAccess: (code: string) => void }) => {
  const [code, setCode] = useState('');
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center">
      <Key size={48} className="text-[#c6ff00] mb-6"/>
      <h2 className="text-3xl font-black text-white mb-2 italic">CODICE ATLETA</h2>
      <p className="text-gray-500 text-sm mb-8">Inserisci il codice fornito dal tuo Coach</p>
      <input className="w-full max-w-xs bg-[#111] border-2 border-white/10 rounded-2xl py-4 text-center text-2xl font-black text-[#c6ff00] tracking-[0.3em] outline-none focus:border-[#c6ff00] mb-6 uppercase" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="FIT-XXXXX"/>
      <button onClick={() => onAccess(code)} className="w-full max-w-xs py-5 bg-[#c6ff00] text-black font-black rounded-2xl shadow-xl">ATTIVA ACCOUNT</button>
    </div>
  );
};

// --- APP ROOT ---
const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCodeInput, setShowCodeInput] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const q = query(collection(db, "users"), where("uid", "==", user.uid));
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      }
      setLoading(false);
    });
  },