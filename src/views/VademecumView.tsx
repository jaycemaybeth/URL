import { useState } from 'react';
import { MEDICATIONS } from '../data/medications';

export const VademecumView = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [openCategories, setOpenCategories] = useState<string[]>(['Antibióticos']);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedMed, setSelectedMed] = useState<any | null>(null);
  const [subFilter, setSubFilter] = useState('TODOS');
  const [detailTab, setDetailTab] = useState('DOSAGE');

  const toggleCategory = (cat: string) => {
    setOpenCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const filteredMeds = MEDICATIONS.filter((cat) => activeCategory === 'All' || cat.category === activeCategory)
    .map((cat) => ({
      ...cat,
      meds: cat.meds.filter((med) => med.name.toLowerCase().includes(searchQuery.toLowerCase()) || med.type.toLowerCase().includes(searchQuery.toLowerCase())),
    }))
    .filter((cat) => cat.meds.length > 0);

  if (selectedMed) {
    return (
      <div className="flex-1 flex flex-col bg-[#F8FAFC] dark:bg-slate-950 pb-24 overflow-y-auto">
        <header className="sticky top-0 w-full flex items-center justify-between px-4 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm z-50">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedMed(null)} className="material-symbols-outlined text-blue-700 dark:text-blue-400 active:scale-95 duration-150 p-2 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20">
              arrow_back
            </button>
            <div className="flex flex-col">
              <h1 className="font-inter text-slate-900 dark:text-slate-100 font-bold text-lg leading-tight">{selectedMed.name}</h1>
              <span className="text-[10px] font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">{selectedMed.type}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="material-symbols-outlined text-blue-700 dark:text-blue-400 active:scale-95 duration-150 p-2 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20">search</button>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 pt-6 pb-24 space-y-6">
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-4 transition-colors hover:border-blue-600/50 group">
              <div className="bg-blue-600/10 p-3 rounded-lg text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <span className="material-symbols-outlined">medication</span>
              </div>
              <div>
                <h3 className="text-slate-900 dark:text-slate-100 font-bold text-base">Suspensión oral</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">200mg / 5ml</p>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-teal-600 dark:text-teal-400 mt-2 inline-block">Pediátrico</span>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-4 transition-colors hover:border-blue-600/50 group">
              <div className="bg-blue-600/10 p-3 rounded-lg text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <span className="material-symbols-outlined">pill</span>
              </div>
              <div>
                <h3 className="text-slate-900 dark:text-slate-100 font-bold text-base">Comprimidos</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">500mg</p>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-600 dark:text-blue-400 mt-2 inline-block">Adultos</span>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 px-1">Indicaciones</h2>
            <div className="bg-white dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-1.5 h-10 bg-blue-600 rounded-full"></div>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-slate-100">Infecciones Respiratorias</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">NAC (Neumonía Adquirida en la Comunidad), EPOC exacerbado.</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-1.5 h-10 bg-teal-600 rounded-full"></div>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-slate-100">Infecciones de Piel</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Tejidos blandos no complicados.</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-1.5 h-10 bg-purple-500 rounded-full"></div>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-slate-100">ITS</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Chlamydia trachomatis, Chancroide.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 px-1">Posología</h2>
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">Grupo</th>
                    <th className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 text-right">Dosis Estándar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="px-4 py-4 font-medium text-slate-900 dark:text-slate-100">Adultos</td>
                    <td className="px-4 py-4 text-right">
                      <div className="font-bold text-blue-600 dark:text-blue-400">500mg QD</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Durante 3 días (1.5g total)</div>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 font-medium text-slate-900 dark:text-slate-100">Pediatría</td>
                    <td className="px-4 py-4 text-right">
                      <div className="font-bold text-teal-600 dark:text-teal-400">10mg/kg QD</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Dosis única diaria</div>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="p-3 bg-blue-600/5 text-[11px] text-slate-500 dark:text-slate-400 italic text-center">*Ajustar según criterio clínico en insuficiencia renal severa.</div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 px-1">Seguridad Clínica</h2>
            <div className="grid grid-cols-1 gap-3">
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl flex items-start gap-4">
                <span className="material-symbols-outlined text-red-600 fill-[1]">warning</span>
                <div>
                  <h4 className="font-bold text-red-900 dark:text-red-100 text-sm">Prolongación del intervalo QT</h4>
                  <p className="text-xs text-red-800 dark:text-red-200 opacity-80 mt-1">Riesgo de Torsades de Pointes. Monitorizar en pacientes con factores de riesgo cardiovascular.</p>
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border-l-4 border-red-600 shadow-sm">
                <h4 className="font-bold text-red-600 text-xs uppercase tracking-widest mb-2">Contraindicaciones</h4>
                <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
                    <span className="material-symbols-outlined text-xs text-slate-400">block</span>
                    Hipersensibilidad a macrólidos.
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
                    <span className="material-symbols-outlined text-xs text-slate-400">history</span>
                    Antecedentes de ictericia colestásica.
                  </li>
                </ul>
              </div>
            </div>
          </section>
        </main>

        <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-16 px-4 pb-safe bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shadow-lg">
          {[
            { id: 'SUMMARY', icon: 'info', label: 'Summary' },
            { id: 'DOSAGE', icon: 'medication', label: 'Dosage' },
            { id: 'SAFETY', icon: 'warning', label: 'Safety' },
            { id: 'RESOURCES', icon: 'library_books', label: 'Resources' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setDetailTab(item.id)}
              className={`flex flex-col items-center justify-center px-3 py-1 transition-all active:scale-90 ${detailTab === item.id ? 'text-blue-700 dark:text-blue-400 font-bold bg-blue-50/50 dark:bg-blue-900/20 rounded-xl' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <span className={`material-symbols-outlined ${detailTab === item.id ? 'fill-[1]' : ''}`}>{item.icon}</span>
              <span className="text-[10px] font-medium tracking-wider uppercase mt-1">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    );
  }

  if (selectedCategory) {
    const categoryData = MEDICATIONS.find((c) => c.category === selectedCategory);
    if (!categoryData) return null;

    const subFilters = ['TODOS', ...Array.from(new Set(categoryData.meds.map((m) => m.type.split(' ')[0].toUpperCase())))];

    const displayMeds = categoryData.meds.filter((med) => {
      const matchesSearch = med.name.toLowerCase().includes(searchQuery.toLowerCase()) || med.type.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSubFilter = subFilter === 'TODOS' || med.type.toUpperCase().includes(subFilter);
      return matchesSearch && matchesSubFilter;
    });

    return (
      <div className="flex-1 flex flex-col bg-[#F8FAFC] dark:bg-slate-950 pb-24 overflow-y-auto">
        <header className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-sm sticky top-0 z-40">
          <div className="flex items-center justify-between px-6 h-16 max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <button onClick={() => setSelectedCategory(null)} className="text-blue-700 dark:text-blue-400 active:scale-95 duration-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 p-2 rounded-full transition-colors">
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
              <h1 className="font-inter text-[18px] font-bold tracking-tight text-slate-900 dark:text-slate-50">{selectedCategory}</h1>
            </div>
            <button className="text-blue-700 dark:text-blue-400 active:scale-95 duration-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 p-2 rounded-full transition-colors">
              <span className="material-symbols-outlined">search</span>
            </button>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 mt-6 space-y-6">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <span className="material-symbols-outlined text-slate-400 text-[20px]">search</span>
            </div>
            <input
              className="block w-full pl-12 pr-4 py-4 bg-slate-100 dark:bg-slate-900 border-none rounded-xl focus:ring-2 focus:ring-blue-600/20 placeholder:text-slate-400 text-slate-900 dark:text-slate-100 transition-all duration-300"
              placeholder="Buscar por nombre o principio activo..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex overflow-x-auto gap-2 pb-2 no-scrollbar">
            {subFilters.map((filter) => {
              const medWithType = categoryData.meds.find((m) => m.type.toUpperCase().includes(filter));
              const dotColor = medWithType?.dotColor || 'bg-blue-500';

              return (
                <button
                  key={filter}
                  onClick={() => setSubFilter(filter)}
                  className={`px-4 py-1.5 rounded-full text-[12px] font-semibold tracking-wider uppercase flex items-center gap-2 transition-all ${subFilter === filter ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                >
                  {filter !== 'TODOS' && <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>}
                  {filter}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayMeds.map((med: any) => (
              <div
                key={med.name}
                onClick={() => setSelectedMed(med)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-blue-600/50 transition-all duration-300 group cursor-pointer shadow-sm hover:shadow-md"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 ${med.dotColor?.replace('bg-', 'text-').replace('500', '600')} ${med.dotColor?.replace('bg-', 'bg-').replace('500', '50')} group-hover:${med.dotColor} group-hover:text-white`}>
                      <span className="material-symbols-outlined">medication</span>
                    </div>
                    <div>
                      <h3 className="font-inter text-[16px] font-bold text-slate-900 dark:text-slate-100">{med.name}</h3>
                      <span className={`text-[11px] font-medium uppercase tracking-wider ${med.dotColor?.replace('bg-', 'text-').replace('500', '600')}`}>{med.type}</span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-300 group-hover:text-blue-600 transition-colors">chevron_right</span>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">{med.use}</p>
                <div className="mt-4 pt-4 border-t border-slate-50 dark:border-slate-800 flex gap-2">
                  {med.tags?.map((tag: string) => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-400 font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            <div className="bg-slate-50 dark:bg-slate-900/50 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col items-center justify-center text-center group hover:bg-white dark:hover:bg-slate-900 hover:border-blue-600/30 transition-all duration-300">
              <span className="material-symbols-outlined text-slate-400 mb-2 group-hover:text-blue-600">library_add</span>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 group-hover:text-blue-600">Sugerir fármaco</span>
              <p className="text-[11px] text-slate-400 mt-1">¿No encuentras el antibiótico que buscas?</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F8FAFC] dark:bg-slate-950 pb-24 overflow-y-auto">
      <div className="px-6 py-6 space-y-4 sticky top-0 bg-[#F8FAFC]/80 dark:bg-slate-950/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className="relative flex-grow group">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors">
              <span className="material-symbols-outlined">search</span>
            </span>
            <input
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 font-medium transition-all shadow-sm"
              placeholder="Buscar medicamentos..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm active:scale-95 flex items-center justify-center">
            <span className="material-symbols-outlined">filter_list</span>
          </button>
        </div>

        <div className="flex overflow-x-auto gap-2 pb-2 no-scrollbar">
          <button
            onClick={() => setActiveCategory('All')}
            className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${activeCategory === 'All' ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-600/20' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-600/40 hover:text-blue-600'}`}
          >
            Todos
          </button>
          {MEDICATIONS.map((cat) => (
            <button
              key={cat.category}
              onClick={() => {
                if (cat.category === 'Antibióticos') {
                  setSelectedCategory('Antibióticos');
                } else {
                  setActiveCategory(cat.category);
                }
              }}
              className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${activeCategory === cat.category ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-600/20' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-600/40 hover:text-blue-600'}`}
            >
              {cat.category}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mr-1">Status:</span>
          {[
            { label: 'In Stock', color: 'bg-emerald-500', hover: 'hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-200 dark:hover:border-emerald-800' },
            { label: 'Restricted', color: 'bg-amber-500', hover: 'hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-200 dark:hover:border-amber-800' },
            { label: 'OTC', color: 'bg-blue-500', hover: 'hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-200 dark:hover:border-blue-800' },
          ].map((status) => (
            <button key={status.label} className={`flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 ${status.hover} transition-colors`}>
              <span className={`w-2 h-2 rounded-full ${status.color}`}></span>
              {status.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 space-y-4">
        {filteredMeds.map((cat) => (
          <div key={cat.category} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-all">
            <button onClick={() => toggleCategory(cat.category)} className="w-full flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl ${cat.color} dark:bg-opacity-20 flex items-center justify-center`}>
                  <span className="material-symbols-outlined">{cat.icon}</span>
                </div>
                <div className="text-left">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{cat.category}</h2>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{cat.meds.length} Medications</p>
                </div>
              </div>
              <span className={`material-symbols-outlined transition-transform text-slate-400 ${openCategories.includes(cat.category) ? 'rotate-180' : ''}`}>expand_more</span>
            </button>

            {openCategories.includes(cat.category) && (
              <div className="p-4 bg-slate-50/50 dark:bg-slate-800/50 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800">
                {cat.meds.map((med) => (
                  <div key={med.name} className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-lg font-bold text-blue-600 dark:text-blue-400">{med.name}</h3>
                      <span className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded uppercase">{med.type}</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-sm">settings_input_component</span>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400 leading-tight">Mechanism of Action</p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">{med.mechanism}</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-sm">assignment_turned_in</span>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400 leading-tight">Primary Use</p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">{med.use}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <span className={`w-2 h-2 rounded-full ${med.statusColor}`}></span>
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{med.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
