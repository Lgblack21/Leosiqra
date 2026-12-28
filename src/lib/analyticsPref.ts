const KEY = 'leosiqra:analytics-off';

export const analyticsEnabled = () => {
  try {
    return localStorage.getItem(KEY) !== '1';
  } catch {
    return true;
  }
};

export const setAnalyticsEnabled = (on: boolean) => {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, '1');
  } catch {
  }
};
