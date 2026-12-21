import React from 'react';
import { X, Shield, FileText } from 'lucide-react';

export type LegalDocType = 'PRIVACY' | 'TERMS';

interface LegalModalProps {
    isOpen: boolean;
    onClose: () => void;
    type: LegalDocType;
}

const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose, type }) => {
    if (!isOpen) return null;

    const title = type === 'PRIVACY' ? 'Privacy Policy' : 'Termini di Servizio';
    const icon = type === 'PRIVACY' ? <Shield className="text-teal-600" size={24} /> : <FileText className="text-teal-600" size={24} />;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-2xl">
                    <div className="flex items-center gap-2">
                        {icon}
                        <h2 className="text-xl font-bold text-gray-800">{title}</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto text-gray-600 space-y-4 text-sm leading-relaxed">
                    {type === 'PRIVACY' ? (
                        <>
                            <h3 className="text-lg font-bold text-gray-800">1. Introduzione</h3>
                            <p>
                                Benvenuto su PharmaHome. La tua privacy è importante per noi. Questa Privacy Policy spiega come raccogliamo, utilizziamo, divulghiamo e proteggiamo le tue informazioni quando utilizzi la nostra applicazione web.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">2. Dati che Raccogliamo</h3>
                            <ul className="list-disc pl-5 space-y-1">
                                <li><strong>Informazioni Account:</strong> Username, indirizzo email (per l'autenticazione).</li>
                                <li><strong>Dati dell'Armadietto:</strong> Nomi dei farmaci, quantità, date di scadenza, categorie e note associate.</li>
                                <li><strong>Immagini:</strong> Foto dei farmaci caricate o scattate e allegate alla scheda del farmaco.</li>
                            </ul>

                            <h3 className="text-lg font-bold text-gray-800">3. Utilizzo dei Dati</h3>
                            <p>Utilizziamo i dati raccolti per:</p>
                            <ul className="list-disc pl-5 space-y-1">
                                <li>Fornire e mantenere il servizio PharmaHome.</li>
                                <li>Gestire il tuo account e l'accesso alle tue case.</li>
                                <li>Inviarti notifiche sulle scadenze dei farmaci (solo funzionalità locale).</li>
                            </ul>

                            <h3 className="text-lg font-bold text-gray-800">4. Condivisione dei Dati</h3>
                            <p>
                                Non vendiamo i tuoi dati personali a terzi. Nella versione self-hosted i dati risiedono sul progetto Supabase collegato dall'utente, che ne è il titolare; nessun dato viene inviato a servizi di intelligenza artificiale di terze parti.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">5. Sicurezza dei Dati</h3>
                            <p>
                                Adottiamo misure di sicurezza adeguate per proteggere i tuoi dati da accessi non autorizzati, alterazioni o distruzione. Tuttavia, nessun metodo di trasmissione via Internet è sicuro al 100%.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">6. I Tuoi Diritti</h3>
                            <p>
                                Hai il diritto di accedere, correggere o cancellare i tuoi dati personali in qualsiasi momento direttamente dalle impostazioni dell'account nell'app.
                            </p>

                            <p className="mt-4 text-xs text-gray-400">Ultimo aggiornamento: Dicembre 2025</p>
                        </>
                    ) : (
                        <>
                            <h3 className="text-lg font-bold text-gray-800">1. Accettazione dei Termini</h3>
                            <p>
                                Accedendo e utilizzando PharmaHome, accetti di essere vincolato da questi Termini di Servizio. Se non accetti questi termini, ti preghiamo di non utilizzare il servizio.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">2. Uso del Servizio</h3>
                            <p>
                                PharmaHome è un servizio per la gestione dell'inventario domestico dei farmaci. Non fornisce consigli medici, diagnosi o trattamenti. Consulta sempre un medico professionista per qualsiasi questione relativa alla salute.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">3. Responsabilità dell'Utente</h3>
                            <p>
                                Sei responsabile della sicurezza del tuo account e di tutte le attività che avvengono sotto di esso. Ti impegni a utilizzare il servizio in conformità con tutte le leggi applicabili.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">4. Modello Self-Hosted</h3>
                            <p>
                                PharmaHome è pensata per il self-hosting: ogni utente collega il proprio progetto Supabase e ne è responsabile, inclusi costi, backup e configurazione di sicurezza. Non sono previsti piani a pagamento in questa versione.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">5. Proprietà Intellettuale</h3>
                            <p>
                                Tutti i diritti, titoli e interessi relativi al servizio (esclusi i contenuti forniti dagli utenti) sono e rimarranno di proprietà esclusiva di PharmaHome.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">6. Limitazione di Responsabilità</h3>
                            <p>
                                PharmaHome non sarà responsabile per danni diretti, indiretti, incidentali o consequenziali derivanti dall'uso o dall'impossibilità di utilizzare il servizio, inclusi errori nella gestione delle scadenze dei farmaci.
                            </p>

                            <h3 className="text-lg font-bold text-gray-800">7. Modifiche ai Termini</h3>
                            <p>
                                Ci riserviamo il diritto di modificare questi termini in qualsiasi momento. Continuando a utilizzare il servizio dopo tali modifiche, accetti i nuovi termini.
                            </p>

                            <p className="mt-4 text-xs text-gray-400">Ultimo aggiornamento: Dicembre 2025</p>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        Chiudi
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LegalModal;
