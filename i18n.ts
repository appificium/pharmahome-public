import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import it from './locales/it.json';
import en from './locales/en.json';
import ru from './locales/ru.json';

// English is the explicit default for new users: the browser language is
// intentionally NOT detected. Only a previously saved choice (localStorage)
// overrides the default, and changeLanguage() persists the new choice there.
i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            it: { translation: it },
            en: { translation: en },
            ru: { translation: ru }
        },
        fallbackLng: 'en',
        supportedLngs: ['en', 'it', 'ru'],
        detection: {
            order: ['localStorage'],
            lookupLocalStorage: 'i18nextLng',
            caches: ['localStorage'],
        },
        interpolation: {
            escapeValue: false
        }
    });

const syncDocumentLanguage = (lng: string) => {
    if (typeof document !== 'undefined') {
        document.documentElement.lang = lng.split('-')[0];
    }
};
syncDocumentLanguage(i18n.language || 'en');
i18n.on('languageChanged', syncDocumentLanguage);

export default i18n;
