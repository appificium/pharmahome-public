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

export enum SubscriptionTier {
  FREE = 'FREE',
  PLUS = 'PLUS',
  FAMILY = 'FAMILY'
}

export interface UserProfile {
  id: string;
  username: string;
  subscriptionTier: SubscriptionTier;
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

export interface MedicineCatalogItem {
  id: string;
  name: string;
  description: string;
  category: string;
  quantityType: string;
  tags?: string[];
}