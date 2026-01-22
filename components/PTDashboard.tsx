import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Video, BarChart3, Save, ChevronRight, Activity } from 'lucide-react';
import { TrainingSplit, Exercise, WeeklyProgram } from '../types';
import { MUSCLE_GROUPS, DAYS_OF_WEEK } from '../constants';

const PTDashboard: React.FC = () => {
  const [currentProgram, setCurrentProgram] = useState<WeeklyProgram>({
    id: '1',
    clientId: 'client-123',
    weekNumber: 12,
    splits: [
      {
        id: 's1',
        name: 'Lower Body Focus',
        dayOfWeek: 0,
        exercises: [
          { id: 'e1', title: 'Squat', description: 'High bar', sets: 4, reps: '8', rpe: 8, videoUrl: 'https://youtube.com', muscleGroup: 'Quads' },
          { id: 'e2', title: 'RDL', description: 'Controlled eccentric', sets: 3, reps: '10', rpe: 7, videoUrl: '', muscleGroup: 'Hamstrings' },
        ]
      }
    ]
  });

  const [activeSplitId, setActiveSplitId] = useState<string | null>(currentProgram.splits[0]?.id || null);

  const weeklyVolume = useMemo(() => {
    const volume: Record<string, number> = {};
    currentProgram.splits.forEach(split => {
      split.exercises.forEach(ex => {
        volume[ex.muscleGroup] = (volume[ex.muscleGroup] || 0) + (Number(ex.sets) || 0);
      });
    });
    return volume;
  }, [currentProgram]);

  const addSplit = () => {
    const newSplit: TrainingSplit = {
      id: Math.random().toString(36).substr(2, 9),
      name: 'New Session',
      dayOfWeek: 0,
      exercises: []
    };
    setCurrentProgram({ ...currentProgram, splits: [...currentProgram.splits, newSplit] });
    setActiveSplitId(newSplit.id);
  };

  const addExercise = (splitId: string) => {
    const newEx: Exercise = {
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      description: '',
      sets: 3,
      reps: '10',
      rpe: 7,
      videoUrl: '',
      muscleGroup: 'Chest'
    };
    const updatedSplits = currentProgram.splits.map(s => 
      s.id === splitId ? { ...s, exercises: [...s.exercises, newEx] } : s
    );
    setCurrentProgram({ ...currentProgram, splits: updatedSplits });
  };

  const updateExercise = (splitId: string, exId: string, updates: Partial<Exercise>) => {
    const updatedSplits = currentProgram.splits.map(s => {
      if (s.id === splitId) {
        return {
          ...s,
          exercises: s.exercises.map(e => e.id === exId ? { ...e, ...updates } : e)
        };
      }
      return s;
    });
    setCurrentProgram({ ...currentProgram, splits: updatedSplits });
  };

  const deleteExercise = (splitId: string, exId: string) => {
    const updatedSplits = currentProgram.splits.map(s => {
      if (s.id === splitId) {
        return {
          ...s,
          exercises: s.exercises.filter(e => e.id !== exId)
        };
      }
      return s;
    });
    setCurrentProgram({ ...currentProgram, splits: updatedSplits });
  };

  const isValidUrl = (url: string) => {
    try { return Boolean(new URL(url)); } catch (e) { return false; }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar Split List */}
      <aside className="w-80 bg-[#1A1A1A] border-r border-gray-800 flex flex-col">
        <div className="p-6 border-b border-gray-800">
          <h1 className="text-2xl font-bold text-[#00F5FF]">FitPro Coach</h1>
          <p className="text-sm text-gray-500">PT Dashboard</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="flex items-center justify-between mb-4 px-2">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Allenamenti Settimana</h2>
            <button onClick={addSplit} className="p-1 hover:bg-gray-700 rounded transition-colors">
              <Plus size={18} className="text-[#00F5FF]" />
            </button>
          </div>
          
          {currentProgram.splits.map(split => (
            <button
              key={split.id}
              onClick={() => setActiveSplitId(split.id)}
              className={`w-full flex items-center justify-between p-4 rounded-xl transition-all ${
                activeSplitId === split.id ? 'bg-[#00F5FF] text-black' : 'bg-[#252525] hover:bg-[#2a2a2a] text-white'
              }`}
            >
              <div className="text-left">
                <p className="font-bold">{split.name}</p>
                <p className={`text-xs ${activeSplitId === split.id ? 'text-black/70' : 'text-gray-400'}`}>
                  {DAYS_OF_WEEK[split.dayOfWeek]} • {split.exercises.length} Ex
                </p>
              </div>
              <ChevronRight size={18} opacity={activeSplitId === split.id ? 1 : 0.5} />
            </button>
          ))}
        </div>

        <div className="p-6 border-t border-gray-800 bg-[#1E1E1E]">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Volume Settimanale</h3>
          <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
            {Object.entries(weeklyVolume).map(([group, sets]) => (
              <div key={group}>
                <div className="flex justify-between text-xs mb-1">
                  <span>{group}</span>
                  <span className="font-bold text-[#39FF14]">{sets} sets</span>
                </div>
                <div className="w-full bg-gray-800 h-1 rounded-full">
                  <div 
                    className="bg-[#39FF14] h-1 rounded-full transition-all duration-500" 
                    // Explicitly cast sets to any to fix arithmetic operation error in environments with strict Object.entries typing
                    style={{ width: `${Math.min(((sets as any) / 20) * 100, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content Program Editor */}
      <main className="flex-1 bg-[#121212] overflow-y-auto p-8">
        {activeSplitId ? (
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div>
                <input 
                  value={currentProgram.splits.find(s => s.id === activeSplitId)?.name}
                  onChange={(e) => {
                    const updated = currentProgram.splits.map(s => s.id === activeSplitId ? {...s, name: e.target.value} : s);
                    setCurrentProgram({...currentProgram, splits: updated});
                  }}
                  className="text-4xl font-extrabold bg-transparent border-none focus:ring-0 p-0 mb-2 w-full text-white placeholder-gray-700"
                  placeholder="Titolo Sessione..."
                />
                <select 
                  value={currentProgram.splits.find(s => s.id === activeSplitId)?.dayOfWeek}
                  onChange={(e) => {
                    const updated = currentProgram.splits.map(s => s.id === activeSplitId ? {...s, dayOfWeek: parseInt(e.target.value)} : s);
                    setCurrentProgram({...currentProgram, splits: updated});
                  }}
                  className="bg-transparent text-[#00F5FF] text-sm font-bold border-none p-0 focus:ring-0 cursor-pointer"
                >
                  {DAYS_OF_WEEK.map((day, idx) => <option key={day} value={idx} className="bg-gray-900">{day}</option>)}
                </select>
              </div>
              <button className="flex items-center gap-2 px-6 py-3 bg-[#39FF14] text-black font-bold rounded-xl hover:opacity-90 transition-all">
                <Save size={18} />
                Salva
              </button>
            </div>

            <div className="space-y-6">
              {currentProgram.splits.find(s => s.id === activeSplitId)?.exercises.map((ex, idx) => (
                <div key={ex.id} className="bg-[#1E1E1E] p-6 rounded-2xl border border-gray-800 relative group animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex gap-6">
                    <div className="flex flex-col items-center justify-center w-12 text-gray-600 font-bold text-xl italic">
                      #{idx + 1}
                    </div>
                    
                    <div className="flex-1 grid grid-cols-12 gap-4">
                      <div className="col-span-12 md:col-span-5">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">Nome Esercizio</label>
                        <input 
                          value={ex.title} 
                          onChange={(e) => updateExercise(activeSplitId, ex.id, {title: e.target.value})}
                          className="w-full bg-black/30 border-gray-800 rounded-lg p-3 text-white focus:border-[#00F5FF] transition-all outline-none"
                          placeholder="es. Panca Piana"
                        />
                      </div>
                      <div className="col-span-6 md:col-span-2 text-center">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">Muscle Group</label>
                        <select 
                          value={ex.muscleGroup}
                          onChange={(e) => updateExercise(activeSplitId, ex.id, {muscleGroup: e.target.value})}
                          className="w-full bg-black/30 border-gray-800 rounded-lg p-3 text-white focus:border-[#00F5FF] outline-none"
                        >
                          {MUSCLE_GROUPS.map(g => <option key={g} value={g} className="bg-gray-900">{g}</option>)}
                        </select>
                      </div>
                      <div className="col-span-2 md:col-span-1 text-center">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">Sets</label>
                        <input 
                          type="number" 
                          value={ex.sets}
                          onChange={(e) => updateExercise(activeSplitId, ex.id, {sets: parseInt(e.target.value)})}
                          className="w-full bg-black/30 border-gray-800 rounded-lg p-3 text-white text-center"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-2 text-center">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">Reps</label>
                        <input 
                          value={ex.reps}
                          onChange={(e) => updateExercise(activeSplitId, ex.id, {reps: e.target.value})}
                          className="w-full bg-black/30 border-gray-800 rounded-lg p-3 text-white text-center"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-2 text-center">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">RPE</label>
                        <input 
                          type="number" 
                          value={ex.rpe}
                          onChange={(e) => updateExercise(activeSplitId, ex.id, {rpe: parseInt(e.target.value)})}
                          className="w-full bg-black/30 border-gray-800 rounded-lg p-3 text-white text-center"
                        />
                      </div>

                      <div className="col-span-12 md:col-span-7">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">Descrizione / Cue</label>
                        <textarea 
                          value={ex.description}
                          onChange={(e) => updateExercise(activeSplitId, ex.id, {description: e.target.value})}
                          className="w-full bg-black/30 border-gray-800 rounded-lg p-3 text-white h-20 outline-none focus:border-[#00F5FF]"
                        />
                      </div>
                      <div className="col-span-12 md:col-span-5">
                        <label className="text-[10px] uppercase tracking-tighter text-gray-500 mb-1 block">Video Link (YouTube/Vimeo)</label>
                        <div className="relative">
                          <input 
                            value={ex.videoUrl}
                            onChange={(e) => updateExercise(activeSplitId, ex.id, {videoUrl: e.target.value})}
                            className={`w-full bg-black/30 border-gray-800 rounded-lg p-3 pl-10 text-white outline-none focus:border-[#00F5FF] ${ex.videoUrl && !isValidUrl(ex.videoUrl) ? 'border-red-500' : ''}`}
                            placeholder="https://..."
                          />
                          <Video size={16} className="absolute left-3 top-4 text-gray-500" />
                        </div>
                        {ex.videoUrl && !isValidUrl(ex.videoUrl) && (
                          <span className="text-[10px] text-red-500 mt-1 block">URL non valido</span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => deleteExercise(activeSplitId, ex.id)}
                    className="absolute top-4 right-4 text-gray-600 hover:text-red-500 transition-colors p-2"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}

              <button 
                onClick={() => addExercise(activeSplitId)}
                className="w-full py-6 border-2 border-dashed border-gray-800 rounded-2xl flex flex-col items-center justify-center gap-2 text-gray-500 hover:border-[#00F5FF] hover:text-[#00F5FF] transition-all"
              >
                <Plus size={24} />
                <span className="font-bold">Aggiungi Esercizio</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-600">
            <Activity size={64} className="mb-4 opacity-20" />
            <p className="text-xl font-medium">Seleziona o crea uno split per iniziare</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default PTDashboard;