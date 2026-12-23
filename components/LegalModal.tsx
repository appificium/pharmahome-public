import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { X, Shield, FileText } from 'lucide-react';

export type LegalDocType = 'PRIVACY' | 'TERMS';

interface LegalModalProps {
    isOpen: boolean;
    onClose: () => void;
    type: LegalDocType;
}

const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose, type }) => {
    const { t } = useTranslation();

    if (!isOpen) return null;

    const title = type === 'PRIVACY' ? t('house_selection.privacy_policy') : t('house_selection.terms_of_service');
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
                        aria-label={t('legal.close')}
                        className="p-2 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto text-gray-600 space-y-4 text-sm leading-relaxed">
                    {type === 'PRIVACY' ? (
                        <>
                            <h3 className="text-lg font-bold text-gray-800">{t('legal.privacy.s1_title')}</h3>
                            <p>{t('legal.privacy.s1_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.privacy.s2_title')}</h3>
                            <ul className="list-disc pl-5 space-y-1">
                                <li><Trans i18nKey="legal.privacy.s2_account" components={{ strong: <strong /> }} /></li>
                                <li><Trans i18nKey="legal.privacy.s2_cabinet" components={{ strong: <strong /> }} /></li>
                                <li><Trans i18nKey="legal.privacy.s2_images" components={{ strong: <strong /> }} /></li>
                            </ul>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.privacy.s3_title')}</h3>
                            <p>{t('legal.privacy.s3_intro')}</p>
                            <ul className="list-disc pl-5 space-y-1">
                                <li>{t('legal.privacy.s3_item_service')}</li>
                                <li>{t('legal.privacy.s3_item_account')}</li>
                                <li>{t('legal.privacy.s3_item_notifications')}</li>
                            </ul>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.privacy.s4_title')}</h3>
                            <p>{t('legal.privacy.s4_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.privacy.s5_title')}</h3>
                            <p>{t('legal.privacy.s5_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.privacy.s6_title')}</h3>
                            <p>{t('legal.privacy.s6_body')}</p>

                            <p className="mt-4 text-xs text-gray-400">{t('legal.last_updated')}</p>
                        </>
                    ) : (
                        <>
                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s1_title')}</h3>
                            <p>{t('legal.terms.s1_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s2_title')}</h3>
                            <p>{t('legal.terms.s2_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s3_title')}</h3>
                            <p>{t('legal.terms.s3_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s4_title')}</h3>
                            <p>{t('legal.terms.s4_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s5_title')}</h3>
                            <p>{t('legal.terms.s5_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s6_title')}</h3>
                            <p>{t('legal.terms.s6_body')}</p>

                            <h3 className="text-lg font-bold text-gray-800">{t('legal.terms.s7_title')}</h3>
                            <p>{t('legal.terms.s7_body')}</p>

                            <p className="mt-4 text-xs text-gray-400">{t('legal.last_updated')}</p>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        {t('legal.close')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LegalModal;
