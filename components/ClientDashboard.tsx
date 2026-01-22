

import React, { useState } from 'react';
import { 
  Dumbbell, 
  Utensils, 
  CalendarCheck, 
  User, 
  Flame, 
  Moon, 
  Zap, 
  Footprints, 
  CheckCircle2, 
  Camera,
  TrendingUp,
  Plus,
  ChevronRight
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

type Tab = 'training' | 'nutrition' | 'checkin' | 'profile';

const ClientDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('checkin');
  
  // Mock Data
  const [dailyData, setDailyData] = useState({
    steps: 8500,
    sleep: 7,
    stress: 4,
    energy: 8,
    weight: 82.5
  });

  const weightHistory = [
    { day: 'Lun', weight: 83.0 },
    { day: 'Mar', weight: 82.8 },
    { day: 'Mer', weight: 82.9 },
    { day: 'Gio', weight: 82.6 },
    { day: 'Ven', weight: 82.5 },
    { day: 'Sab', weight: 82.4 },
    { day: 'Dom', weight: 82.5 },
  ];

  const nutrition = {
    onDays: { carbs: 350, protein: 180, fats: 70, kcal: 2750 },
    offDays: { carbs: 200, protein: 180, fats: 70, kcal: 2150 },
    isTrainingDay: true
  };

  const supplements = [
    { name: 'Multivitaminico', taken: true },
    { name: 'Creatina (5g)', taken: true },
    { name: 'Omega 3', taken: false },
    { name: 'Vitamina D3', taken: false },
  ];

  const todaySplit = {
    name: 'Push Day A',
    exercises: [
      { id: '1', title: 'Panca Piana', sets: 4, reps: '6-8', rpe: 9, videoUrl: '#' },
      { id: '2', title: 'Military Press', sets: 3, reps: '8-10', rpe: 8, videoUrl: '#' },
      { id: '3', title: 'Dips', sets: 3, reps: '10-12', rpe: 8, videoUrl: '#' },
    ]
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'checkin':
        return (
          <div className="pb-24 pt-6 px-4 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="mb-6">
              <h1 className="text-3xl font-extrabold text-white">Ciao, <span className="text-[#39FF14]">Marco</span> 👋</h1>
              <p className="text-gray-400">Pronto per il check-in di oggi?</p>
            </header>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#1E1E1E] p-4 rounded-3xl border border-gray-800">
                <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase mb-2">
                  <Footprints size={14} className="text-[#39FF14]" /> Passi
                </div>
                <div className="text-2xl font-black text-white">{dailyData.steps.toLocaleString()}</div>
                <div className="w-full bg-gray-800 h-1.5 rounded-full mt-3">
                  <div className="bg-[#39FF14] h-1.5 rounded-full" style={{ width: '85%' }} />
                </div>
              </div>

              <div className="bg-[#1E1E1E] p-4 rounded-3xl border border-gray-800">
                <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase mb-2">
                  <TrendingUp size={14} className="text-[#00F5FF]" /> Peso
                </div>
                <div className="text-2xl font-black text-white">{dailyData.weight} <span className="text-sm font-normal text-gray-500">kg</span></div>
                <div className="text-[10px] text-gray-500 mt-2">Aggiornato 4h fa</div>
              </div>
            </div>

            <div className="bg-[#1E1E1E] p-6 rounded-3xl border border-gray-800">
              <h3 className="text-sm font-bold text-gray-300 mb-4">Metriche Benessere</h3>
              <div className="space-y-6">
                {[
                  { label: 'Qualità Sonno', icon: <Moon size={16}/>, value: dailyData.sleep, color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
                  { label: 'Livello Stress', icon: <Zap size={16}/>, value: dailyData.stress, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
                  { label: 'Energia', icon: <Flame size={16}/>, value: dailyData.energy, color: 'text-orange-400', bg: 'bg-orange-400/10' },
                ].map(item => (
                  <div key={item.label} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                        <span className={`${item.bg} ${item.color} p-1.5 rounded-lg`}>{item.icon}</span>
                        {item.label}
                      </div>
                      <span className="text-xs font-bold text-white">{item.value}/10</span>
                    </div>
                    <input type="range" min="1" max="10" value={item.value} className="w-full accent-[#39FF14]" readOnly />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#1E1E1E] p-6 rounded-3xl border border-gray-800">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-gray-300">Integrazione</h3>
                <span className="text-[10px] px-2 py-0.5 bg-gray-800 rounded-full text-gray-400">Check giornaliero</span>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {supplements.map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-black/20 rounded-xl border border-gray-800">
                    <span className="text-sm text-gray-300">{s.name}</span>
                    <button className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${s.taken ? 'bg-[#39FF14] border-[#39FF14]' : 'border-gray-700'}`}>
                      {s.taken && <CheckCircle2 size={16} className="text-black" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'training':
        return (
          <div className="pb-24 pt-6 px-4 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-end mb-4">
              <div>
                <p className="text-[#39FF14] text-xs font-bold uppercase tracking-widest">Training</p>
                <h2 className="text-2xl font-black text-white">{todaySplit.name}</h2>
              </div>
              <div className="bg-gray-800 p-2 rounded-xl">
                <CalendarCheck size={20} className="text-gray-400" />
              </div>
            </div>

            <div className="space-y-4">
              {todaySplit.exercises.map((ex, idx) => (
                <div key={ex.id} className="bg-[#1E1E1E] p-5 rounded-3xl border border-gray-800">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/20 flex items-center justify-center text-[#39FF14] font-bold">
                        {idx + 1}
                      </div>
                      <div>
                        <h4 className="font-bold text-white leading-tight">{ex.title}</h4>
                        <p className="text-xs text-gray-500">Focus tecnico</p>
                      </div>
                    </div>
                    <button className="p-2 bg-gray-800/50 rounded-xl text-gray-400 hover:text-white">
                      <Plus size={20} />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-center mb-4">
                    <div className="bg-black/20 p-2 rounded-xl">
                      <p className="text-[10px] text-gray-500 uppercase font-bold">Sets</p>
                      <p className="text-lg font-black text-white">{ex.sets}</p>
                    </div>
                    <div className="bg-black/20 p-2 rounded-xl">
                      <p className="text-[10px] text-gray-500 uppercase font-bold">Reps</p>
                      <p className="text-lg font-black text-white">{ex.reps}</p>
                    </div>
                    <div className="bg-black/20 p-2 rounded-xl">
                      <p className="text-[10px] text-gray-500 uppercase font-bold">RPE</p>
                      <p className="text-lg font-black text-[#39FF14]">{ex.rpe}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button className="flex-1 py-3 bg-gray-800 text-gray-300 text-xs font-bold rounded-xl flex items-center justify-center gap-2">
                      Note Esercizio
                    </button>
                    <button className="px-4 py-3 bg-[#00F5FF]/10 text-[#00F5FF] rounded-xl flex items-center justify-center">
                      Video
                    </button>
                  </div>
                </div>
              ))}
              
              <button className="w-full py-5 bg-[#39FF14] text-black font-black rounded-3xl shadow-[0_10px_30px_rgba(57,255,20,0.2)] active:scale-95 transition-all">
                COMPLETA ALLENAMENTO
              </button>
            </div>
          </div>
        );
      case 'nutrition':
        const macros = nutrition.isTrainingDay ? nutrition.onDays : nutrition.offDays;
        return (
          <div className="pb-24 pt-6 px-4 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-white">Nutrizione</h2>
                <p className="text-xs font-bold text-[#39FF14] uppercase">Giorno {nutrition.isTrainingDay ? 'ON' : 'OFF'}</p>
              </div>
              <div className="flex gap-1 bg-[#1E1E1E] p-1 rounded-full border border-gray-800">
                <button className="px-4 py-1.5 bg-[#39FF14] text-black text-[10px] font-bold rounded-full">ON</button>
                <button className="px-4 py-1.5 text-gray-400 text-[10px] font-bold rounded-full">OFF</button>
              </div>
            </header>

            <div className="bg-[#1E1E1E] p-8 rounded-[40px] border border-gray-800 text-center relative overflow-hidden">
               <div className="absolute top-0 right-0 p-8 opacity-10">
                 <Utensils size={120} />
               </div>
               <p className="text-gray-400 text-sm mb-1 font-medium">Target Calorie</p>
               <h3 className="text-6xl font-black text-white tracking-tighter mb-8">{macros.kcal} <span className="text-xl font-medium text-gray-500">kcal</span></h3>
               
               <div className="flex justify-between items-end gap-2 h-32">
                 {[
                   { label: 'Carbs', val: macros.carbs, color: 'bg-[#00F5FF]', unit: 'g' },
                   { label: 'Pro', val: macros.protein, color: 'bg-[#39FF14]', unit: 'g' },
                   { label: 'Fats', val: macros.fats, color: 'bg-orange-500', unit: 'g' },
                 ].map(m => (
                   <div key={m.label} className="flex-1 flex flex-col items-center gap-2">
                     <div className="w-full bg-gray-800 rounded-t-xl relative overflow-hidden" style={{ height: '100px' }}>
                        <div className={`absolute bottom-0 w-full ${m.color} transition-all duration-1000`} style={{ height: '70%' }} />
                     </div>
                     <p className="text-[10px] font-bold text-gray-500 uppercase">{m.label}</p>
                     <p className="text-sm font-black text-white">{m.val}{m.unit}</p>
                   </div>
                 ))}
               </div>
            </div>

            <div className="bg-gradient-to-br from-[#1E1E1E] to-[#121212] p-6 rounded-3xl border border-gray-800">
               <h3 className="text-sm font-bold text-gray-300 mb-4 flex items-center gap-2">
                 <TrendingUp size={16} className="text-[#39FF14]" /> Storico Peso Settimanale
               </h3>
               <div className="h-48 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={weightHistory}>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                     <XAxis dataKey="day" stroke="#555" fontSize={10} axisLine={false} tickLine={false} />
                     <YAxis domain={['dataMin - 1', 'dataMax + 1']} hide />
                     <Tooltip 
                       contentStyle={{ backgroundColor: '#1E1E1E', border: '1px solid #333', borderRadius: '12px' }}
                       itemStyle={{ color: '#39FF14', fontWeight: 'bold' }}
                     />
                     <Line type="monotone" dataKey="weight" stroke="#39FF14" strokeWidth={3} dot={{ fill: '#39FF14', r: 4 }} activeDot={{ r: 6 }} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
            </div>
          </div>
        );
      case 'profile':
        return (
          <div className="pb-24 pt-6 px-4 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex flex-col items-center py-8">
               <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#00F5FF] to-[#39FF14] p-1 mb-4 shadow-[0_0_20px_rgba(0,245,255,0.3)]">
                 <div className="w-full h-full rounded-full bg-[#121212] flex items-center justify-center overflow-hidden">
                   <img src="https://picsum.photos/200" alt="avatar" className="w-full h-full object-cover" />
                 </div>
               </div>
               <h2 className="text-2xl font-black text-white">Marco Rossi</h2>
               <p className="text-gray-400 text-sm">Client ID: #109328</p>
             </div>

             <div className="bg-[#1E1E1E] p-6 rounded-3xl border border-gray-800">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="font-bold text-gray-300 flex items-center gap-2"><Camera size={18}/> Check Fotografico</h3>
                 <button className="p-2 bg-[#39FF14] text-black rounded-xl"><Plus size={18}/></button>
               </div>
               <div className="grid grid-cols-3 gap-3">
                 {['FRONT', 'SIDE', 'BACK'].map(view => (
                   <div key={view} className="aspect-[3/4] bg-black/40 rounded-2xl border border-gray-800 flex flex-col items-center justify-center gap-2 group cursor-pointer hover:border-[#39FF14] transition-all">
                     <Camera size={24} className="text-gray-600 group-hover:text-[#39FF14]" />
                     <span className="text-[10px] font-bold text-gray-500">{view}</span>
                   </div>
                 ))}
               </div>
             </div>

             <div className="grid grid-cols-1 gap-2">
               {['Impostazioni Account', 'Storico Programmi', 'Download Report PDF', 'Logout'].map(label => (
                 <button key={label} className="w-full p-5 bg-[#1E1E1E] border border-gray-800 rounded-2xl text-left font-bold text-sm text-gray-300 flex justify-between items-center hover:bg-gray-800 transition-colors">
                   {label}
                   <ChevronRight size={18} className="text-gray-600" />
                 </button>
               ))}
             </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto relative bg-[#121212]">
      {renderContent()}

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#1E1E1E]/80 backdrop-blur-xl border-t border-white/5 px-6 pt-3 pb-8 flex justify-between items-center z-40">
        {[
          { id: 'checkin', icon: <CalendarCheck />, label: 'Check' },
          { id: 'training', icon: <Dumbbell />, label: 'Train' },
          { id: 'nutrition', icon: <Utensils />, label: 'Food' },
          { id: 'profile', icon: <User />, label: 'Me' },
        ].map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as Tab)}
            className={`flex flex-col items-center gap-1.5 transition-all ${
              activeTab === item.id ? 'text-[#00F5FF] scale-110' : 'text-gray-500'
            }`}
          >
            <div className={`p-1.5 rounded-xl transition-all ${activeTab === item.id ? 'bg-[#00F5FF]/10' : ''}`}>
              {/* Fix: cast icon to React.ReactElement<any> to avoid 'size' and 'strokeWidth' type errors in cloneElement */}
              {React.cloneElement(item.icon as React.ReactElement<any>, { size: 24, strokeWidth: activeTab === item.id ? 2.5 : 2 })}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default ClientDashboard;
