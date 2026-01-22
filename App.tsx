
import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { UserRole, UserProfile } from './types';
import LoginScreen from './components/Auth/LoginScreen';
import OnboardingScreen from './components/Auth/OnboardingScreen';
import PTDashboard from './components/PT/PTDashboard';
import ClientDashboard from './components/Client/ClientDashboard';
import { LogOut, Loader2 } from 'lucide-react';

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

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          setProfile(null); // Needs onboarding
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleOnboarding = async (role: UserRole) => {
    if (!currentUser) return;
    const newProfile: UserProfile = {
      uid: currentUser.uid,
      name: currentUser.displayName || "Atleta",
      email: currentUser.email || "",
      role: role,
      onboardingComplete: true,
      photoURL: currentUser.photoURL || ""
    };
    await setDoc(doc(db, "users", currentUser.uid), newProfile);
    setProfile(newProfile);
  };

  const handleLogout = () => auth.signOut();

  if (loading) return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <Loader2 className="w-10 h-10 text-[#c6ff00] animate-spin" />
    </div>
  );

  if (!currentUser) return <LoginScreen onLogin={handleLogin} />;
  
  if (!profile) return <OnboardingScreen onComplete={handleOnboarding} />;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="fixed top-4 right-4 z-[100]">
        <button 
          onClick={handleLogout}
          className="p-2 bg-[#1a1a1a] rounded-full border border-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all"
        >
          <LogOut size={18} />
        </button>
      </div>

      {profile.role === UserRole.PT ? (
        <PTDashboard db={db} coachUser={profile} />
      ) : (
        <ClientDashboard db={db} clientUser={profile} />
      )}
    </div>
  );
};

export default App;
