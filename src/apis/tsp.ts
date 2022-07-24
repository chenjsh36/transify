import * as vscode from 'vscode';

const axios = require('axios').default;

const baseUrl = 'https://seller.shopee.sg';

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
  console.log('reqGetCollectionsAndResouces', collections, resources);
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
