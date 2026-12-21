import React, { useState, useEffect } from 'react';
import { House, SubscriptionTier } from '../types';
import { getHousesForUser, createHouse, deleteHouse, updateHouse, getUserProfile, updateUserTier, deleteUserAccount } from '../services/storage';
import { Home, Plus, Loader2, Trash2, Edit2, Check, X, Crown, Zap, Settings, LogOut, AlertTriangle, FileText, Shield, Languages } from 'lucide-react';
import SubscriptionModal from './SubscriptionModal';
import LegalModal, { LegalDocType } from './LegalModal';
import { useTranslation } from 'react-i18next';
import { supabase } from '../services/supabaseClient';

interface HouseSelectionProps {
    userId: string;
    onSelectHouse: (house: House) => void;
    onLogout: () => void;
}

const HouseSelection: React.FC<HouseSelectionProps> = ({ userId, onSelectHouse, onLogout }) => {
    const { t, i18n } = useTranslation();
    const [houses, setHouses] = useState<House[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [newHouseName, setNewHouseName] = useState('');
    const [userTier, setUserTier] = useState<SubscriptionTier>(SubscriptionTier.FREE);
    const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
    const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [deleteEmailConfirmation, setDeleteEmailConfirmation] = useState('');
    const [userEmail, setUserEmail] = useState<string | null>(null);

    // Legal Modal State
    const [legalModalOpen, setLegalModalOpen] = useState(false);
    const [legalDocType, setLegalDocType] = useState<LegalDocType>('PRIVACY');

    const openLegal = (type: LegalDocType) => {
        setLegalDocType(type);
        setLegalModalOpen(true);
        setIsSettingsOpen(false); // Close settings
    };

    const [editingHouseId, setEditingHouseId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');

    useEffect(() => {
        loadHouses();
        loadUserProfile();
        fetchUserEmail();
    }, [userId]);

    const fetchUserEmail = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setUserEmail(user?.email ?? null);
    };

    const loadUserProfile = async () => {
        const profile = await getUserProfile(userId);
        if (profile) setUserTier(profile.subscriptionTier);
    };

    const loadHouses = async () => {
        try {
            setIsLoading(true);
            const data = await getHousesForUser(userId);
            setHouses(data);
        } catch (error) {
            console.error("Failed to load houses", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateHouse = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newHouseName.trim()) return;

        // Limit Check: Free and Plus users max 1 house
        if ((userTier === SubscriptionTier.FREE || userTier === SubscriptionTier.PLUS) && houses.length >= 1) {
            setIsSubscriptionModalOpen(true);
            return;
        }

        try {
            const house = await createHouse(newHouseName, userId);
            if (house) {
                setHouses([...houses, house]);
                setNewHouseName('');
                setIsCreating(false);
            }
        } catch (error: any) {
            console.error("Failed to create house", error);
            alert(`Errore durante la creazione della casa: ${error.message || 'Sconosciuto'}`);
        }
    };

    const handleStartEdit = (e: React.MouseEvent, house: House) => {
        e.stopPropagation();
        setEditingHouseId(house.id);
        setEditName(house.name);
    };

    const handleUpdateHouse = async (e: React.MouseEvent, houseId: string) => {
        e.stopPropagation();
        if (!editName.trim()) return;

        try {
            await updateHouse(houseId, editName);
            setHouses(houses.map(h => h.id === houseId ? { ...h, name: editName } : h));
            setEditingHouseId(null);
            setEditName('');
        } catch (error) {
            console.error("Failed to update house", error);
            alert("Errore durante la modifica della casa.");
        }
    };

    const handleCancelEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        setEditingHouseId(null);
        setEditName('');
    };

    const handleDeleteHouse = async (houseId: string, houseName: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent selecting the house when clicking delete
        if (confirm(t('house_selection.delete_house_confirm', { name: houseName }))) {
            try {
                await deleteHouse(houseId);
                setHouses(houses.filter(h => h.id !== houseId));
            } catch (error) {
                console.error("Failed to delete house", error);
                alert("Errore durante l'eliminazione della casa.");
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col max-w-lg mx-auto border-x border-gray-200 shadow-xl">
            <header className="bg-white p-6 border-b border-gray-100 flex flex-col gap-4">
                <div className="flex justify-between items-center relative">
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Home className="text-teal-600" /> {t('house_selection.title')}
                    </h1>
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <button
                                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                                className={`p-2 rounded-full transition-colors ${isSettingsOpen ? 'bg-teal-100 text-teal-700' : 'hover:bg-gray-100 text-gray-400 hover:text-gray-600'}`}
                            >
                                <Settings size={20} />
                            </button>

                            {/* Settings Dropdown */}
                            {isSettingsOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-40"
                                        onClick={() => setIsSettingsOpen(false)}
                                    ></div>
                                    <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-2">

                                        {/* Subscription Section inside Dropdown */}
                                        <div className="bg-gray-50 rounded-lg p-3 mb-2 border border-gray-100">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('house_selection.your_plan')}</span>
                                                {userTier === SubscriptionTier.FAMILY ? <Crown size={14} className="text-teal-500" /> :
                                                    userTier === SubscriptionTier.PLUS ? <Zap size={14} className="text-blue-500" /> : null}
                                            </div>
                                            <div className="text-gray-800 font-bold mb-2 flex items-center gap-2">
                                                {userTier}
                                                {userTier === SubscriptionTier.FREE && (
                                                    <span className="text-xs font-normal text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-100">Base</span>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => {
                                                    setIsSettingsOpen(false);
                                                    setIsSubscriptionModalOpen(true);
                                                }}
                                                className="w-full py-1.5 bg-teal-600 text-white text-xs font-bold rounded-md hover:bg-teal-700 transition"
                                            >
                                                {userTier === SubscriptionTier.FAMILY ? t('house_selection.manage_plan') : t('house_selection.upgrade_plan')}
                                            </button>
                                        </div>

                                        <hr className="my-1 border-gray-100" />

                                        {/* Language Switcher */}
                                        <div className="px-3 py-2 flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <Languages size={16} />
                                                <span className="text-xs font-medium uppercase text-gray-400">Lingua</span>
                                            </div>
                                            <div className="flex gap-1">
                                                <button
                                                    onClick={() => i18n.changeLanguage('it')}
                                                    className={`px-2 py-0.5 text-xs rounded ${i18n.language.startsWith('it') ? 'bg-teal-100 text-teal-700 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}
                                                >
                                                    IT
                                                </button>
                                                <button
                                                    onClick={() => i18n.changeLanguage('en')}
                                                    className={`px-2 py-0.5 text-xs rounded ${i18n.language.startsWith('en') ? 'bg-teal-100 text-teal-700 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}
                                                >
                                                    EN
                                                </button>
                                                <button
                                                    onClick={() => i18n.changeLanguage('ru')}
                                                    className={`px-2 py-0.5 text-xs rounded ${i18n.language.startsWith('ru') ? 'bg-teal-100 text-teal-700 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}
                                                >
                                                    RU
                                                </button>
                                            </div>
                                        </div>

                                        <hr className="my-1 border-gray-100" />

                                        <button
                                            onClick={() => openLegal('PRIVACY')}
                                            className="w-full text-left px-3 py-2 text-xs text-gray-500 hover:text-teal-600 hover:bg-gray-50 rounded-lg flex items-center gap-2"
                                        >
                                            <Shield size={14} /> {t('house_selection.privacy_policy')}
                                        </button>
                                        <button
                                            onClick={() => openLegal('TERMS')}
                                            className="w-full text-left px-3 py-2 text-xs text-gray-500 hover:text-teal-600 hover:bg-gray-50 rounded-lg flex items-center gap-2"
                                        >
                                            <FileText size={14} /> {t('house_selection.terms_of_service')}
                                        </button>

                                        <hr className="my-1 border-gray-100" />

                                        <button
                                            onClick={() => {
                                                setIsSettingsOpen(false);
                                                setIsDeleteAccountModalOpen(true);
                                                setDeleteEmailConfirmation('');
                                            }}
                                            className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2"
                                        >
                                            <Trash2 size={16} /> {t('house_selection.delete_account')}
                                        </button>

                                        <hr className="my-1 border-gray-100" />

                                        <button
                                            onClick={onLogout}
                                            className="w-full text-left px-3 py-2 text-sm text-gray-400 hover:text-red-500 hover:bg-gray-50 rounded-lg flex items-center gap-2"
                                        >
                                            <LogOut size={16} /> {t('common.logout')}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <SubscriptionModal
                isOpen={isSubscriptionModalOpen}
                onClose={() => setIsSubscriptionModalOpen(false)}
                currentTier={userTier}
                onUpgrade={async (tier) => {
                    if (confirm(`Confermi l'upgrade a ${tier}?`)) {
                        await updateUserTier(userId, tier);
                        await loadUserProfile();
                        setIsSubscriptionModalOpen(false);
                    }
                }}
            />

            <main className="flex-1 p-6 overflow-y-auto">
                {isLoading ? (
                    <div className="flex justify-center py-10">
                        <Loader2 className="animate-spin text-teal-600" />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {houses.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">
                                <p>{t('house_selection.no_houses')}</p>
                                <p className="text-sm">{t('house_selection.create_first')}</p>
                            </div>
                        ) : (
                            houses.map(house => (
                                <div
                                    key={house.id}
                                    className="w-full bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-teal-200 hover:bg-teal-50 transition-all flex items-center justify-between group cursor-pointer"
                                    onClick={() => onSelectHouse(house)}
                                >
                                    {editingHouseId === house.id ? (
                                        <div className="flex items-center gap-2 flex-1" onClick={e => e.stopPropagation()}>
                                            <input
                                                type="text"
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                                className="flex-1 px-2 py-1 border border-teal-300 rounded focus:ring-1 focus:ring-teal-500 outline-none text-lg font-semibold"
                                                autoFocus
                                            />
                                            <button onClick={(e) => handleUpdateHouse(e, house.id)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check size={20} /></button>
                                            <button onClick={handleCancelEdit} className="p-1 text-red-500 hover:bg-red-50 rounded"><X size={20} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="font-semibold text-lg text-gray-700 group-hover:text-teal-700">{house.name}</span>
                                            <div className="flex items-center gap-3">
                                                {house.ownerId === userId && (
                                                    <>
                                                        <div
                                                            onClick={(e) => handleStartEdit(e, house)}
                                                            className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-full transition-colors"
                                                            title={t('common.edit')}
                                                        >
                                                            <Edit2 size={18} />
                                                        </div>
                                                        <div
                                                            onClick={(e) => handleDeleteHouse(house.id, house.name, e)}
                                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                                            title={t('common.delete')}
                                                        >
                                                            <Trash2 size={18} />
                                                        </div>
                                                    </>
                                                )}
                                                <div className="text-gray-300 group-hover:text-teal-500">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))
                        )}

                        {isCreating ? (
                            <form onSubmit={handleCreateHouse} className="bg-white p-4 rounded-xl border border-teal-200 shadow-sm animate-fade-in mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">{t('house_selection.new_house_name')}</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={newHouseName}
                                        onChange={(e) => setNewHouseName(e.target.value)}
                                        placeholder={t('house_selection.house_placeholder')}
                                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setIsCreating(false)}
                                        className="px-3 py-2 text-gray-500 hover:text-gray-700"
                                    >
                                        {t('common.cancel')}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!newHouseName.trim()}
                                        className="px-4 py-2 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 disabled:opacity-50"
                                    >
                                        {t('common.add')}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <button
                                onClick={() => setIsCreating(true)}
                                className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-400 hover:text-teal-600 hover:border-teal-300 hover:bg-teal-50 transition-all flex items-center justify-center gap-2 mt-4"
                            >
                                <Plus size={20} />
                                <span>{t('house_selection.add_house')}</span>
                            </button>
                        )}
                    </div>
                )}
            </main>
            {/* Delete Account Confirmation Modal */}
            {isDeleteAccountModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertTriangle size={32} className="text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">{t('house_selection.delete_account_title')}</h3>
                            <p className="text-gray-500 text-sm mb-6">
                                {t('house_selection.delete_account_description')}
                            </p>

                            <div className="mb-6">
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-2 text-left">
                                    Conferma la tua email: {userEmail && <span className="text-gray-600">{userEmail}</span>}
                                </label>
                                <input
                                    type="email"
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 transition-all text-sm"
                                    placeholder="Inserisci la tua email..."
                                    value={deleteEmailConfirmation}
                                    onChange={(e) => setDeleteEmailConfirmation(e.target.value)}
                                />
                            </div>

                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={async () => {
                                        if (deleteEmailConfirmation !== userEmail) {
                                            alert("L'indirizzo email non coincide.");
                                            return;
                                        }
                                        if (confirm(t('house_selection.delete_account_final_confirm'))) {
                                            try {
                                                await deleteUserAccount(userId);
                                                window.location.reload(); // Force reload to clear state and show login
                                            } catch (e) {
                                                console.error(e);
                                                alert(t('common.error'));
                                            }
                                        }
                                    }}
                                    disabled={deleteEmailConfirmation !== userEmail}
                                    className="w-full py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg shadow-red-200 disabled:opacity-50 disabled:shadow-none"
                                >
                                    {t('house_selection.delete_account_confirm')}
                                </button>
                                <button
                                    onClick={() => setIsDeleteAccountModalOpen(false)}
                                    className="w-full py-3 bg-white text-gray-700 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                                >
                                    {t('common.cancel')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <LegalModal
                isOpen={legalModalOpen}
                onClose={() => setLegalModalOpen(false)}
                type={legalDocType}
            />

            <footer className="py-6 text-center">
                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">
                    Prodotto da <span className="text-teal-600 font-bold">Appificium</span>
                </p>
            </footer>
        </div>
    );
};

export default HouseSelection;
