import React from 'react';
import { Check, X, Crown, Zap, Shield, Star } from 'lucide-react';
import { SubscriptionTier } from '../types';

interface SubscriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentTier: SubscriptionTier;
    onUpgrade: (tier: SubscriptionTier) => Promise<void>;
}

const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ isOpen, onClose, currentTier, onUpgrade }) => {
    if (!isOpen) return null;

    const tiers = [
        {
            id: SubscriptionTier.FREE,
            name: 'Free',
            price: 'Gratis',
            color: 'text-orange-500',
            bgColor: 'bg-orange-50',
            borderColor: 'border-orange-200',
            icon: Zap,
            features: [
                { name: '1 Casa', included: true },
                { name: 'Max 10 Farmaci', included: true },
                { name: 'Foto della confezione', included: false },
                { name: 'Notifiche Scadenza', included: false },
                { name: 'Condivisione Casa', included: false },
                { name: 'Export Dati (CSV)', included: false },
            ]
        },
        {
            id: SubscriptionTier.PLUS,
            name: 'Plus',
            price: '€1.99 / mese',
            color: 'text-blue-500',
            bgColor: 'bg-blue-50',
            borderColor: 'border-blue-200',
            icon: Star,
            popular: true,
            features: [
                { name: '1 Casa', included: true },
                { name: 'Farmaci Illimitati', included: true },
                { name: 'Foto della confezione', included: true },
                { name: 'Notifiche Scadenza', included: true },
                { name: 'Condivisione Casa', included: false },
                { name: 'Export Dati (CSV)', included: false },
            ]
        },
        {
            id: SubscriptionTier.FAMILY,
            name: 'Family',
            price: '€4.99 / mese',
            color: 'text-emerald-500',
            bgColor: 'bg-emerald-50',
            borderColor: 'border-emerald-200',
            icon: Crown,
            features: [
                { name: 'Case Illimitate', included: true },
                { name: 'Farmaci Illimitati', included: true },
                { name: 'Foto della confezione', included: true },
                { name: 'Notifiche Scadenza', included: true },
                { name: 'Condivisione Casa', included: true },
                { name: 'Export Dati (CSV)', included: true },
            ]
        }
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden animate-slide-up flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Scegli il tuo piano</h2>
                        <p className="text-gray-500 text-sm">Sblocca tutto il potenziale di PharmaHome</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 bg-gray-50/30">
                    <div className="grid md:grid-cols-3 gap-6">
                        {tiers.map((tier) => {
                            const Icon = tier.icon;
                            const isCurrent = currentTier === tier.id;

                            return (
                                <div
                                    key={tier.id}
                                    className={`relative rounded-xl border-2 p-6 flex flex-col bg-white transition-all duration-300 hover:shadow-xl ${isCurrent ? `${tier.borderColor} ring-2 ring-offset-2 ring-teal-500/50` : 'border-gray-100 hover:border-teal-100'}`}
                                >
                                    {tier.popular && !isCurrent && (
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                                            Piu Popolare
                                        </div>
                                    )}
                                    {isCurrent && (
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                                            Piano Attuale
                                        </div>
                                    )}

                                    <div className={`w-12 h-12 rounded-xl ${tier.bgColor} ${tier.color} flex items-center justify-center mb-4 mx-auto`}>
                                        <Icon size={24} />
                                    </div>

                                    <div className="text-center mb-6">
                                        <h3 className="text-lg font-bold text-gray-800">{tier.name}</h3>
                                        <p className={`text-2xl font-extrabold ${tier.color} mt-1`}>{tier.price}</p>
                                    </div>

                                    <div className="space-y-3 flex-1 mb-6">
                                        {tier.features.map((feature, idx) => (
                                            <div key={idx} className="flex items-center gap-3 text-sm">
                                                {feature.included ? (
                                                    <div className={`p-1 rounded-full ${tier.bgColor} ${tier.color} flex-shrink-0`}>
                                                        <Check size={12} strokeWidth={3} />
                                                    </div>
                                                ) : (
                                                    <div className="p-1 rounded-full bg-gray-100 text-gray-300 flex-shrink-0">
                                                        <X size={12} strokeWidth={3} />
                                                    </div>
                                                )}
                                                <span className={feature.included ? 'text-gray-700 font-medium' : 'text-gray-400'}>
                                                    {feature.name}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    <button
                                        onClick={() => !isCurrent && onUpgrade(tier.id)}
                                        disabled={isCurrent}
                                        className={`w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-95
                      ${isCurrent
                                                ? 'bg-gray-100 text-gray-400 cursor-default'
                                                : tier.id === SubscriptionTier.FAMILY ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg hover:shadow-emerald-500/30'
                                                    : tier.id === SubscriptionTier.PLUS ? 'bg-blue-500 text-white shadow-lg hover:bg-blue-600 hover:shadow-blue-500/30'
                                                        : 'bg-white border-2 border-gray-200 text-gray-600 hover:bg-gray-50'
                                            }
                    `}
                                    >
                                        {isCurrent ? 'Attivo' : 'Scegli ' + tier.name}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-100 text-center text-xs text-gray-400">
                    Nota: Questa è una simulazione. Nessun pagamento reale verrà processato.
                </div>
            </div>
        </div>
    );
};

export default SubscriptionModal;
