'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import messagesEn from '@/messages/en.json';
import messagesFr from '@/messages/fr.json';

type Messages = Record<string, unknown>;

interface LocaleContextValue {
  locale: string;
  messages: Messages | null;
  setLocale: (locale: string) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

let cachedMessages: Messages | null = null;
let cachedLocale: string | null = null;

const MESSAGES_BY_LOCALE: Record<string, Messages> = {
  fr: messagesFr,
  en: messagesEn,
};

async function loadMessages(locale: string): Promise<Messages> {
  if (cachedMessages && cachedLocale === locale) return cachedMessages;
  cachedMessages = MESSAGES_BY_LOCALE[locale] ?? messagesFr;
  cachedLocale = MESSAGES_BY_LOCALE[locale] ? locale : 'fr';
  return cachedMessages;
}

const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE || 'fr';

function localeReducer(_state: string, nextLocale: string) {
  return nextLocale;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, dispatchLocale] = useReducer(localeReducer, DEFAULT_LOCALE);

  useEffect(() => {
    const saved = localStorage.getItem('admin_locale');
    if (saved) {
      dispatchLocale(saved);
    }
  }, []);
  const [messages, setMessages] = useState<Messages | null>(null);

  useEffect(() => {
    let active = true;
    void loadMessages(locale).then((loadedMessages) => {
      if (active) {
        setMessages(loadedMessages);
      }
    });
    // Sync <html lang> attribute with current locale
    document.documentElement.lang = locale;
    return () => {
      active = false;
    };
  }, [locale]);

  const setLocale = useCallback((newLocale: string) => {
    localStorage.setItem('admin_locale', newLocale);
    cachedMessages = null;
    dispatchLocale(newLocale);
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, messages, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocaleContext(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocaleContext must be used within LocaleProvider');
  return ctx;
}
