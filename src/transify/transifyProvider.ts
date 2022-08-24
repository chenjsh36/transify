const fs = require('fs');
import * as vscode from 'vscode';
import {
  reqGetTransifyKeys,
  reqAddTransifyKeys,
  TransifyKeyMap,
  defaultResource,
} from '../apis/transify';
import {
  reqGetCollectionsAndResouces,
  ReqGetCollectionsAndResoucesResponse,
} from '../apis/tsp';
import * as utils from '../utils';
import { getKeyPrefixFromSetting } from '../utils/configuration';

export interface TransifyMap {
  resource: {
    [resource: string]: TransifyKeyMap;
  };
  collection: {
    [resource: string]: TransifyKeyMap;
  };
}

export interface TranslatorConfig {
  resources: string[];
  collections: string[];
  lazyResources: string[];
  lazyCollections: string[];
}

export class TransifyProvider {
  public inited?: boolean;
  public transifyMap: TransifyMap = {
    resource: {},
    collection: {},
  };
  public translatorConfig: TranslatorConfig = {
    resources: [],
    collections: [],
    lazyResources: [],
    lazyCollections: [],
  };
  public keyPrefix: string = '';

  constructor() {
    this.inited = false;
    this.initTransify();
  }

  public updateTransifyMap(resource: string, transifyKeyMap: TransifyKeyMap) {
    this.transifyMap.resource[resource] = transifyKeyMap;
  }

  public resetTransifyMap() {
    this.transifyMap.resource = {};
    this.transifyMap.collection = {};
  }

  public searchByKey(key: string) {
    let targetResourceType: string = 'resource';
    let targetResourceId: string = '';
    let targetTranslation: string = '';
    let exist: boolean = false;
    for (var resourceId in this.transifyMap.resource) {
      const translation = this.transifyMap.resource[resourceId][key];
      if (translation) {
        exist = true;
        targetResourceId = resourceId;
        targetTranslation = translation;
        break;
      }
    }
    if (!exist) {
      for (var resourceId in this.transifyMap.collection) {
        const translation = this.transifyMap.collection[resourceId][key];
        if (translation) {
          exist = true;
          targetResourceType = 'collection';
          targetResourceId = resourceId;
          targetTranslation = translation;
          break;
        }
      }      
    }
    return {
      exist,
      targetResourceType,
      targetResourceId,
      targetTranslation,
    };
  }

  public async initTransify(forceUpdate?: boolean) {
    let success = true;
    let errorMessage = '';
    // 首次加载或强制更新时，重新读取配置和获取翻译
    if (!this.inited || forceUpdate) {
      this.resetTransifyMap();
      this.keyPrefix = getKeyPrefixFromSetting();
      try {
        await this.getTranslatorConfig();
      } catch (e: any) {
        success = false;
        errorMessage = e?.message || `'module.json' does not exist in current project, please config and reload.`;
      }
      if (success) {
        const res = await this.getCollectionsAndResources({
          translatorConfig: this.translatorConfig,
        });
        success = res.success;
        errorMessage = res.errorMessage;
        this.inited = true;
      }
    }

    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  public async getTranslatorConfig() {
    const values = await vscode.workspace.findFiles('module.json', '/node_modules/', 1);
    if (values.length) {
      return new Promise<void>((resolve, reject) => {
        fs.readFile(values[0].path, 'utf-8', (err: any, data: string) => {
          if (err) {
            console.error(err);
            reject();
            return;
          }
          let translator = {
            resources: [],
            collections: [],
            lazyResources: [],
            lazyCollections: [],
          };
          try {
            const moduleJson = JSON.parse(data);
            this.translatorConfig = {
              ...translator,
              ...(moduleJson?.translator ?? {}),
            };
            resolve();
          } catch (e) {
            console.error(e);
            reject();
          }
        });
      });
    }
    return await Promise.reject();
  }

  public async getCollectionsAndResources({
    translatorConfig,
  }: {
    translatorConfig: TranslatorConfig;
  }) {
    let success = false;
    let errorMessage = '';

    const { resources, collections, lazyCollections, lazyResources } = translatorConfig;
    const res = await reqGetCollectionsAndResouces({
      language: 'en',
      resources: [...resources], // , ...lazyResources],
      collections: [...collections], // , ...lazyCollections],
    });
    if (res?.status && res?.status >= 200 && res?.status < 300) {
      // 请求成功
      const { translations } = res?.data as ReqGetCollectionsAndResoucesResponse;
      const collections: { [id: string]: TransifyKeyMap } = {};
      const resources: { [id: string]: TransifyKeyMap } = {};

      Object.keys(translations.collection ?? {}).forEach((collectionId: string) => {
        collections[collectionId] = {};

        const keyMap = translations.collection?.[collectionId] ?? {};
        Object.keys(keyMap).forEach((key: string) => {
          const content = keyMap[key];
          if (typeof content === 'object') {
            collections[collectionId][key] = content?.one ?? '';
            return;
          }
          collections[collectionId][key] = content;
        });
      });

      Object.keys(translations.resource ?? {}).forEach((resourceId: string) => {
        resources[resourceId] = {};

        const keyMap = translations.resource?.[resourceId] ?? {};
        Object.keys(keyMap).forEach((key: string) => {
          const content = keyMap[key];
          if (typeof content === 'object') {
            resources[resourceId][key] = content?.one ?? '';
            return;
          }
          resources[resourceId][key] = content;
        });
      });

      this.transifyMap.collection = {
        ...this.transifyMap.collection,
        ...collections,
      };

      this.transifyMap.resource = {
        ...this.transifyMap.resource,
        ...resources,
      };
      success = true;
    } else {
      success = false;
      errorMessage = res?.errorMessage || `Req tsp transify keys failed.`;
    }

    await Promise.all([...resources.map(r => this.getTransifyKeys({ resource: r }))]);

    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  public async addTransifyKey({
    transifyKeyMap = {},
    resource = defaultResource,
  }: {
    transifyKeyMap: TransifyKeyMap;
    resource: string;
  }) {
    let addSuccess = false;
    let errorMessage = '';
    let res;
    try {
      res = await reqAddTransifyKeys({
        resource,
        transifyKeyMap,
      });
      if (res?.status >= 200 && res?.status < 300) {
        addSuccess = true;
      }
    } catch (e: any) {
      console.error('reqAddTransifyKeys failed', e);
      errorMessage = e?.message || `Add transify key failed.`;
    }
    utils.showMessage(
      `Add transify key [${Object.keys(transifyKeyMap)}] ${addSuccess ? 'success' : 'failed'}.`
    );
    return {
      success: addSuccess,
      errorMessage,
    };
  }

  public async getTransifyKeys({ resource }: { resource: string }) {
    let success = false;
    let errorMessage = '';
    try {
      const res = await reqGetTransifyKeys({ resource });
      if (res?.status && res?.status >= 200 && res?.status < 300) {
        // 请求成功
        this.updateTransifyMap(resource, res?.data ?? {});
        success = true;
      }
    } catch (e: any) {
      errorMessage = e?.message || `Get resource [${resource}] transify keys failed.`;
      vscode.window.showErrorMessage(`Get transify keys failed: ${errorMessage}`);
    }
    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }
}
