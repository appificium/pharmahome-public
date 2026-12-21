export const calculateDaysDifference = (dateStr: string): number => {
    if (!dateStr) return 0;
    const today = new Date();
    // Reset time to ensure we are comparing dates only if strictly needed, 
    // but the original code included time. Keeping it simple as per original logic for now.
    // Actually, "days remaining" usually implies calendar days.
    // Original: const diffTime = expiry.getTime() - today.getTime();

    const expiry = new Date(dateStr);
    const diffTime = expiry.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const isExpiringSoon = (dateStr: string, thresholdDays: number = 30): boolean => {
    const diffDays = calculateDaysDifference(dateStr);
    return diffDays < thresholdDays;
};

export const formatDate = (dateStr: string): string => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('it-IT', { month: 'short', year: '2-digit' });
};

export const compareDates = (dateA?: string, dateB?: string): number => {
    if (!dateA) return 1;
    if (!dateB) return -1;
    return new Date(dateA).getTime() - new Date(dateB).getTime();
};

// NOTE: validateCredentials function removed for security reasons.
// Password authentication is now handled exclusively by Supabase Auth
// which properly hashes passwords. Never store or compare passwords in plaintext.
