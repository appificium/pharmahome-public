import React from 'react';
import { Medicine } from '../types';
import { calculateDaysDifference, formatDate } from '../services/utils';
import { Trash2, AlertTriangle, CheckCircle, Info, Plus, Minus, Pencil, Baby, MapPin, Image as ImageIcon, FileText } from 'lucide-react';
import { safeLeafletUrl } from '../services/atc';
import { useTranslation } from 'react-i18next';

interface MedicineCardProps {
    medicine: Medicine;
    onDelete: (id: string) => Promise<void>;
    onUpdate: (medicine: Medicine) => Promise<void>;
    onEdit: (medicine: Medicine) => void;
}

const MedicineCard: React.FC<MedicineCardProps> = ({ medicine, onDelete, onUpdate, onEdit }) => {
    const { t } = useTranslation();

    const getExpiryStatus = (dateStr: string) => {
        if (!dateStr) return { color: 'text-gray-500', bg: 'bg-gray-100', text: t('app.no_date'), icon: <Info size={14} /> };

        const diffDays = calculateDaysDifference(dateStr);

        if (diffDays < 0) {
            return { color: 'text-red-600', bg: 'bg-red-100', border: 'border-red-200', text: t('app.expired'), icon: <AlertTriangle size={14} /> };
        }
        if (diffDays < 90) {
            return { color: 'text-orange-600', bg: 'bg-orange-100', border: 'border-orange-200', text: `${diffDays} ${t('app.days_abbr')}`, icon: <AlertTriangle size={14} /> };
        }
        return { color: 'text-green-600', bg: 'bg-green-100', border: 'border-green-200', text: formatDate(dateStr), icon: <CheckCircle size={14} /> };
    };

    const status = getExpiryStatus(medicine.expiryDate);

    const handleQuantityChange = async (delta: number) => {
        const newQuantity = Math.max(0, medicine.quantity + delta);
        await onUpdate({ ...medicine, quantity: newQuantity });
    };

    return (
        <div className={`bg-white rounded-xl shadow-sm border ${status.border || 'border-gray-100'} p-3 mb-3 transition-all hover:shadow-md relative overflow-hidden flex gap-3`}>

            {/* Category Stripe */}
            <div className="absolute top-0 left-0 w-1 h-full bg-gray-200" />

            {/* Left: Image */}
            <div className="flex-shrink-0 w-20 h-20 bg-gray-100 rounded-lg overflow-hidden border border-gray-200 self-start mt-1">
                {medicine.image ? (
                    <img src={`data:image/jpeg;base64,${medicine.image}`} alt={medicine.name} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <ImageIcon size={24} />
                    </div>
                )}
            </div>

            {/* Right: Content */}
            <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                    <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2 truncate">
                            {medicine.countryCode && (
                                <span className="flex-shrink-0 text-[10px] font-bold bg-teal-100 text-teal-800 rounded px-1 py-0.5" title={t(`countries.${medicine.countryCode}`, { defaultValue: medicine.countryCode })}>{medicine.countryCode}</span>
                            )}
                            <h3 className="text-lg font-bold text-gray-800 leading-tight truncate">{medicine.name}</h3>
                            {medicine.isPediatric && (
                                <span className="relative flex-shrink-0 inline-flex items-center justify-center w-6 h-6 bg-teal-50 rounded-full text-teal-600" title={t('medicine_form.pediatric')}>
                                    <Baby size={14} />
                                </span>
                            )}
                        </div>

                        <div className="flex gap-0.5 ml-2 flex-shrink-0">
                            <button
                                onClick={() => onEdit(medicine)}
                                className="text-gray-400 hover:text-blue-500 p-1 hover:bg-blue-50 rounded-lg transition-colors"
                                title={t('common.edit')}
                            >
                                <Pencil size={16} />
                            </button>
                            <button
                                onClick={() => onDelete(medicine.id)}
                                className="text-gray-400 hover:text-red-500 p-1 hover:bg-red-50 rounded-lg transition-colors"
                                title={t('common.delete')}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>

                    <p className="text-gray-500 text-xs mb-2 line-clamp-2 leading-relaxed">
                        {medicine.description}
                    </p>
                    {safeLeafletUrl(medicine.linkFi) && (
                        <a
                            href={safeLeafletUrl(medicine.linkFi)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-900 underline mb-2"
                        >
                            <FileText size={12} /> {t('medicine_form.leaflet')}
                        </a>
                    )}

                    {/* Tags & Location */}
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <div className={`inline-flex items-center gap-1 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-md ${status.bg} ${status.color}`}>
                            {status.icon}
                            {status.text}
                        </div>
                        {medicine.location && (
                            <div className="inline-flex items-center gap-1 text-[10px] text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded-md truncate max-w-[120px]">
                                <MapPin size={10} />
                                {medicine.location}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Controls */}
                <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide truncate max-w-[80px]">
                        {t(`categories.${medicine.category}`)}
                    </span>

                    <div className="flex items-center gap-1 bg-gray-50 rounded-lg p-0.5 border border-gray-100 shadow-sm">
                        <button
                            onClick={() => handleQuantityChange(-1)}
                            aria-label={t('medicine_card.decrease_quantity')}
                            className="p-1 hover:bg-white hover:shadow-sm rounded-md text-gray-500 hover:text-red-500 transition-all disabled:opacity-30"
                            disabled={medicine.quantity <= 0}
                        >
                            <Minus size={14} />
                        </button>
                        <span className="text-xs font-semibold text-gray-700 w-12 text-center tabular-nums leading-none">
                            {medicine.quantity} <span className="text-[9px] font-normal text-gray-400">{t(`quantity_types.${medicine.quantityType}`).slice(0, 3)}</span>
                        </span>
                        <button
                            onClick={() => handleQuantityChange(1)}
                            aria-label={t('medicine_card.increase_quantity')}
                            className="p-1 hover:bg-white hover:shadow-sm rounded-md text-gray-500 hover:text-teal-600 transition-all"
                        >
                            <Plus size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MedicineCard;