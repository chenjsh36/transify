/**
 * 后端存储语言
 */
export type BELanguageCode = 'en' | 'zh-Hans' | 'ms-my' | 'th' | 'zh-Hant' | 'vi' | 'id' | 'pt-br' | 'zh-CN' | 'es-MX' | 'es-CO' | 'es-CL' | 'es-AR' | 'pl' | 'es-ES' | 'fr' | 'hi' | 'en-in';

/**
* 前端展示语言
*/
export type LanguageCode = BELanguageCode | 'en-my' | 'en-ph';

export const LanguageCodeList: LanguageCode[] = ['en', 'en-in', 'en-my', 'en-ph', 'es-AR', 'es-CL', 'es-CO', 'es-ES', 'es-MX', 'fr', 'hi', 'id', 'ms-my', 'pl', 'pt-br', 'th', 'vi', 'zh-CN', 'zh-Hans', 'zh-Hant'];