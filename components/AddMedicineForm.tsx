import React, { useState, useEffect, useRef } from 'react';
import { ScanResult, Medicine, CATEGORIES, QUANTITY_TYPES, CatalogMedicine } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { Save, Baby, MapPin, Camera, ImagePlus, X, ScanBarcode, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { searchCatalogMedicines, getCatalogMedicine, getCatalogMedicineByGtin, catalogMedicineName, catalogMedicineDescription, catalogDefinition } from '../services/catalogs';
import { parseBarcode, isValidAic } from '../services/barcode';
import BarcodeScanner from './BarcodeScanner';
import { safeLeafletUrl } from '../services/atc';

interface AddMedicineFormProps {
  initialData?: ScanResult | Medicine | null;
  onSave: (medicine: Medicine) => Promise<void>;
  onUpdate: (medicine: Medicine) => Promise<void>;
  onCancel: () => void;
  isEditing?: boolean;
}

const AddMedicineForm: React.FC<AddMedicineFormProps> = ({ initialData, onSave, onUpdate, onCancel, isEditing = false }) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [quantityType, setQuantityType] = useState(QUANTITY_TYPES[0]);
  const [category, setCategory] = useState(CATEGORIES[CATEGORIES.length - 1]);
  const [isPediatric, setIsPediatric] = useState(false);
  const [location, setLocation] = useState('');
  const [image, setImage] = useState<string | undefined>(undefined);
  const [aic, setAic] = useState('');
  const [gtin, setGtin] = useState('');
  const [lotto, setLotto] = useState('');
  const [codiceAtc, setCodiceAtc] = useState('');
  const [linkFi, setLinkFi] = useState('');
  const [scanOpen, setScanOpen] = useState(false);
  const [scanMessage, setScanMessage] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);
  const [catalogNotice, setCatalogNotice] = useState('');

  const [suggestions, setSuggestions] = useState<CatalogMedicine[]>([]);
  const [catalogId, setCatalogId] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [nationalCode, setNationalCode] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setExpiryDate(initialData.expiryDate || '');
      setDescription(initialData.description || '');
      setTags(Array.isArray(initialData.tags) ? initialData.tags.join(', ') : '');
      setQuantity(initialData.quantity || 1);
      setQuantityType(initialData.quantityType || QUANTITY_TYPES[0]);
      setCategory(initialData.category || CATEGORIES[CATEGORIES.length - 1]);
      setIsPediatric(initialData.isPediatric || false);
      setLocation(initialData.location || '');
      setImage(initialData.image);
      setAic(initialData.aic || '');
      setGtin(initialData.gtin || '');
      setLotto(initialData.lotto || '');
      setCodiceAtc(initialData.codiceAtc || '');
      setLinkFi(initialData.linkFi || '');
      setCatalogId(initialData.catalogId || '');
      setCountryCode(initialData.countryCode || '');
      setNationalCode(initialData.nationalCode || '');
    }
  }, [initialData]);

  // Autocomplete dal catalogo AIFA (denominazione / principio attivo).
  // Se il catalogo non è importato o la tabella non esiste, nessun crash:
  // si mostra un avviso e si continua con l'inserimento manuale.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (name.length >= 2 && !isEditing && showSuggestions) {
        const result = await searchCatalogMedicines(name);
        if (cancelled) return;
        setSuggestions(result.medicines);
        if (!result.catalogAvailable) {
          setCatalogNotice('Cataloghi non disponibili: riesegui supabase/install.sql e importa almeno un catalogo (vedi README), oppure inserisci i dati a mano.');
        } else if (result.catalogEmpty) {
          setCatalogNotice('Nessun catalogo importato: importa AIFA, EMA o USA dal terminale (vedi README), oppure inserisci i dati a mano.');
        } else {
          setCatalogNotice('');
        }
      } else {
        setSuggestions([]);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [name, isEditing, showSuggestions]);

  // Click outside suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result?.toString().split(',')[1];
        setImage(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const applyCatalogMedicine = (item: CatalogMedicine) => {
    setName(catalogMedicineName(item));
    setCatalogId(item.catalogId);
    setCountryCode(item.countryCode);
    setNationalCode(item.nationalCode);
    if (item.catalogId === 'IT-AIFA') setAic(item.nationalCode);
    setCodiceAtc(item.codiceAtc || '');
    setLinkFi(safeLeafletUrl(item.leafletUrl) || item.infoUrl || '');
    setDescription((current) => current.trim() ? current : catalogMedicineDescription(item));
    setShowSuggestions(false);
    setSuggestions([]);
  };

  // Scansione da overlay: instrada per formato.
  // Code 32/AIC -> IT-AIFA; UPC-A/NDC -> US-FDA; DataMatrix GS1 ->
  // scadenza/lotto universali + codice nazionale o GTIN nei cataloghi attivi.
  const handleScan = async (rawText: string) => {
    setScanOpen(false);
    const parsed = parseBarcode(rawText);
    if (parsed.format === 'unknown') {
      setScanMessage({ kind: 'error', text: 'Codice non riconosciuto: riprova con DataMatrix, bollino o codice a barre, oppure compila a mano.' });
      return;
    }
    if (parsed.aic) setAic(parsed.aic);
    if (parsed.gtin) setGtin(parsed.gtin);
    if (parsed.lotto) setLotto(parsed.lotto);
    if (parsed.expiryDate) setExpiryDate(parsed.expiryDate);
    if (parsed.catalogId) setCatalogId(parsed.catalogId);
    if (parsed.nationalCode) setNationalCode(parsed.nationalCode);

    let medicine: CatalogMedicine | null = null;
    if (parsed.catalogId && parsed.nationalCode) {
      medicine = await getCatalogMedicine(parsed.catalogId, parsed.nationalCode);
    }
    if (!medicine && parsed.ndcCandidates?.length) {
      for (const candidate of parsed.ndcCandidates) {
        medicine = await getCatalogMedicine('US-FDA', candidate);
        if (medicine) break;
      }
    }
    if (!medicine && parsed.gtin) {
      medicine = await getCatalogMedicineByGtin(parsed.gtin);
    }
    if (medicine) {
      applyCatalogMedicine(medicine);
      const def = catalogDefinition(medicine.catalogId);
      setScanMessage({ kind: 'info', text: `Farmaco riconosciuto (${def?.countryLabel ?? medicine.countryCode} · ${medicine.catalogId}): controlla i dati e completa quantità e posizione.` });
    } else {
      setScanMessage({
        kind: 'info',
        text: 'Codice letto: ho precompilato codice, lotto e scadenza se presenti. Farmaco non trovato nei cataloghi attivi: cerca il nome qui sopra o compila a mano (per farmaci russi/esteri senza catalogo è normale).',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Input validation
    if (name.length > 200) {
      alert(t('medicine_form.name_too_long') || 'Nome troppo lungo (max 200 caratteri)');
      return;
    }

    if (description.length > 500) {
      alert(t('medicine_form.description_too_long') || 'Descrizione troppo lunga (max 500 caratteri)');
      return;
    }

    if (quantity < 0) {
      alert(t('medicine_form.quantity_negative') || 'La quantità non può essere negativa');
      return;
    }

    const trimmedAic = aic.trim();
    if (trimmedAic && !isValidAic(trimmedAic)) {
      alert(t('medicine_form.aic_invalid'));
      return;
    }

    const trimmedGtin = gtin.trim();
    if (trimmedGtin && !/^\d{13,14}$/.test(trimmedGtin)) {
      alert(t('medicine_form.gtin_invalid'));
      return;
    }

    if (quantity > 10000) {
      alert(t('medicine_form.quantity_too_high') || 'Quantità troppo alta (max 10000)');
      return;
    }

    // Warn if expiry date is in the past
    if (expiryDate && new Date(expiryDate) < new Date()) {
      if (!confirm(t('medicine_form.expiry_past_confirm') || 'La data di scadenza è nel passato. Continuare?')) {
        return;
      }
    }

    // Sanitize text inputs to prevent XSS
    const sanitizeName = name.trim().slice(0, 200);
    const sanitizeDescription = description.trim().slice(0, 500);
    const sanitizeLocation = location.trim().slice(0, 100);

    const medicineData: Medicine = {
      id: isEditing && initialData && 'id' in initialData ? initialData.id : uuidv4(),
      name: sanitizeName,
      expiryDate,
      description: sanitizeDescription,
      tags: tags.split(',').map(t => t.trim()).filter(t => t.length > 0).slice(0, 10),
      addedAt: isEditing && initialData && 'addedAt' in initialData ? initialData.addedAt : Date.now(),
      quantity: Math.max(0, Math.min(10000, quantity)),
      quantityType,
      category,
      isPediatric,
      location: sanitizeLocation,
      image,
      aic: trimmedAic || undefined,
      gtin: trimmedGtin || undefined,
      lotto: lotto.trim().slice(0, 50) || undefined,
      codiceAtc: codiceAtc.trim().slice(0, 10) || undefined,
      linkFi: safeLeafletUrl(linkFi) || linkFi.trim().slice(0, 500) || undefined,
      catalogId: catalogId || undefined,
      countryCode: countryCode || undefined,
      nationalCode: nationalCode.trim().slice(0, 60) || undefined
    };

    if (isEditing) {
      await onUpdate(medicineData);
    } else {
      await onSave(medicineData);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4 text-gray-800">
        {isEditing ? t('medicine_form.edit_title') : (initialData ? t('medicine_form.confirm_title') : t('medicine_form.new_title'))}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Image Preview / Upload Section */}
        <div className="flex justify-center mb-4">
          <div className="relative group">
            <div
              className={`w-32 h-32 rounded-xl border-2 border-dashed flex items-center justify-center overflow-hidden bg-gray-50 ${!image ? 'border-gray-300' : 'border-teal-500'}`}
            >
              {image ? (
                <img src={`data:image/jpeg;base64,${image}`} alt="Anteprima" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center text-gray-400">
                  <ImagePlus size={32} className="mx-auto mb-1" />
                  <span className="text-xs">{t('medicine_form.photo')}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-[-10px] right-[-10px] bg-teal-600 text-white p-2 rounded-full shadow-md hover:bg-teal-700 transition"
              title={t('medicine_form.upload_photo')}
            >
              <Camera size={16} />
            </button>

            {image && (
              <button
                type="button"
                onClick={() => setImage(undefined)}
                className="absolute top-[-8px] left-[-8px] bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition"
                title={t('medicine_form.remove_photo')}
              >
                <X size={14} />
              </button>
            )}

            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setScanOpen(true)}
          className="w-full px-4 py-2.5 border border-teal-600 text-teal-700 rounded-lg font-medium hover:bg-teal-50 transition-colors flex items-center justify-center gap-2"
        >
          <ScanBarcode size={18} />
          {t('medicine_form.scan_code')}
        </button>

        {scanMessage && (
          <p
            role="status"
            className={`text-sm rounded-lg px-3 py-2 border ${
              scanMessage.kind === 'error'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-teal-50 border-teal-200 text-teal-800'
            }`}
          >
            {scanMessage.text}
          </p>
        )}

        <div className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.medicine_name')}</label>
          <input
            type="text"
            required
            autoComplete="off"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            value={name}
            onFocus={() => setShowSuggestions(true)}
            onChange={(e) => {
              setName(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder={t('medicine_form.name_placeholder')}
          />

          {showSuggestions && suggestions.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1"
            >
              {suggestions.map((item) => (
                <button
                  key={`${item.catalogId}-${item.nationalCode}`}
                  type="button"
                  className="w-full text-left px-4 py-3 hover:bg-teal-50 transition-colors border-b border-gray-50 last:border-0"
                  onClick={() => applyCatalogMedicine(item)}
                >
                  <div className="font-bold text-gray-800"><span className="text-[10px] align-middle bg-teal-100 text-teal-800 rounded px-1 py-0.5 mr-1">{item.countryCode}</span>{item.name}</div>
                  {(item.description || item.activeIngredient) && (
                    <div className="text-xs text-gray-500">
                      {[item.description, item.activeIngredient].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  <div className="text-[10px] text-gray-400 uppercase font-semibold">{item.catalogId} · {item.nationalCode}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {catalogNotice && showSuggestions && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{catalogNotice}</p>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Paese di origine</label>
          <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none bg-white text-sm"
            value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
            <option value="">Non specificato</option>
            <option value="IT">Italia</option>
            <option value="EU">Europa (EMA)</option>
            <option value="US">USA</option>
            <option value="RU">Russia</option>
            <option value="XX">Altro paese</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.location')}</label>
          <div className="relative">
            <MapPin size={18} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none text-sm"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('medicine_form.location_placeholder')}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.category')}</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none bg-white text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{t(`categories.${cat}`)}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 cursor-pointer select-none bg-teal-50 px-3 py-2 rounded-lg border border-teal-100 w-full hover:bg-teal-100 transition-colors">
              <input
                type="checkbox"
                checked={isPediatric}
                onChange={(e) => setIsPediatric(e.target.checked)}
                className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500"
              />
              <span className="text-sm font-medium text-teal-800 flex items-center gap-1">
                <Baby size={16} /> {t('medicine_form.pediatric')}
              </span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.quantity')}</label>
            <input
              type="number"
              min="0"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.unit')}</label>
            <select
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none bg-white"
              value={quantityType}
              onChange={(e) => setQuantityType(e.target.value)}
            >
              {QUANTITY_TYPES.map(type => (
                <option key={type} value={type}>{t(`quantity_types.${type}`)}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.expiry_date')}</label>
          <input
            type="date"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.aic')}</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={9}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none text-sm"
              value={aic}
              onChange={(e) => setAic(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder={t('medicine_form.aic_placeholder')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.lotto')}</label>
            <input
              type="text"
              autoComplete="off"
              maxLength={50}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none text-sm"
              value={lotto}
              onChange={(e) => setLotto(e.target.value)}
              placeholder={t('medicine_form.lotto_placeholder')}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.gtin')}</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={14}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none text-sm"
            value={gtin}
            onChange={(e) => setGtin(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder={t('medicine_form.gtin_placeholder')}
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm font-medium text-gray-700">{t('medicine_form.usage_label')}</label>
          </div>
          <textarea
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none h-20 resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('medicine_form.usage_placeholder')}
          />
          {safeLeafletUrl(linkFi) && (
            <a
              href={safeLeafletUrl(linkFi)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-sm font-medium text-teal-700 hover:text-teal-900 underline"
            >
              <FileText size={15} /> {t('medicine_form.leaflet')}
            </a>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('medicine_form.tags_label')}</label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder={t('medicine_form.tags_placeholder')}
          />
        </div>

        <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
          >
            <Save size={18} />
            {isEditing ? t('medicine_form.update') : t('common.save')}
          </button>
        </div>
      </form>

      {scanOpen && (
        <BarcodeScanner onScan={handleScan} onClose={() => setScanOpen(false)} />
      )}
    </div>
  );
};

export default AddMedicineForm;