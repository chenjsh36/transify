import { Translation } from './i18nTypes';

const axios = require('axios').default;

const utmCdnBaseUrl = 'https://deo.shopeemobile.com/shopee/stm-sg-live';
const utmTimestampBaseUrl = 'https://mts.shopee.io';

/**
 * Fetch UTM collection translations from CDN.
 */
export function reqGetUtmCollectionTranslations({
  collectionId,
  languageCode = 'en',
  environment = 'nonlive',
  cdnPrefix = 'tsp-default',
  timestamp,
}: {
  collectionId: string;
  languageCode?: string;
  environment?: 'live' | 'nonlive';
  cdnPrefix?: string;
  timestamp?: number | string;
}) {
  // 对于 utm collection 来说并不存在 default lang 场景，因此当判断是 default 时需要给个默认的 lang en
  // 拼接 url 详见：https://confluence.shopee.io/display/SPCFE/UTM+Compatible+SDKs
  const lang = (languageCode || 'en').toLowerCase() === 'def' ? 'en' : (languageCode || 'en').toLowerCase();
  const tsPart = timestamp !== undefined && timestamp !== null && `${timestamp}`.length
    ? `.${timestamp}`
    : '';
  const envPart = environment === 'nonlive' ? '/nonlive' : '';
  const url = `${utmCdnBaseUrl}/${cdnPrefix}${envPart}/${lang}.col${collectionId}${tsPart}.json`;
  return axios({
    method: 'get',
    url,
  });
}

export interface ReqGetUtmCollectionTimestampsResponse {
  error: number;
  error_msg?: string;
  data?: Record<
    string,
    {
      timestamps?: Array<{
        id: string;
        timestamp: number;
      }>;
    }
  >;
}

export function reqGetUtmCollectionTimestamps({
  environment = 'nonlive',
  langCodes,
  collectionTag,
  collectionIds,
}: {
  environment?: 'live' | 'nonlive';
  langCodes?: string[];
  collectionTag?: string;
  collectionIds?: Array<string | number>;
}) {
  const params = new URLSearchParams();
  if (environment) params.set('environment', environment);
  if (langCodes?.length) params.set('lang_codes', langCodes.join(','));
  if (collectionTag) params.set('collection_tag', collectionTag);
  if (collectionIds?.length) params.set('collection_ids', collectionIds.join(','));

  const query = params.toString();
  const url = `${utmTimestampBaseUrl}/api/i18n/timestamps/get_collections${query ? `?${query}` : ''}`;
  return axios({
    method: 'get',
    url,
  });
}

export type { Translation };
