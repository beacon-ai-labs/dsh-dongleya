import en from '../../locale/en.json';
import zh from '../../locale/zh.json';

export const localeNamespace = 'dongleya';

export type MessageKey = keyof typeof zh.messages;
export type Translate = (key: MessageKey, params?: Record<string, unknown>) => string;
export interface TranslatedProps {
  t: Translate;
}

export const dictionaries = {
  zh: zh.messages,
  en: en.messages,
} satisfies Record<string, Record<MessageKey, string>>;
