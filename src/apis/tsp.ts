import * as vscode from 'vscode';

const axios = require('axios').default;

const baseUrl = 'https://seller.shopee.sg';
const utmCdnBaseUrl = 'https://deo.shopeemobile.com/shopee/stm-sg-live';
const utmTimestampBaseUrl = 'https://mts.shopee.io';

export interface PluralObject {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other?: string;
}

export interface Translation {
  [index: string]: string | PluralObject;
}

type ResponseData = Translation;

// https://seller.shopee.sg/api/tsp/transify?language=en&collection_id=3
export function reqGetCollection({
  collection = '',
  language = 'en',
}: {
  collection: string;
  language: string;
}) {
  return axios({
    method: 'get',
    url: `${baseUrl}/api/tsp/transify?collection_id=${collection}&language=${language}`,
  });
}

export interface ReqGetCollectionsAndResoucesResponse {
  hashes: {
    resource?: {
      [index: string]: string;
    };
    collection?: {
      [index: string]: string;
    };
  };
  translations: {
    resource?: {
      [index: string]: Translation;
    };
    collection?: {
      [index: string]: Translation;
    };
  };
}
// https://seller.shopee.sg/api/tsp/init?language=en&resources=1;2&collections=3;4
export function reqGetCollectionsAndResouces({
  collections = [],
  resources = [],
  language = 'en',
}: {
  collections: string[];
  resources: string[];
  language: string;
}) {
  let url = `${baseUrl}/api/tsp/nonlive/init?language=${language}`;
  if (resources.length) {
    const resourcesStr = resources.join(';');
    url += `&resources=${resourcesStr}`;
  }
  if (collections.length) {
    const collectionsStr = collections.join(';');
    url += `&collections=${collectionsStr}`;
  }
  return axios({
    method: 'get',
    url,
  });
}

/**
 * Fetch UTM collection translations from CDN.
 *
 * Ref: (transify)(API) TSP API migration
 * CDN pattern:
 * - live:    https://deo.shopeemobile.com/shopee/stm-sg-live/<prefix>/<lang>.col<id>[.<timestamp>].json
 * - nonlive: https://deo.shopeemobile.com/shopee/stm-sg-live/<prefix>/nonlive/<lang>.col<id>[.<timestamp>].json
 */
export function reqGetUtmCollectionTranslations({
  collectionId,
  language = 'en',
  environment = 'nonlive',
  cdnPrefix = 'tsp-default',
  timestamp,
}: {
  collectionId: string;
  language?: string;
  environment?: 'live' | 'nonlive';
  cdnPrefix?: string;
  timestamp?: number | string;
}) {
  const lang = (language || 'en').toLowerCase();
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

/**
 * Fetch latest timestamps for UTM collections.
 *
 * Endpoint: https://mts.shopee.io/api/i18n/timestamps/get_collections
 * Example:
 * https://mts.shopee.io/api/i18n/timestamps/get_collections?collection_tag=seller-center&environment=live&lang_codes=en,id,zh-hans&collection_ids=1138,1203
 */
export function reqGetUtmCollectionTimestamps({
  environment = 'nonlive',
  langCodes,
  collectionTag,
  collectionIds,
}: {
  environment?: 'live' | 'nonlive';
  langCodes?: string[]; // e.g. ['en', 'id', 'zh-hans']
  collectionTag?: string; // e.g. 'seller-center'
  collectionIds?: Array<string | number>; // e.g. [1138, 1203]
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
