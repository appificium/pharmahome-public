export interface Medicine {
  id: string;
  name: string;
  description: string; // Cosa cura?
  expiryDate: string; // YYYY-MM-DD
  tags: string[]; // e.g. "Dolore", "Febbre"
  addedAt: number;
  quantity: number;
  quantityType: string; // e.g. "compresse", "bustine", "ml"
  category: string; // e.g. "Antinfiammatorio", "Antibiotico"
  isPediatric: boolean;
  image?: string; // Base64 image string
  location?: string; // e.g. "Armadietto Bagno", "Scatola 1"
  houseId?: string; // ID of the house this medicine belongs to
  aic?: string; // Codice AIC a 9 cifre (stringa: zero iniziale significativo)
  gtin?: string; // GTIN da DataMatrix (14 cifre) o EAN-13 retail (13 cifre)
  lotto?: string; // Lotto di produzione (AI 10 del DataMatrix o manuale)
  codiceAtc?: string; // Codice ATC dal catalogo
  linkFi?: string; // Link foglietto/scheda ufficiale
  catalogId?: string; // Catalogo di origine, es. IT-AIFA, EU-EMA, US-FDA
  countryCode?: string; // Paese di origine ISO 3166-1 alpha-2 (EU per EMA)
  nationalCode?: string; // Codice nazionale nel catalogo (AIC, NDC, ...)
}

/**
 * Confezione dal catalogo ufficiale AIFA (tabella aifa_medicines, importata
 * con scripts/import-aifa.mjs). Dati AIFA, licenza CC BY 4.0.
 */
export interface AifaMedicine {
  aic: string;
  denominazione: string;
  descrizione?: string; // es. "500 MG COMPRESSE - 20 COMPRESSE"
  forma?: string;
  principioAttivo?: string;
  titolare?: string;
  codiceAtc?: string;
  fornitura?: string;
  linkFi?: string;
  linkRcp?: string;
  stato?: string;
  updatedAt?: string;
}

export interface House {
  id: string;
  name: string;
  ownerId?: string;
  createdAt: number;
}

export interface HouseMember {
  id: string;
  houseId: string;
  userId: string;
}

export interface HouseMemberDetail {
  userId: string;
  username: string;
  joinedAt?: string;
}

export interface UserProfile {
  id: string;
  username: string;
}

export type ScanResult = Omit<Medicine, 'id' | 'addedAt'>;

export enum ViewState {
  LIST = 'LIST',
  ADD = 'ADD',
  EDIT = 'EDIT',
  SCAN = 'SCAN'
}

export enum SortOption {
  NAME = 'NAME',
  EXPIRY = 'EXPIRY',
  ADDED = 'ADDED',
  QUANTITY = 'QUANTITY'
}

export const CATEGORIES = [
  "Antidolorifici/Antipiretici",
  "Antinfiammatori",
  "Antibiotici",
  "Gastrointestinali",
  "Respiratorio (Tosse/Raffreddore)",
  "Vitamine/Integratori",
  "Antistaminici",
  "Primo Soccorso",
  "Altro"
];

export const QUANTITY_TYPES = [
  "compresse",
  "capsule",
  "bustine",
  "fiale",
  "ml (sciroppo/gocce)",
  "applicazioni (crema/spray)",
  "cerotti",
  "supposte",
  "pezzi"
];

export enum RemovalReason {
  FINISHED = 'FINISHED',
  WASTED = 'WASTED'
}

export interface WasteRecord {
  id: string;
  medicineName: string;
  category: string;
  quantity: number;
  quantityType: string;
  removedAt: number;
  reason: RemovalReason;
  houseId: string;
}


/** Voce generica di un catalogo farmaci nazionale/regionale. */
export interface CatalogMedicine {
  catalogId: string;
  countryCode: string;
  nationalCode: string;
  name: string;
  description?: string;
  form?: string;
  activeIngredient?: string;
  holder?: string;
  codiceAtc?: string;
  supply?: string;
  leafletUrl?: string;
  infoUrl?: string;
  status?: string;
  gtin?: string;
  updatedAt?: string;
}

export interface InstalledCatalog {
  catalogId: string;
  countryCode: string;
  name: string;
  sourceUrl?: string;
  license?: string;
  rowCount?: number;
  importedAt?: string;
}
