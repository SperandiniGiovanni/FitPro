
import React, { useState } from 'react';
import { UserRole } from './types';
import PTDashboard from './components/PTDashboard';
import ClientDashboard from './components/ClientDashboard';
import { User, ShieldCheck } from 'lucide-react';

const App: React.FC = () => {
  const [role, setRole] = useState<UserRole>(UserRole.CLIENT);
  const [isAuthenticated, setIsAuthenticated] = useState(true);

  // Mock toggle for demo purposes
  const toggleRole = () => {
    setRole(role === UserRole.PT ? UserRole.CLIENT : UserRole.PT);
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-[#121212]">
        <div className="w-full max-w-md p-8 rounded-3xl bg-[#1E1E1E] border border-gray-800 shadow-2xl">
          <h1 className="text-3xl font-extrabold text-[#00F5FF] mb-2 text-center">FitPro</h1>
          <p className="text-gray-400 text-center mb-8">Professional Coaching Platform</p>
          <button 
            onClick={() => setIsAuthenticated(true)}
            className="w-full py-4 bg-[#00F5FF] text-black font-bold rounded-xl hover:opacity-90 transition-all active:scale-95"
          >
            Login Demo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] text-white">
      {/* Role Switcher - Demo Only */}
      <div className="fixed top-4 right-4 z-50">
        <button 
          onClick={toggleRole}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-full border border-gray-700 hover:bg-gray-700 transition-colors"
        >
          {role === UserRole.PT ? <ShieldCheck size={18} className="text-[#00F5FF]" /> : <User size={18} className="text-[#39FF14]" />}
          <span className="text-xs font-bold uppercase tracking-wider">
            {role === UserRole.PT ? 'PT Mode' : 'Client Mode'}
          </span>
        </button>
      </div>

      {role === UserRole.PT ? (
        <PTDashboard />
      ) : (
        <ClientDashboard />
      )}
    </div>
  );
};

export default App;
