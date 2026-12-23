import React, { useState, useEffect } from 'react';
import { Medicine, ViewState, ScanResult, SortOption, CATEGORIES, QUANTITY_TYPES, House } from './types';
import { getMedicines, saveMedicine, deleteMedicine, updateMedicine, addMemberToHouse, getHouseMembers, removeMemberFromHouse, signOutUser, updatePassword } from './services/storage';
import { isExpiringSoon, compareDates } from './services/utils';
import MedicineCard from './components/MedicineCard';
import AddMedicineForm from './components/AddMedicineForm';
import BarcodeScanner from './components/BarcodeScanner';
import { parseBarcode } from './services/barcode';
import { getCatalogMedicine, getCatalogMedicineByGtin, catalogMedicineName, catalogMedicineDescription } from './services/catalogs';
import Login from './components/Login';
import HouseSelection from './components/HouseSelection';
import SetupWizard from './components/SetupWizard';
import { Plus, Search, ScanBarcode, Pill, AlertCircle, Filter, LogOut, Users, ArrowLeft, UserPlus, Download, Lock, Trash2, BarChart3, Clock } from 'lucide-react';

import { supabase, isSupabaseConfigured } from './services/supabaseClient';
import { instanceConfig } from './services/instanceConfig';
import { requestNotificationPermission, sendLocalNotification } from './services/notifications';
import { useTranslation } from 'react-i18next';
import { RemovalReason, WasteRecord } from './types';
import { getWasteRecords, saveWasteRecord } from './services/storage';

const App: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [userId, setUserId] = useState<string | null>(null);

  const forceSetup = new URLSearchParams(window.location.search).get('setup') === '1';

  // Clean up: Check Supabase session on load
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setUserId(session?.user.id ?? null);
      })
      .catch(err => {
        console.error("Initial Session Error:", err);
        if (err.message === 'Failed to fetch') {
          alert(t('app.connection_error'));
        }
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("Auth Event:", event);
      if (event === 'PASSWORD_RECOVERY') {
        setIsResettingPassword(true);
      }
      setUserId(session?.user.id ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const [selectedHouse, setSelectedHouse] = useState<House | null>(null);

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [viewState, setViewState] = useState<ViewState>(ViewState.LIST);
  const [searchQuery, setSearchQuery] = useState('');
  const [scannedData, setScannedData] = useState<ScanResult | null>(null);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [filterExpiringSoon, setFilterExpiringSoon] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('');

  // Member Management
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [memberUsername, setMemberUsername] = useState('');
  const [houseMembers, setHouseMembers] = useState<{ userId: string, username: string }[]>([]);
  const [inviteLinkCopied, setInviteLinkCopied] = useState(false);

  // Password Reset Flow
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);

  // Waste & History State
  const [isRemovalModalOpen, setIsRemovalModalOpen] = useState(false);
  const [medicineToRemove, setMedicineToRemove] = useState<Medicine | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [wasteRecords, setWasteRecords] = useState<WasteRecord[]>([]);

  useEffect(() => {
    if (userId && selectedHouse) {
      loadMedicines();
      loadMembers();
      loadWasteRecords();
      checkExpiringSoon();
    } else {
      setMedicines([]);
      setHouseMembers([]);
      setWasteRecords([]);
    }
  }, [userId, selectedHouse]);

  const loadMedicines = async () => {
    if (!selectedHouse) return;
    try {
      const data = await getMedicines(selectedHouse.id);
      setMedicines(data);
    } catch (error) {
      console.error("Failed to load medicines:", error);
      alert(t('app.load_medicines_error'));
    }
  };

  const loadMembers = async () => {
    if (!selectedHouse) return;
    try {
      const members = await getHouseMembers(selectedHouse.id);
      setHouseMembers(members);
    } catch (e) {
      console.error("Failed to load members", e);
      // Silent fail, members list just won't show
    }
  };

  const loadWasteRecords = async () => {
    if (!selectedHouse) return;
    try {
      const records = await getWasteRecords(selectedHouse.id);
      setWasteRecords(records);
    } catch (e) {
      console.error("Failed to load waste records", e);
    }
  };

  const checkExpiringSoon = async () => {
    if (!userId || !selectedHouse) return;
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) return;

    const expiringMedicines = medicines.filter(m => isExpiringSoon(m.expiryDate));

    if (expiringMedicines.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const lastNotified = localStorage.getItem(`notified_${selectedHouse.id}_${today}`);
      if (lastNotified) return;

      sendLocalNotification(
        t('app.expiring_soon'),
        t('app.expiring_count', { count: expiringMedicines.length, house: selectedHouse.name })
      );

      localStorage.setItem(`notified_${selectedHouse.id}_${today}`, 'true');
    }
  };

  // ... (keep handleLogin/Logout/Save/Update/Edit/Delete as is)
  // Actually we need to update handleLogin and handleLogout to work with Supabase Auth or just remove them as they are managed by session state mainly.
  // Login now comes from App's useEffect via session.
  // Logout should call supabase.auth.signOut()

  const handleLogin = (id: string) => {
    // This is now redundant for session management but might be callback from Login component.
    // If we use onAuthStateChange, this is strictly UI update if needed.
    // But Login component calls onLogin. Let's keep it simple.
    // Ideally Login component shouldn't even need onLogin prop if App listens to state.
    // But let's keep it for now as a "force update".
    setUserId(id);
  };

  const handleLogout = async () => {
    if (confirm(t('common.confirm_logout'))) {
      await signOutUser();
      setUserId(null);
      setSelectedHouse(null);
    }
  };

  const handleSave = async (medicine: Medicine) => {
    if (!selectedHouse) return;
    try {
      await saveMedicine({ ...medicine, houseId: selectedHouse.id });
      await loadMedicines();
      setViewState(ViewState.LIST);
      setScannedData(null);
    } catch (error) {
      console.error("Failed to save medicine:", error);
      alert(t('app.save_error'));
    }
  };

  const handleUpdate = async (medicine: Medicine) => {
    if (!selectedHouse) return;
    try {
      await updateMedicine({ ...medicine, houseId: selectedHouse.id });
      await loadMedicines();
      setViewState(ViewState.LIST);
      setEditingMedicine(null);
    } catch (error) {
      console.error("Failed to update medicine:", error);
      alert(t('app.update_error'));
    }
  };

  const handleEdit = (medicine: Medicine) => {
    setEditingMedicine(medicine);
    setViewState(ViewState.EDIT);
  };

  const handleDelete = async (id: string) => {
    const med = medicines.find(m => m.id === id);
    if (med) {
      setMedicineToRemove(med);
      setIsRemovalModalOpen(true);
    }
  };

  const confirmRemoval = async (reason: RemovalReason) => {
    if (!medicineToRemove || !selectedHouse) return;

    try {
      // 1. Delete medicine
      await deleteMedicine(medicineToRemove.id);

      // 2. Log waste
      await saveWasteRecord({
        medicineName: medicineToRemove.name,
        category: medicineToRemove.category,
        quantity: medicineToRemove.quantity,
        quantityType: medicineToRemove.quantityType,
        removedAt: Date.now(),
        reason: reason,
        houseId: selectedHouse.id
      });

      // 3. Refresh
      await loadMedicines();
      await loadWasteRecords();
    } catch (error) {
      console.error(error);
      alert(t('common.error'));
    } finally {
      setIsRemovalModalOpen(false);
      setMedicineToRemove(null);
    }
  };

  const handleBarcodeScan = async (rawText: string) => {
    // Scansione multi-catalogo: Code 32/AIC -> IT, UPC/NDC -> US,
    // DataMatrix GS1 -> scadenza/lotto + codice nazionale/GTIN.
    const parsed = parseBarcode(rawText);
    const base: ScanResult = {
      name: '', description: '', expiryDate: parsed.expiryDate ?? '',
      tags: [], quantity: 1, quantityType: QUANTITY_TYPES[0],
      category: CATEGORIES[CATEGORIES.length - 1], isPediatric: false,
      aic: parsed.aic, gtin: parsed.gtin, lotto: parsed.lotto,
      catalogId: parsed.catalogId, nationalCode: parsed.nationalCode,
      countryCode: parsed.catalogId === 'IT-AIFA' ? 'IT' : parsed.catalogId === 'US-FDA' ? 'US' : undefined,
    };
    if (parsed.format === 'unknown') {
      alert(t('app.barcode_unknown'));
    } else {
      let medicine = null;
      if (parsed.catalogId && parsed.nationalCode) {
        medicine = await getCatalogMedicine(parsed.catalogId, parsed.nationalCode);
      }
      if (!medicine && parsed.ndcCandidates?.length) {
        for (const c of parsed.ndcCandidates) {
          medicine = await getCatalogMedicine('US-FDA', c);
          if (medicine) break;
        }
      }
      if (!medicine && parsed.gtin) medicine = await getCatalogMedicineByGtin(parsed.gtin);
      if (medicine) {
        base.name = catalogMedicineName(medicine);
        base.description = catalogMedicineDescription(medicine, i18n.language as any);
        base.catalogId = medicine.catalogId;
        base.countryCode = medicine.countryCode;
        base.nationalCode = medicine.nationalCode;
        base.codiceAtc = medicine.codiceAtc;
        base.linkFi = medicine.leafletUrl || medicine.infoUrl;
        if (medicine.catalogId === 'IT-AIFA') base.aic = medicine.nationalCode;
      } else {
        alert(t('app.barcode_not_found'));
      }
    }
    setScannedData(base);
    setViewState(ViewState.ADD);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHouse || !memberUsername.trim()) return;

    const success = await addMemberToHouse(selectedHouse.id, memberUsername);
    if (success) {
      alert(t('app.member_added', { username: memberUsername, house: selectedHouse.name }));
      setMemberUsername('');
      await loadMembers();
    } else {
      alert(t('app.add_member_error'));
    }
  };

  const handleExport = () => {
    if (medicines.length === 0) {
      alert(t('app.no_export_data'));
      return;
    }

    // Generate CSV
    const headers = [t('app.csv_name'), t('app.csv_description'), t('app.csv_expiry'), t('app.csv_quantity'), t('app.csv_type'), t('app.csv_category'), t('app.csv_notes'), t('app.csv_added_at')];
    const csvContent = [
      headers.join(","),
      ...medicines.map(m => [
        `"${m.name.replace(/"/g, '""')}"`,
        `"${m.description.replace(/"/g, '""')}"`,
        m.expiryDate,
        m.quantity,
        t(`quantity_types.${m.quantityType}`, { defaultValue: m.quantityType }),
        t(`categories.${m.category}`, { defaultValue: m.category }),
        m.tags.join("/"),
        new Date(m.addedAt).toLocaleDateString(i18n.language)
      ].join(","))
    ].join("\n");

    // Create Download Link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `pharmahome_${selectedHouse?.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRemoveMember = async (userIdToRemove: string, usernameToRemove: string) => {
    if (!selectedHouse) return;
    if (confirm(t('app.remove_member_confirm', { username: usernameToRemove }))) {
      try {
        await removeMemberFromHouse(selectedHouse.id, userIdToRemove);
        await loadMembers();
      } catch (e) {
        console.error("Failed to remove member", e);
        alert(t('app.remove_member_error'));
      }
    }
  };


  if (!isSupabaseConfigured || forceSetup) {
    return <SetupWizard canCancel={isSupabaseConfigured && forceSetup} />;
  }

  if (!userId) {
    return <Login onLogin={handleLogin} />;
  }

  if (!selectedHouse) {
    return (
      <HouseSelection
        userId={userId}
        onSelectHouse={setSelectedHouse}
        onLogout={handleLogout}
      />
    );
  }

  const filteredMedicines = medicines
    .filter(m => {
      const matchesSearch =
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

      if (filterExpiringSoon && !isExpiringSoon(m.expiryDate)) return false;
      if (filterCategory && m.category !== filterCategory) return false;

      return matchesSearch;
    })
    .sort((a, b) => compareDates(a.expiryDate, b.expiryDate));

  const activeFiltersCount = (filterExpiringSoon ? 1 : 0) + (filterCategory ? 1 : 0);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-lg mx-auto border-x border-gray-200 shadow-2xl relative animate-fade-in">

      {/* Header */}
      <header className="bg-white sticky top-0 z-10 px-6 py-4 border-b border-gray-100 shadow-sm glass-morphism">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-teal-600">
            <button
              onClick={() => setSelectedHouse(null)}
              className="p-1 -ml-2 rounded-full hover:bg-gray-100 text-gray-500 mr-1"
              title={t('common.back_to_houses')}
            >
              <ArrowLeft size={20} />
            </button>
            <div className="p-2 bg-teal-100 rounded-lg">
              <Pill size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-800 leading-none">{instanceConfig.instanceName}</h1>
              <p className="text-xs text-teal-600 font-medium">{selectedHouse.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="p-2 rounded-full transition-colors text-teal-600 hover:bg-teal-50"
              title={t('app.export_csv')}
            >
              <Download size={20} />
            </button>
            <button
              onClick={() => {
                setIsAddMemberOpen(!isAddMemberOpen);
                if (!isAddMemberOpen) loadMembers();
              }}
              className={`p-2 rounded-full transition-colors ${isAddMemberOpen ? 'bg-teal-50 text-teal-600' : 'text-gray-400 hover:text-teal-600'}`}
              title={t('app.manage_members')}
            >
              <Users size={20} />
            </button>
            <button
              onClick={() => {
                setIsHistoryOpen(!isHistoryOpen);
                if (!isHistoryOpen) loadWasteRecords();
              }}
              className={`p-2 rounded-full transition-colors ${isHistoryOpen ? 'bg-teal-50 text-teal-600' : 'text-gray-400 hover:text-teal-600'}`}
              title={t('app.waste_history')}
            >
              <Trash2 size={20} />
            </button>
            <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors p-1" title={t('common.logout')}>
              <LogOut size={20} />
            </button>
          </div>
        </div>

        {/* Member Management Section */}
        {isAddMemberOpen && (
          <div className="mb-4 bg-white p-4 rounded-xl border border-gray-200 shadow-lg animate-slide-in-from-top-2">
            <h3 className="text-sm font-bold text-gray-700 mb-3">{t('app.members')}</h3>

            {/* List Members */}
            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto">
              {houseMembers.map(member => (
                <div key={member.userId} className="flex justify-between items-center p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center text-xs font-bold">
                      {member.username.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm text-gray-700">{member.username}</span>
                    {member.userId === selectedHouse.ownerId && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded">{t('app.admin')}</span>}
                  </div>

                  {/* Remove Button: Only if current user is owner AND looking at someone else */}
                  {selectedHouse.ownerId === userId && member.userId !== userId && (
                    <button
                      onClick={() => handleRemoveMember(member.userId, member.username)}
                      className="text-red-400 hover:text-red-600 px-2"
                      title={t('app.remove_user')}
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 pt-3">
              <p className="text-sm font-semibold text-gray-700">{t('app.invite_family_title')}</p>
              <p className="text-xs text-gray-500 mt-1 mb-2">{t('app.invite_family_body')}</p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
                    setInviteLinkCopied(true);
                    window.setTimeout(() => setInviteLinkCopied(false), 2500);
                  } catch { /* clipboard unavailable */ }
                }}
                className="mb-3 px-3 py-2 rounded-lg border border-teal-200 text-teal-700 text-sm font-medium hover:bg-teal-50"
              >
                {inviteLinkCopied ? t('app.invite_link_copied') : t('app.copy_invite_link')}
              </button>
              <p className="text-xs text-gray-500 mb-2">{t('app.add_member')}</p>
              <form onSubmit={handleAddMember} className="flex gap-2">
                <div className="flex-1 min-w-0 relative">
                  <UserPlus size={16} className="absolute left-3 top-2.5 text-teal-400" />
                  <input
                    type="text"
                    placeholder={t('app.username_placeholder')}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-teal-200 focus:ring-1 focus:ring-teal-500 outline-none text-sm"
                    value={memberUsername}
                    onChange={(e) => setMemberUsername(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!memberUsername.trim()}
                  className="px-3 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 disabled:opacity-50"
                >
                  {t('common.add')}
                </button>
              </form>
            </div>
          </div>
        )}

        {viewState === ViewState.LIST && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder={t('common.search')}
                  className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none text-sm transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 rounded-xl transition-colors relative ${showFilters || activeFiltersCount > 0 ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-600'}`}
                title={t('app.filters')}
              >
                <Filter size={20} />
                {activeFiltersCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full font-bold">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {(showFilters || activeFiltersCount > 0) && (
              <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm animate-in slide-in-from-top-2">
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => setFilterExpiringSoon(!filterExpiringSoon)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${filterExpiringSoon ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-gray-50 text-gray-700 border border-gray-100'}`}
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle size={16} />
                      {t('app.filter_expiring_30')}
                    </div>
                    {filterExpiringSoon && <CheckPill />}
                  </button>

                  <div className="relative">
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className={`w-full appearance-none px-3 py-2 rounded-lg text-sm border outline-none ${filterCategory ? 'bg-teal-50 border-teal-200 text-teal-800' : 'bg-gray-50 border-gray-100 text-gray-700'}`}
                    >
                      <option value="">{t('app.all_categories')}</option>
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{t(`categories.${cat}`)}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                  </div>

                  {(filterExpiringSoon || filterCategory) && (
                    <button
                      onClick={() => {
                        setFilterExpiringSoon(false);
                        setFilterCategory('');
                      }}
                      className="text-xs text-center text-gray-400 hover:text-red-500 underline py-1"
                    >
                      {t('app.reset_filters')}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 overflow-y-auto scroll-smooth">
        {isHistoryOpen ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            {/* Stats Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 text-teal-600 mb-1">
                  <BarChart3 size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">{t('app.total_finished')}</span>
                </div>
                <div className="text-2xl font-black text-gray-800">
                  {wasteRecords.filter(r => r.reason === RemovalReason.FINISHED).length}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 text-red-500 mb-1">
                  <AlertCircle size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">{t('app.total_wasted')}</span>
                </div>
                <div className="text-2xl font-black text-gray-800">
                  {wasteRecords.filter(r => r.reason === RemovalReason.WASTED).length}
                </div>
              </div>
            </div>

            {/* History List */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-gray-500 flex items-center gap-2 px-1">
                <Clock size={16} />
                {t('app.waste_history')}
              </h3>
              {wasteRecords.length === 0 ? (
                <div className="text-center py-10 text-gray-400 italic text-sm">
                  {t('app.no_records')}
                </div>
              ) : (
                wasteRecords.map(record => (
                  <div key={record.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800">{record.medicineName}</h4>
                      <div className="flex items-center gap-2 text-[10px] text-gray-400 mt-0.5">
                        <span className="uppercase font-semibold tracking-wide">{t(`categories.${record.category}`)}</span>
                        <span>•</span>
                        <span>{new Date(record.removedAt).toLocaleDateString(i18n.language)}</span>
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${record.reason === RemovalReason.FINISHED ? 'bg-teal-50 text-teal-600' : 'bg-red-50 text-red-600'}`}>
                      {record.reason === RemovalReason.FINISHED ? t('app.reason_finished') : t('app.reason_wasted')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : viewState === ViewState.LIST ? (
          <>
            {medicines.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center p-6 text-gray-400">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Pill size={32} className="opacity-50" />
                </div>
                <p className="text-lg font-medium text-gray-600 mb-2">{t('app.empty_cabinet', { name: selectedHouse.name })}</p>
                <p className="text-sm">{t('app.start_adding')}</p>
              </div>
            ) : filteredMedicines.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                <p className="mb-2">{t('app.no_medicines_found')}</p>
                <button
                  onClick={() => { setFilterCategory(''); setFilterExpiringSoon(false); setSearchQuery(''); }}
                  className="text-teal-600 text-sm font-medium hover:underline"
                >
                  {t('app.remove_filters')}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMedicines.map(medicine => (
                  <MedicineCard
                    key={medicine.id}
                    medicine={medicine}
                    onDelete={handleDelete}
                    onUpdate={handleUpdate}
                    onEdit={handleEdit}
                  />
                ))}
              </div>
            )}
          </>
        ) : (viewState === ViewState.ADD || viewState === ViewState.EDIT) ? (
          <div className="animate-slide-up">
            <AddMedicineForm
              initialData={viewState === ViewState.EDIT ? editingMedicine : scannedData}
              isEditing={viewState === ViewState.EDIT}
              onSave={handleSave}
              onUpdate={handleUpdate}
              onCancel={() => {
                setViewState(ViewState.LIST);
                setScannedData(null);
                setEditingMedicine(null);
              }}
            />
          </div>
        ) : viewState === ViewState.SCAN ? (
          <BarcodeScanner
            onScan={handleBarcodeScan}
            onClose={() => setViewState(ViewState.LIST)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <p className="mb-4">{t('app.view_error')}</p>
            <button
              onClick={() => setViewState(ViewState.LIST)}
              className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
            >
              {t('app.back_to_list')}
            </button>
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      {viewState === ViewState.LIST && !isHistoryOpen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/90 backdrop-blur-md p-2 rounded-full shadow-xl border border-gray-200 z-40">
          <button
            onClick={() => setViewState(ViewState.SCAN)}
            className="flex items-center gap-2 px-5 py-3 bg-teal-600 text-white rounded-full font-semibold shadow-lg hover:bg-teal-700 hover:scale-105 transition-all active:scale-95"
          >
            <ScanBarcode size={20} />
            <span>{t('app.scan')}</span>
          </button>
          <div className="w-px h-8 bg-gray-300"></div>
          <button
            onClick={() => {
              setScannedData(null);
              setEditingMedicine(null);
              setViewState(ViewState.ADD);
            }}
            className="p-3 bg-white text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
            title={t('app.manual_add')}
          >
            <Plus size={24} />
          </button>
        </div>
      )}


      {/* Removal Reason Modal */}
      {isRemovalModalOpen && medicineToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
                <Trash2 size={28} />
              </div>
              <h3 className="text-xl font-bold text-center text-gray-900 mb-1">{t('app.delete_reason_title')}</h3>
              <p className="text-gray-500 text-sm text-center mb-6">{t('app.delete_reason_desc')}</p>

              <div className="space-y-3">
                <button
                  onClick={() => confirmRemoval(RemovalReason.FINISHED)}
                  className="w-full py-4 bg-teal-50 text-teal-700 rounded-xl font-bold hover:bg-teal-100 transition-colors flex items-center justify-center gap-3 border border-teal-100"
                >
                  <CheckPill />
                  {t('app.reason_finished')}
                </button>
                <button
                  onClick={() => confirmRemoval(RemovalReason.WASTED)}
                  className="w-full py-4 bg-red-50 text-red-700 rounded-xl font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-3 border border-red-100"
                >
                  <AlertCircle size={20} />
                  {t('app.reason_wasted')}
                </button>
                <button
                  onClick={() => setIsRemovalModalOpen(false)}
                  className="w-full py-3 text-gray-400 text-sm font-medium hover:text-gray-600"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="py-8 text-center bg-gray-50 mt-auto">
        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">
          {t('common.made_by')} <span className="text-teal-600 font-bold">Appificium</span>
        </p>
      </footer>

      {/* Password Reset Modal */}
      {isResettingPassword && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-300 p-8">
            <div className="flex flex-col items-center mb-6">
              <div className="p-3 bg-teal-100 rounded-xl text-teal-600 mb-4">
                <Lock size={32} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">{t('app.new_password_title')}</h3>
              <p className="text-gray-500 text-sm text-center mt-2">{t('app.new_password_description')}</p>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (newPassword.length < 6) {
                alert(t('app.password_too_short'));
                return;
              }
              setIsResetLoading(true);
              try {
                const { error } = await updatePassword(newPassword);
                if (error) throw error;
                alert(t('app.password_updated'));
                setIsResettingPassword(false);
                setNewPassword('');
              } catch (err: any) {
                alert(err.message || t('app.password_update_error'));
              } finally {
                setIsResetLoading(false);
              }
            }} className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-gray-700 ml-1">{t('common.password')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input
                    type="password"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    autoFocus
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isResetLoading}
                className="w-full py-3 bg-teal-600 text-white rounded-xl font-bold shadow-lg shadow-teal-600/20 hover:bg-teal-700 active:scale-[0.98] transition-all disabled:opacity-70"
              >
                {isResetLoading ? t('app.updating') : t('app.update_password')}
              </button>
              <button
                type="button"
                onClick={() => setIsResettingPassword(false)}
                className="w-full py-2 text-gray-400 text-sm hover:text-gray-600 transition-colors"
              >
                {t('common.cancel')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const CheckPill = () => (
  <div className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center">
    <div className="w-2 h-2 bg-red-600 rounded-full"></div>
  </div>
);

export default App;