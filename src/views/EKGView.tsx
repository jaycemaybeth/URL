import { useState } from 'react';

const EKG_PATTERNS = [
  {
    title: 'Ritmo Sinusal Normal',
    category: 'Normal',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB6MJhoJHnP9F57ZfCEOG-ZgXm5bdfH8rXJ97WOjZB0ryLB5-HIKDN9tJ5dNS-awYcmPH9z8FsfKNsfePMnYF-QSu3kQNH7RICLZtEcm5i0e2klQCI4niM2v4t53rvJc5cG0vRZ_r0w0oegvUObvlsLy3EDIejBBI1WIuR2xWNhzTjNdJAE5ht1RNUDAkofJn-1F4fa-E2KY93MHB4RW0iLDZsQFYKSjumOdJX_Xetxyo4piy_nCB42qrglPdDmuREc5KwahITkD1o',
    status: 'Normal',
    statusColor: 'bg-green-500/10 text-green-600',
    features: [
      { icon: 'check_circle', text: 'Frecuencia: 60 - 100 lpm', color: 'text-green-500' },
      { icon: 'check_circle', text: 'Onda P precede a cada QRS', color: 'text-green-500' },
    ],
  },
  {
    title: 'Fibrilación Auricular (AFib)',
    category: 'Arritmias',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCt915ATzaw6ko5IZbaVHr4ekzZCYq5WnNT3jO2qnvtQTKuw8P2ML9phjtgjM_-aca2ivHzEvA-53kwznc-hgoZ1MWxbBRtR_WlI8B6e4JuFbHeeA5dHIw154mRH1rfiaoUHCsJOcZG5HZHfjMCGCI-okvaRrfUfSbBZTCF9jNU8e66iJuBf5ZSxL-98fdFEoRKgAwWkS1luZZbO6lkkN5FqQXUHD4ZLvprMR5shDLWvgiFVss5dByMImueOJK4gX7OwtiIG5fgU8s',
    status: 'Alerta',
    statusColor: 'bg-yellow-500/10 text-yellow-600',
    features: [
      { icon: 'warning', text: 'Intervalos R-R irregularmente irregulares', color: 'text-yellow-600' },
      { icon: 'warning', text: 'Ausencia de ondas P discretas', color: 'text-yellow-600' },
    ],
  },
  {
    title: 'Síndrome de Wolff-Parkinson-White',
    category: 'Arritmias',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB26A40i9rZ6X9_Z5Y6e1Z7t3G0_m9V0Y_1Y6S5T4R3Q2P1O0N9M8L7K6J5I4H3G2F1E0D9C8B7A6Z5Y4X3W2V1U0T9S8R7Q6P5O4N3M2L1K0J9I8H7G6F5E4D3C2B1A0.jpg',
    status: 'Pre-excitación',
    statusColor: 'bg-blue-500/10 text-blue-600',
    features: [
      { icon: 'info', text: 'Intervalo PR corto (< 0.12s)', color: 'text-blue-500' },
      { icon: 'info', text: 'Onda Delta (empastamiento inicial QRS)', color: 'text-blue-500' },
    ],
  },
  {
    title: 'Bloqueo AV de 1er Grado',
    category: 'Bloqueos',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCOpeuyMGT6hDHH26uOsBVwUVxWBRP6RWtOO9OGbLvhGP3qrvr0Pi5rLFoHBpurhQoGPlU8k379QktT9PhVtekJhygtN-h7nnzFlTYxKZGT-aj6AgJTHb24krOSw5UHRTcf43X0Z2LTo8JgtPLKGUgl-5TqH_GK2WJS4HpeB4L2SNrsc7TCkaICmb_ZbQiGN-pC7CwisA0EKFQ5RRXJR1o_Q3A6IZjgoN2oMhkIICgSq4kBFFgRIPIfv8izoe1Fd_1zBhhimWETt4c',
    status: 'Bloqueo',
    statusColor: 'bg-slate-500/10 text-slate-600',
    features: [
      { icon: 'schedule', text: 'Intervalo PR prolongado (> 0.20s)', color: 'text-slate-500' },
      { icon: 'check_circle', text: 'Cada onda P conduce un QRS (PR constante)', color: 'text-slate-500' },
    ],
  },
  {
    title: 'Bloqueo AV 2do Grado Mobitz I',
    category: 'Bloqueos',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2fm3LpUWIfPxDCawPKpS0yllnqraNC9TjAnnfZSKsi_KZlb-uEOq7V_1GMkHiTSkmuLf2hiCQhrOfEahYXAQa3ZWJO3RdPi27aRdirCtsLRvzVOs47Ilew5NbD_nLWRjtbaJUJwrhLdUqnNw1kZWqPBgIbAlGTp_PMRupElMmMYnK8N0k3Ad7kTyJP4Dii7eF4pKMXo49RwGXfMGtSVmc3n2kV1_ooSIvH3SXaIodPS47GPrAHoqDxACL-G1yq9OjaARqDG63j7Y',
    status: 'Wenckebach',
    statusColor: 'bg-orange-500/10 text-orange-600',
    features: [
      { icon: 'trending_up', text: 'Prolongación progresiva del intervalo PR', color: 'text-orange-500' },
      { icon: 'cancel', text: 'Una onda P no conduce ("latido perdido")', color: 'text-orange-500' },
    ],
  },
  {
    title: 'Bloqueo AV de 3er Grado (Completo)',
    category: 'Bloqueos',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCHu-v_mP7f9oV7jXp0S-x_B8L4tW7Q-m9R1V2U3T4S5R6Q7P8O9N0M1L2K3J4I5H6G7F8E9D0C1B2A3Z4Y5X6W7V8U9T0S1R2Q3P4O5N6M7L8K9J0I1H2G3F4E5D6C7B8A9Z0.jpg',
    status: 'Crítico',
    statusColor: 'bg-red-600 text-white',
    features: [
      { icon: 'emergency', text: 'Disociación AV completa', color: 'text-red-600' },
      { icon: 'emergency', text: 'Frecuencia ventricular lenta y regular', color: 'text-red-600' },
    ],
  },
  {
    title: 'Hiperpotasemia (K+ Elevado)',
    category: 'Electrolitos',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBnwpy7xABhlfAT8WmDR_FLPRN02b1ieCmNfWIy5EeoKud4Q5exz2trrJv0I0kR1ZFM9FclAaiiiLBlJ2YKNJ-onzBb3yIGQvrHvS_IvlDJQrlnC4eFi7kBenj1Y1lKdyWWIyudnUXIpEiJxliZPLJHDsr75KxaAJvmy9C3mriqV5ASSSSQGTROyUXZNBpq3BeeNqG6eDlY9KptLIbuQ9zFRs4jpaFhJ93ktWnt7JjrvsVcxh2hYkkSyMG4w9dnxJ-4Mgunrg7RwsQ',
    status: 'Electrolitos',
    statusColor: 'bg-purple-500/10 text-purple-600',
    features: [
      { icon: 'vertical_align_top', text: 'Ondas T picudas y simétricas', color: 'text-purple-500' },
      { icon: 'expand', text: 'QRS ancho en etapas avanzadas', color: 'text-purple-500' },
    ],
  },
  {
    title: 'Taquicardia Ventricular (TV)',
    category: 'Arritmias',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCAV4QhDjba8POIb6hrTpAavonQ5SmI5HNsz3dzf0HTTNy3u430ygz6s3_wGF4MwaKmyiPw90760nLQ80ZD-B0C3j2lFSEKa2iqk14t_1ItHTR0pmcyMZJh1wA1IwrdltFIfxWhMI_WBOHeSZxOOBBfisdKX9SJF4Tyt07qY_UJUWOjbygLlGTAoWlBOBY11jS2w5JPHNryUxFVEqg6LVzygSxFhElHIlT2bIzaRvOoAiDkEoal4hcxV6ZTIvHt4_eLMdkikmpC2rc',
    status: 'Emergencia',
    statusColor: 'bg-red-500/10 text-red-600',
    features: [
      { icon: 'error', text: 'Complejos QRS anchos (> 0.12s)', color: 'text-red-600' },
      { icon: 'error', text: 'Frecuencia rápida (> 100 lpm)', color: 'text-red-600' },
    ],
  },
  {
    title: 'Elevación del ST (IAMEST)',
    category: 'Isquemia',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAUB9ITYYaHJY3W4uVm2ljU4b0plqYKtlgw2Mhd2b6A9psKfKE8MeLaBOZ4K03j50gKz7eMtBganKBCwx_MmGO8Tu5f-nPFTBp0lwq5Qrg5jCMQZ7VZ6nSCquTHO1S0F-_Ka3ZIWhadYekubg4lYdgn87jXyLbgvmi4e72s6OUqkm9GfEpVkwLYnXgkLYGKVG4LYMzB9niPyp8ZUwmeTqQ7PI5wNOC24G0bABDU-5966wT9ph1sap3OoMY5oB01Xofk_G_8lvEfQkg',
    status: 'Crítico',
    statusColor: 'bg-red-600 text-white',
    description: 'Apariencia en "lápida" (tombstone). Indica infarto agudo de miocardio transmural.',
  },
  {
    title: 'Bloqueo de Rama Derecha (BRD)',
    category: 'Bloqueos',
    isPattern: true,
    patternText: "RSR'",
    patternSub: 'Patrón Visual',
    status: 'Bloqueo de Rama',
    statusColor: 'bg-slate-500/10 text-slate-600',
    features: [
      { icon: 'info', text: 'QRS ancho (> 0.12s)', color: 'text-slate-500' },
      { icon: 'info', text: 'Morfología rsR\' en V1-V2 ("orejas de conejo")', color: 'text-slate-500' },
    ],
  },
  {
    title: 'Bloqueo de Rama Izquierda (BRI)',
    category: 'Bloqueos',
    isPattern: true,
    patternText: 'W',
    patternSub: 'Patrón en V1',
    status: 'Bloqueo de Rama',
    statusColor: 'bg-slate-500/10 text-slate-600',
    features: [
      { icon: 'info', text: 'QRS ancho (> 0.12s)', color: 'text-slate-500' },
      { icon: 'info', text: 'QS o rS profundo en V1, onda R ancha en V6', color: 'text-slate-500' },
    ],
  },
];

type EKGViewProps = {
  onBack?: () => void;
  showInternalHeader?: boolean;
};

export const EKGView = ({ onBack, showInternalHeader = true }: EKGViewProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('Todo');

  const tabs = ['Todo', 'Arritmias', 'Isquemia', 'Bloqueos'];

  const filteredPatterns = EKG_PATTERNS.filter((pattern) => {
    const matchesSearch = pattern.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'Todo' || pattern.category === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 pb-24 overflow-y-auto">
      {showInternalHeader && (
        <header className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center p-4 justify-between">
            <button
              onClick={() => {
                if (onBack) onBack();
              }}
              className="text-slate-900 dark:text-slate-100 flex size-10 items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <h2 className="text-slate-900 dark:text-slate-100 text-lg font-bold leading-tight tracking-tight flex-1 ml-2 text-center">Electrocardiografía (ECG)</h2>
            <button className="text-primary flex size-10 items-center justify-center">
              <span className="material-symbols-outlined">more_vert</span>
            </button>
          </div>
          <div className="px-4 pb-4">
            <label className="flex flex-col w-full">
              <div className="flex w-full items-stretch rounded-xl h-12 bg-slate-100 dark:bg-slate-800 group focus-within:ring-2 ring-primary/20 transition-all">
                <div className="text-slate-500 flex items-center justify-center pl-4">
                  <span className="material-symbols-outlined">search</span>
                </div>
                <input
                  className="w-full border-none bg-transparent focus:ring-0 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 px-4 text-base font-normal outline-none"
                  placeholder="Buscar patrones de ECG..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </label>
          </div>
          <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 px-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex flex-col items-center justify-center border-b-2 px-4 pb-3 pt-2 whitespace-nowrap transition-colors ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <span className="text-sm font-bold">{tab}</span>
              </button>
            ))}
          </div>
        </header>
      )}

      {!showInternalHeader && (
        <>
          <div className="px-4 py-4">
            <label className="flex flex-col w-full">
              <div className="flex w-full items-stretch rounded-xl h-12 bg-slate-100 dark:bg-slate-800 group focus-within:ring-2 ring-primary/20 transition-all">
                <div className="text-slate-500 flex items-center justify-center pl-4">
                  <span className="material-symbols-outlined">search</span>
                </div>
                <input
                  className="w-full border-none bg-transparent focus:ring-0 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 px-4 text-base font-normal outline-none"
                  placeholder="Buscar patrones de ECG..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </label>
          </div>
          <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 px-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex flex-col items-center justify-center border-b-2 px-4 pb-3 pt-2 whitespace-nowrap transition-colors ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <span className="text-sm font-bold">{tab}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <main className="flex-1">
        <section className="px-4 pt-6">
          <div className="bg-primary/5 dark:bg-primary/10 rounded-xl p-4 border border-primary/10">
            <div className="flex items-center gap-2 mb-3">
              <span className="material-symbols-outlined text-primary text-sm">info</span>
              <h3 className="text-primary font-bold text-sm uppercase tracking-wider">Intervalos Normales</h3>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Intervalo PR</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">0.12 - 0.20s</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 font-bold uppercase">QRS</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">&lt; 0.12s</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Intervalo QTc</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">&lt; 0.44s</span>
              </div>
            </div>
          </div>
        </section>

        <h3 className="text-slate-900 dark:text-slate-100 text-lg font-bold px-4 pb-2 pt-6">Biblioteca de Patrones</h3>
        <div className="px-4 space-y-4 pb-24">
          {filteredPatterns.map((pattern, idx) => (
            <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
              <div className="h-36 bg-slate-50 dark:bg-slate-950 flex items-center justify-center relative overflow-hidden">
                {pattern.isPattern ? (
                  <>
                    <div className="absolute inset-0 ecg-grid-bg opacity-30"></div>
                    <div className="absolute inset-0 ecg-grid-bg-major opacity-40"></div>
                    <div className="flex flex-col items-center justify-center z-10 p-4">
                      <span className="text-primary font-bold text-4xl italic">{pattern.patternText}</span>
                      <span className="text-slate-500 text-[10px] mt-1 uppercase font-bold tracking-widest">{pattern.patternSub}</span>
                    </div>
                  </>
                ) : (
                  <img alt={pattern.title} className="w-full h-full object-cover" src={pattern.image} referrerPolicy="no-referrer" />
                )}
                <div className={`absolute top-2 right-2 backdrop-blur-sm px-2 py-1 rounded-full text-[10px] font-bold uppercase ${pattern.statusColor}`}>{pattern.status}</div>
              </div>
              <div className="p-4">
                <h4 className="font-bold text-slate-900 dark:text-slate-100">{pattern.title}</h4>
                {pattern.description && <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{pattern.description}</p>}
                {pattern.features && (
                  <ul className="mt-2 space-y-1">
                    {pattern.features.map((feature, fIdx) => (
                      <li key={fIdx} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className={`material-symbols-outlined text-[14px] ${feature.color}`}>{feature.icon}</span>
                        {feature.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
