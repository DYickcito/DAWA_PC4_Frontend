// Helper para obtener y establecer cookies en el cliente

export const getCookie = (name) => {
  if (typeof window === 'undefined') return '';
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return '';
};

export const setCookie = (name, value, days = 1) => {
  if (typeof window === 'undefined') return;
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = `; expires=${date.toUTCString()}`;
  // Cookie accesible desde JS para que el cliente la use, pero segura
  document.cookie = `${name}=${value || ""}${expires}; path=/; SameSite=Lax`;
};

export const removeCookie = (name) => {
  if (typeof window === 'undefined') return;
  document.cookie = `${name}=; Max-Age=-99999999; path=/; SameSite=Lax; expires=Thu, 01 Jan 1970 00:00:00 UTC`;
};
