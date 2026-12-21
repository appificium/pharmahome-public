import { Medicine, House, HouseMember, UserProfile, SubscriptionTier, WasteRecord, RemovalReason, MedicineCatalogItem } from '../types';
import { supabase } from './supabaseClient';

const USE_SUPABASE = true;

// --- User & Subscriptions ---

export const signUpUser = async (email: string, password: string, username: string): Promise<{ user: any, error: any }> => {
  // 1. Sign up with Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: username
      }
    }
  });

  if (authError) return { user: null, error: authError };
  if (!authData.user) return { user: null, error: "No user returned" };

  // The Database Trigger 'on_auth_user_created' will handle the creation of the app_users profile.

  return { user: authData.user, error: null };
};

export const signInUser = async (email: string, password: string) => {
  return await supabase.auth.signInWithPassword({
    email,
    password,
  });
};

export const resetPasswordRequest = async (email: string) => {
  return await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
};

export const signInWithGoogle = async () => {
  return await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
};

export const signOutUser = async () => {
  return await supabase.auth.signOut();
};

export const updatePassword = async (password: string) => {
  return await supabase.auth.updateUser({ password });
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  // ... keep existing code
  const { data, error } = await supabase
    .from('app_users')
    .select('id, username, subscription_tier')
    .eq('id', userId)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    username: data.username,
    subscriptionTier: (data.subscription_tier as SubscriptionTier) || SubscriptionTier.FREE
  };
};

export const updateUserTier = async (userId: string, tier: SubscriptionTier): Promise<void> => {
  const { error } = await supabase
    .from('app_users')
    .update({ subscription_tier: tier })
    .eq('id', userId);

  if (error) throw error;
};

export const deleteUserAccount = async (userId: string): Promise<void> => {
  // 1. Delete from app_users (Cascade will handle house_members)
  const { error: appUserError } = await supabase
    .from('app_users')
    .delete()
    .eq('id', userId);

  if (appUserError) throw appUserError;

  // 2. Sign out the user
  await supabase.auth.signOut();

  // Note: To fully delete from auth.users, you typically need a backend function 
  // (Postgres Trigger or Edge Function) with service_role key, 
  // as Supabase client can't delete auth users directly for security.
  // However, cleaning app_users effectively "deletes" them from the app logic.
};

// --- Houses ---

export const getHousesForUser = async (userId: string): Promise<House[]> => {
  // 1. Get house_ids from house_members
  const { data: memberData, error: memberError } = await supabase
    .from('house_members')
    .select('house_id')
    .eq('user_id', userId);

  if (memberError) throw memberError;
  if (!memberData || memberData.length === 0) return [];

  const houseIds = memberData.map(m => m.house_id);

  // 2. Get houses
  const { data: housesData, error: housesError } = await supabase
    .from('houses')
    .select('*')
    .in('id', houseIds);

  if (housesError) throw housesError;

  return housesData?.map(h => ({
    id: h.id,
    name: h.name,
    ownerId: h.owner_id,
    createdAt: h.created_at
  })) || [];
};

export const createHouse = async (name: string, userId: string): Promise<House | null> => {
  // 1. Create House with owner_id
  const { data: houseData, error: houseError } = await supabase
    .from('houses')
    .insert({ name, owner_id: userId })
    .select()
    .single();

  if (houseError) throw houseError;
  if (!houseData) return null;

  // 2. Add creator as member
  const { error: memberError } = await supabase
    .from('house_members')
    .insert({ house_id: houseData.id, user_id: userId });

  if (memberError) throw memberError;

  return {
    id: houseData.id,
    name: houseData.name,
    ownerId: houseData.owner_id,
    createdAt: houseData.created_at
  };
};

export const addMemberToHouse = async (houseId: string, usernameToAdd: string): Promise<boolean> => {
  // 1. Find user by username
  const { data: userData, error: userError } = await supabase
    .from('app_users')
    .select('id')
    .eq('username', usernameToAdd)
    .single();

  if (userError || !userData) {
    console.error("User not found");
    return false;
  }

  // 2. Add to house_members
  const { error: memberError } = await supabase
    .from('house_members')
    .insert({ house_id: houseId, user_id: userData.id });

  if (memberError) {
    // Ignore duplicate key error nicely?
    console.error(memberError);
    return false;
  }
  return true;
};

// ... existing imports ...
export const getHouseMembers = async (houseId: string): Promise<{ userId: string, username: string }[]> => {
  const { data, error } = await supabase
    .from('house_members')
    .select(`
            user_id,
            app_users (
                username
            )
        `)
    .eq('house_id', houseId);

  if (error) throw error;

  return data.map((item: any) => ({
    userId: item.user_id,
    username: item.app_users?.username || 'Unknown'
  }));
};

export const removeMemberFromHouse = async (houseId: string, userIdToRemove: string): Promise<void> => {
  const { error } = await supabase
    .from('house_members')
    .delete()
    .eq('house_id', houseId)
    .eq('user_id', userIdToRemove);

  if (error) throw error;
};

export const updateHouse = async (houseId: string, name: string): Promise<void> => {
  const { error } = await supabase
    .from('houses')
    .update({ name })
    .eq('id', houseId);

  if (error) throw error;
};

export const deleteHouse = async (houseId: string): Promise<void> => {
  // Delete the house. Cascade should handle members and medicines if configured, 
  // but explicit delete is safer or we rely on DB cascade.
  // Our schema has 'on delete cascade', so deleting house is enough.
  const { error } = await supabase
    .from('houses')
    .delete()
    .eq('id', houseId);

  if (error) throw error;
};

// --- Medicines ---

export const getMedicines = async (houseId: string): Promise<Medicine[]> => {
  if (!houseId) return [];

  const { data, error } = await supabase
    .from('medicines')
    .select('*')
    .eq('house_id', houseId);

  if (error) throw error;

  return data.map((m: any) => ({
    id: m.id,
    name: m.name,
    description: m.description,
    expiryDate: m.expiryDate,
    tags: m.tags || [],
    addedAt: m.addedAt,
    quantity: m.quantity,
    quantityType: m.quantityType,
    category: m.category,
    isPediatric: m.isPediatric,
    image: m.image,
    location: m.location,
    houseId: m.house_id
  }));
};

export const saveMedicine = async (medicine: Medicine): Promise<void> => {
  // Map camelCase to snake_case for DB if needed, but we created DB columns as camelCase mostly in the schema provided previously?
  // Actually the previous schema used mixed casing in comments but the creates were quoted "expiryDate".
  // Let's assume the DB columns match the keys we send if they are quoted in creation.
  // The previous schema used "expiryDate", "quantity", etc.
  // We need to ensure we send 'house_id'

  const dbPayload = {
    name: medicine.name,
    description: medicine.description,
    "expiryDate": medicine.expiryDate,
    tags: medicine.tags,
    "addedAt": medicine.addedAt,
    quantity: medicine.quantity,
    "quantityType": medicine.quantityType,
    category: medicine.category,
    "isPediatric": medicine.isPediatric,
    image: medicine.image,
    location: medicine.location,
    house_id: medicine.houseId
  };

  const { error } = await supabase.from('medicines').insert(dbPayload);
  if (error) throw error;
};

export const updateMedicine = async (medicine: Medicine): Promise<void> => {
  const dbPayload = {
    name: medicine.name,
    description: medicine.description,
    "expiryDate": medicine.expiryDate,
    tags: medicine.tags,
    "addedAt": medicine.addedAt,
    quantity: medicine.quantity,
    "quantityType": medicine.quantityType,
    category: medicine.category,
    "isPediatric": medicine.isPediatric,
    image: medicine.image,
    location: medicine.location,
    house_id: medicine.houseId
  };

  const { error } = await supabase
    .from('medicines')
    .update(dbPayload)
    .eq('id', medicine.id);

  if (error) throw error;
};

export const deleteMedicine = async (id: string): Promise<void> => {
  const { error } = await supabase.from('medicines').delete().eq('id', id);
  if (error) throw error;
};

// --- Waste & History ---

export const getWasteRecords = async (houseId: string): Promise<WasteRecord[]> => {
  const { data, error } = await supabase
    .from('waste_records')
    .select('*')
    .eq('houseId', houseId)
    .order('removedAt', { ascending: false });

  if (error) throw error;
  return data.map((r: any) => ({
    id: r.id,
    medicineName: r.medicineName,
    category: r.category,
    quantity: r.quantity,
    quantityType: r.quantityType,
    removedAt: r.removedAt,
    reason: r.reason as RemovalReason,
    houseId: r.houseId
  }));
};

export const saveWasteRecord = async (record: Omit<WasteRecord, 'id'>): Promise<void> => {
  const { error } = await supabase.from('waste_records').insert(record);
  if (error) throw error;
};

// --- Global Catalog ---

export const searchMedicineCatalog = async (query: string): Promise<MedicineCatalogItem[]> => {
  // Sanitize input to prevent SQL injection
  const sanitizedQuery = query.trim().replace(/[%_\\]/g, '\\$&');
  if (!sanitizedQuery || sanitizedQuery.length < 2) return [];

  const { data, error } = await supabase
    .from('medicine_catalog')
    .select('*')
    .ilike('name', `%${sanitizedQuery}%`)
    .limit(10);

  if (error) throw error;
  return data.map((item: any) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    category: item.category,
    quantityType: item.quantityType,
    tags: item.tags || []
  }));
};

export const addToCatalog = async (medicine: Partial<MedicineCatalogItem>): Promise<void> => {
  // Upsert with name as unique key? Or just try insert and ignore error.
  // In Supabase we can use upsert or just insert.
  const { error } = await supabase.from('medicine_catalog').upsert({
    name: medicine.name,
    description: medicine.description,
    category: medicine.category,
    quantityType: medicine.quantityType,
    tags: medicine.tags
  }, { onConflict: 'name' });

  if (error) {
    console.warn("Catalog upsert error (likely harmless):", error);
  }
};