export const generateId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();
export const todayWIB = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
export const samarkanEmail = (email: string) => email.replace(/^(.{1,3})[^@]*/, "$1***");
