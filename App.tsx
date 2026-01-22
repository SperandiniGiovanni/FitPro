
import React from 'react';
import { Firestore } from 'firebase/firestore';
import { 
  TrendingUp, Activity, Moon, Zap, Flame, 
  Camera, FileText, BarChart2 
} from 'lucide-react';

interface Props {
  db: Firestore;
  clientId: string;
}

const ClientDetail: React.FC<Props> = ({ db, clientId }) => {
  return (
    <div className="p-12 max-w-6xl mx-auto space-y-12 pb-32 animate-in fade-in slide-in-from-bottom-6 duration-700">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Peso Medio', value: '82.4 kg', sub: '-1.2kg vs mese prec.', color: 'text-[#c6ff00]', icon: <TrendingUp size={16}/> },
          { label: 'Passi Media', value: '9,432', sub: 'Target 10k', color: 'text-blue-400', icon: <Activity size={16}/> },
          { label: 'Sonno Qualità', value: '7.8/10', sub: 'Trend Stabile', color: 'text-indigo-400', icon: <Moon size={16}/> },
          { label: 'Aderenza Macro', value: '94%', sub: 'Eccellente', color: 'text-orange-500', icon: <Flame size={16}/> },
        ].map(stat => (
          <div key={stat.label} className="bg-[#1a1a1a] p-8 rounded-[2rem] border border-white/5">
             <div className={`p-2 bg-white/5 w-fit rounded-xl mb-6 ${stat.color}`}>{stat.icon}</div>
             <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">{stat.label}</p>
             <p className={`text-3xl font-black ${stat.color} mb-1 tracking-tight`}>{stat.value}</p>
             <p className="text-[10px] text-gray-700 font-bold uppercase">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Photo Monitoring */}
        <section className="bg-[#111] p-10 rounded-[3rem] border border-white/5">
          <div className="flex justify-between items-center mb-10">
            <h3 className="text-xl font-black flex items-center gap-3 italic"><Camera size={24} className="text-[#c6ff00]"/> Ultimi Check-in</h3>
            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Aggiornato 4 giorni fa</span>
          </div>
          <div className="grid grid-cols-3 gap-4">
             {['Front', 'Side', 'Back'].map(view => (
               <div key={view} className="aspect-[3/4] bg-black rounded-[2rem] overflow-hidden relative border border-white/5 group cursor-pointer">
                  <img src={`https://picsum.photos/400/600?random=${view}`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black to-transparent">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em]">{view}</p>
                  </div>
               </div>
             ))}
          </div>
        </section>

        {/* Feedback Section */}
        <section className="bg-[#111] p-10 rounded-[3rem] border border-white/5">
           <div className="flex justify-between items-center mb-10">
            <h3 className="text-xl font-black flex items-center gap-3 italic"><FileText size={24} className="text-orange-500"/> Feedback Allenamenti</h3>
            <BarChart2 size={20} className="text-gray-700" />
          </div>
          <div className="space-y-4">
            {[
              { ex: 'Squat High Bar', note: 'Sentito bene, buffer di 1 rep. Prossimo allenamento aumento 2.5kg.', date: 'Oggi' },
              { ex: 'Panca Piana', note: 'Difficoltà nel fermo al petto causa affaticamento spalle.', date: 'Ieri' },
              { ex: 'Pull Ups', note: 'Target reps completato con facilità. Aggiungere zavorra.', date: '3 giorni fa' },
            ].map((n, i) => (
              <div key={i} className="p-6 bg-black/40 rounded-3xl border border-white/5 hover:border-white/10 transition-all">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-black uppercase text-[#c6ff00]">{n.ex}</span>
                  <span className="text-[10px] font-bold text-gray-700">{n.date}</span>
                </div>
                <p className="text-sm text-gray-500 font-medium italic">"{n.note}"</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Program Summary (Read Only for Monitor) */}
      <section className="bg-[#1a1a1a] p-10 rounded-[3rem] border border-white/5">
        <h3 className="text-xl font-black mb-8 italic">Programma in Corso</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           {['Lun: Upper A', 'Mer: Lower A', 'Ven: Full Body'].map(split => (
             <div key={split} className="flex justify-between items-center p-6 bg-black rounded-2xl border border-white/5">
                <span className="font-bold">{split}</span>
                <span className="text-[10px] px-3 py-1 bg-[#c6ff00]/10 text-[#c6ff00] rounded-full font-black uppercase tracking-widest">7 Esercizi</span>
             </div>
           ))}
        </div>
      </section>

    </div>
  );
};

export default ClientDetail;
