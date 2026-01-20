const fs = require('fs');
const path = require('path');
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
  reqGetUtmCollectionTranslations,
  Translation,
} from '../apis/tsp';
import * as utils from '../utils';
import { getKeyPrefixFromSetting, getResourceProjectMap } from '../utils/configuration';

export interface TransifyMap {
  resource: {
    [resource: string]: TransifyKeyMap;
  };
  /**
   * Legacy TSP collections translations.
   */
  collection: {
    [resource: string]: TransifyKeyMap;
  };
  /**
   * UTM collections translations (after migrating to UTM).
   */
  utmCollection: {
    [collectionId: string]: TransifyKeyMap;
  };
}

export interface TranslatorConfig {
  /**
   * Legacy TSP resources/collections config (deprecated after migrating to UTM).
   */
  resources: string[];
  collections: string[];
  lazyResources: string[];
  lazyCollections: string[];

  /**
   * UTM collections config (new format after migrating to UTM).
   * These collection IDs are UTM collection IDs (not legacy TSP collection IDs).
   */
  utmCollections: string[];
  utmLazyCollections: string[];
}

export interface TranslatorConfigMap {
  [path: string]: TranslatorConfig;
}

export class TransifyProvider {
  public inited?: boolean;
  public transifyMap: TransifyMap = {
    resource: {},
    collection: {},
    utmCollection: {},
  };

  public translatorConfigMap: TranslatorConfigMap = {};

  public currentTranslatorConfigPath: string = '';
  public currentTranslatorConfig: TranslatorConfig = {
    resources: [],
    collections: [],
    lazyResources: [],
    lazyCollections: [],
    utmCollections: [],
    utmLazyCollections: [],
  };
  public keyPrefix: string = '';
  public currentLanguage: string = 'en';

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
    this.transifyMap.utmCollection = {};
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
    if (!exist) {
      for (var collectionId in this.transifyMap.utmCollection) {
        const translation = this.transifyMap.utmCollection[collectionId][key];
        if (translation) {
          exist = true;
          targetResourceType = 'utmCollection';
          targetResourceId = collectionId;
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

  public async initTransify(forceUpdate?: boolean, language?: string) {
    let success = true;
    let errorMessage = '';
    this.currentLanguage = language ?? this.currentLanguage;
    // 首次加载或强制更新时，重新读取配置和获取翻译
    if (!this.inited || forceUpdate) {
      this.resetTransifyMap();
      this.keyPrefix = getKeyPrefixFromSetting();
      try {
        await this.getTranslatorConfig();
      } catch (e: any) {
        success = false;
        errorMessage =
          e?.message ||
          `'module.json' does not exist or invalid, please config and reload.`;
      }
      if (success) {
        const res = await this.getCollectionsAndResources({
          translatorConfig: this.currentTranslatorConfig,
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

  public async updateCurrentTranslatorConfig(currentTranslatorConfigPath: string) {
    
    this.resetTransifyMap();
    this.currentTranslatorConfigPath = currentTranslatorConfigPath;
    this.currentTranslatorConfig = this.translatorConfigMap[currentTranslatorConfigPath];

    const res = await this.getCollectionsAndResources({
      translatorConfig: this.currentTranslatorConfig,
    });
    const success = res.success;
    const errorMessage = res.errorMessage;
    return {
      success,
      errorMessage,
    };
  }

  public async getValidTranslatorConfigs(): Promise<
    {
      success: boolean;
      path?: string;
      translatorConfig?: TranslatorConfig;
      underDevelopment?: boolean;
    }[]
  > {
    let moduleJsonUris: vscode.Uri[] = [];

    // 优先读取 mmfModule 里的配置，没有的话再读取 module.json
    try {
      moduleJsonUris = await vscode.workspace.findFiles(
        '**/config/.remote-config.json',
        '**/{node_modules,host}/**',
        100
      );
    } catch (e) {
    }
    
    // 不是 MMF 项目，读取默认的 module.json 配置
    if (!moduleJsonUris.length) {
      try {
        moduleJsonUris = await vscode.workspace.findFiles(
          '**/module.json',
          '**/{node_modules,host}/**',
          100
        );      
      } catch (e) {
  
      }
    }

    let appConfigUris: vscode.Uri[] = [];
    try {
      appConfigUris =await vscode.workspace.findFiles(
        '**/localization/tsp/config.js',
        '**/{node_modules,host}/**',
        10
      );
      // appConfigUris =await vscode.workspace.findFiles(
      //   '**/package.json',
      //   '**/{node_modules,host}/**',
      //   4
      // );
    } catch(e) {

    }

    const validateModuleJsonPromises = moduleJsonUris.map(uri =>
      this.getTranslatorConfigFromJson(uri)
    );
    const validateModuleJsPromises = appConfigUris.map(uri => this.getTranslatorConfigFromJs(uri));
    const validateResults = await Promise.all([
      ...validateModuleJsonPromises,
      ...validateModuleJsPromises,
    ]);
    const validResult = validateResults.filter(result => !!result.success);
    if (!validResult.length) {
      return validResult;
    }

    try {
      const sellerCenterRootUri = await vscode.workspace.findFiles(
        '**/development/development.environment.json',
        '**/{node_modules,host}/**',
        1
      );
      if (sellerCenterRootUri.length) {
        const developmentModules: string[] = await this.getDevelopmentModules(sellerCenterRootUri[0]);
        validResult.forEach(result => {
          const {path} = result;
          const underDevelopment = developmentModules.some(moduleName => {
            return path?.includes(`/${moduleName}/`);
          });
          result.underDevelopment = underDevelopment;
        });
      }
    } catch(e) {
      console.log(e);
    }
    return validResult.sort((a, b) => {
      if (a.underDevelopment) {
        return -1;
      }
      if (b.underDevelopment) {
        return 1;
      }
      return -1;
    });
  }

  public getDevelopmentModules(uri: vscode.Uri): Promise<string[]> {
    return new Promise((resolve) => {
      fs.readFile(uri.path, 'utf-8', (err: any, data: string) => {
        if (err) {
          console.error(err);
          resolve([]);
          return;
        }
        try {
          const { developmentModules = [] } = JSON.parse(data);
      
          resolve(developmentModules);
        } catch (e) {
          console.error(e);
          resolve([]);
        }
      });
    });
  }

  public getTranslatorConfigFromJson(
    uri: vscode.Uri
  ): Promise<{ success: boolean; path?: string; translatorConfig?: TranslatorConfig, underDevelopment?: boolean }> {
    return new Promise((resolve) => {
      fs.readFile(uri.path, 'utf-8', (err: any, data: string) => {
        const errorRes = {
          success: false,
        };
        if (err) {
          resolve(errorRes);
          return;
        }
        try {
          const moduleJson = JSON.parse(data);
          const translator = moduleJson?.translator || moduleJson?.params?.translator;
          if (!translator) {
            resolve(errorRes);
            return;
          }
          const {
            resources = [],
            collections = [],
            lazyResources = [],
            lazyCollections = [],
            utmCollections = [],
            utmLazyCollections = [],
          } = translator;
          const toStringArray = (arr: any[]): string[] =>
            (arr ?? []).map((v: any) => `${v}`.trim()).filter((s: string) => !!s);
          const workspacePath = vscode.workspace.workspaceFolders;
          const relativePath = workspacePath?.length ? path.relative(workspacePath[0].uri.path, uri.path) : uri.path;
          resolve({
            success: true,
            path: relativePath,
            translatorConfig: {
              resources: toStringArray(resources),
              collections: toStringArray(collections),
              lazyCollections: toStringArray(lazyCollections),
              lazyResources: toStringArray(lazyResources),
              utmCollections: toStringArray(utmCollections),
              utmLazyCollections: toStringArray(utmLazyCollections),
            },
          });
        } catch (e) {
          console.error(e);
          resolve(errorRes);
        }
      });
    });
  }

  public getTranslatorConfigFromJs(
    uri: vscode.Uri
  ): Promise<{ success: boolean; path?: string; translatorConfig?: TranslatorConfig; underDevelopment?: boolean }> {
    return new Promise((resolve, reject) => {
      const errorRes = {
        success: false,
      };
      fs.readFile(uri.path, 'utf-8', (err: any, data: string) => {
        const errorRes = {
          success: false,
        };
        if (err) {
          resolve(errorRes);
          return;
        }
        try {
          const resourcesReg = /resources: \[([\s\S]*?)\]/ig;
          const collectionsReg = /collections: \[([\s\S]*?)\]/ig;
          const utmCollectionsReg = /utmCollections: \[([\s\S]*?)\]/ig;
          const utmLazyCollectionsReg = /utmLazyCollections: \[([\s\S]*?)\]/ig;
          const resourcesResult = resourcesReg.exec(data);
          const collectionsResult = collectionsReg.exec(data);
          const utmCollectionsResult = utmCollectionsReg.exec(data);
          const utmLazyCollectionsResult = utmLazyCollectionsReg.exec(data);

          if (!resourcesResult && !collectionsResult && !utmCollectionsResult && !utmLazyCollectionsResult) {
            resolve(errorRes);
            return;
          }

          // const moduleJs = JSON.parse(match[0]);
          const parseArray = (raw?: string): string[] => {
            if (!raw) return [];
            return raw
              .replace(/[\s]+/g, '')
              .split(',')
              .map(s => s.replace(/^['"]|['"]$/g, ''))
              .filter(Boolean);
          };
          const resourcesArr = parseArray(resourcesResult?.[1]);
          const collectionsArr = parseArray(collectionsResult?.[1]);
          const utmCollectionsArr = parseArray(utmCollectionsResult?.[1]);
          const utmLazyCollectionsArr = parseArray(utmLazyCollectionsResult?.[1]);
          resolve({
            success: true,
            path: uri.path,
            translatorConfig: {
              resources: resourcesArr,
              collections: collectionsArr,
              lazyCollections: [],
              lazyResources: [],
              utmCollections: utmCollectionsArr,
              utmLazyCollections: utmLazyCollectionsArr,
            },
          });
        } catch (e) {
          console.error(e);
          resolve(errorRes);
        }
      });
    });
      // try {
      //   const config = require(uri.path);
      //   if (!config?.resources) {
      //     resolve(errorRes);
      //     return;
      //   }
      //   const {
      //     resources = [],
      //     collections = [],
      //     lazyResources = [],
      //     lazyCollections = [],
      //   } = config;
      //   resolve({
      //     success: true,
      //     path: uri.path,
      //     translatorConfig: {
      //       resources,
      //       collections,
      //       lazyCollections,
      //       lazyResources,
      //     },
      //   });
      // } catch (e) {
      //   console.error(e);
      //   resolve(errorRes);
      // }
    // });
  }

  public async getTranslatorConfig() {
    try {
      const validTranslatorConfigs = await this.getValidTranslatorConfigs();
      const translatorConfigMap: TranslatorConfigMap = {};
      if (validTranslatorConfigs.length) {
        validTranslatorConfigs.forEach(config => {
          translatorConfigMap[config.path as string] = config.translatorConfig as TranslatorConfig;
        });
        const { path, translatorConfig } = validTranslatorConfigs[0];
        this.currentTranslatorConfigPath = path as string;
        this.currentTranslatorConfig = translatorConfig as TranslatorConfig;
        this.translatorConfigMap = translatorConfigMap;
        return Promise.resolve();
      }
      // 如果找不到配置文件，尝试使用 resourceProjectMap 作为兜底配置
      const resourceProjectMap = getResourceProjectMap();
      const fallbackResources = Object.keys(resourceProjectMap);
      
      if (fallbackResources.length > 0) {
        // 使用 resourceProjectMap 中的 resource IDs 作为兜底配置
        this.currentTranslatorConfig = {
          resources: fallbackResources,
          collections: [],
          lazyCollections: [],
          lazyResources: [],
          utmCollections: [],
          utmLazyCollections: [],
        };
        this.currentTranslatorConfigPath = 'fallback-from-resourceProjectMap';
        translatorConfigMap[this.currentTranslatorConfigPath] = this.currentTranslatorConfig;
        this.translatorConfigMap = translatorConfigMap;
        console.log(`Using resourceProjectMap as fallback config with ${fallbackResources.length} resources`);
        return Promise.resolve();
      }
      
      // 如果 resourceProjectMap 也为空，返回空配置
      this.currentTranslatorConfig = {
        resources: [],
        collections: [],
        lazyCollections: [],
        lazyResources: [],
        utmCollections: [],
        utmLazyCollections: [],
      };
      this.currentTranslatorConfigPath = '';
      this.translatorConfigMap = translatorConfigMap;
      return Promise.reject();
    } catch (e) {
      console.error(e);
      return Promise.reject();
    }
  }

  public async getCollectionsAndResources({
    translatorConfig,
  }: {
    translatorConfig: TranslatorConfig;
  }) {
    let success = false;
    let errorMessage = '';

    const {
      resources: legacyResources,
      collections: legacyCollections,
      lazyCollections,
      lazyResources,
      utmCollections,
      utmLazyCollections,
    } = translatorConfig;

    const parsedCollections: { [id: string]: TransifyKeyMap } = {};
    const parsedUtmCollections: { [id: string]: TransifyKeyMap } = {};
    const parsedResources: { [id: string]: TransifyKeyMap } = {};

    // 1) Legacy TSP init API (resources + collections)
    if ((legacyResources?.length ?? 0) > 0 || (legacyCollections?.length ?? 0) > 0) {
      const res = await reqGetCollectionsAndResouces({
        language: this.currentLanguage,
        resources: [...legacyResources], // , ...lazyResources],
        collections: [...legacyCollections], // , ...lazyCollections],
      });
      if (res?.status && res?.status >= 200 && res?.status < 300) {
        const { translations } = res?.data as ReqGetCollectionsAndResoucesResponse;

        Object.keys(translations.collection ?? {}).forEach((collectionId: string) => {
          parsedCollections[collectionId] = {};

          const keyMap = translations.collection?.[collectionId] ?? {};
          Object.keys(keyMap).forEach((key: string) => {
            const content = keyMap[key];
            if (typeof content === 'object') {
              parsedCollections[collectionId][key] = (content as any)?.one ?? '';
              return;
            }
            parsedCollections[collectionId][key] = content as any;
          });
        });

        Object.keys(translations.resource ?? {}).forEach((resourceId: string) => {
          parsedResources[resourceId] = {};

          const keyMap = translations.resource?.[resourceId] ?? {};
          Object.keys(keyMap).forEach((key: string) => {
            const content = keyMap[key];
            if (typeof content === 'object') {
              parsedResources[resourceId][key] = (content as any)?.one ?? '';
              return;
            }
            parsedResources[resourceId][key] = content as any;
          });
        });
        success = true;
      } else {
        success = false;
        errorMessage = res?.errorMessage || `Req tsp transify keys failed.`;
      }
    }

    // 2) UTM collections via CDN
    const allUtmCollections = [...(utmCollections ?? []), ...(utmLazyCollections ?? [])].filter(Boolean);
    if (allUtmCollections.length) {
      try {
        const utmResponses = await Promise.all(
          allUtmCollections.map((collectionId: string) =>
            reqGetUtmCollectionTranslations({
              collectionId,
              language: this.currentLanguage,
              environment: 'nonlive',
              cdnPrefix: 'tsp-default',
            })
          )
        );

        utmResponses.forEach((r, idx) => {
          const collectionId = allUtmCollections[idx];
          const keyMap = (r?.data ?? {}) as Translation;
          parsedUtmCollections[collectionId] = parsedUtmCollections[collectionId] ?? {};
          Object.keys(keyMap ?? {}).forEach((key: string) => {
            const content = (keyMap as any)[key];
            if (typeof content === 'object') {
              parsedUtmCollections[collectionId][key] = content?.one ?? '';
              return;
            }
            parsedUtmCollections[collectionId][key] = content;
          });
        });
        success = true;
      } catch (e: any) {
        // Don't fail the whole init if legacy succeeded; still record error.
        if (!success) success = false;
        errorMessage = e?.message || 'Req utm collection translations failed.';
      }
    }

    this.transifyMap.collection = {
      ...this.transifyMap.collection,
      ...parsedCollections,
    };

    this.transifyMap.utmCollection = {
      ...this.transifyMap.utmCollection,
      ...parsedUtmCollections,
    };

    this.transifyMap.resource = {
      ...this.transifyMap.resource,
      ...parsedResources,
    };

    await Promise.all([...(legacyResources ?? []).map(r => this.getTransifyKeys({ resource: r }))]);

    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  public async addTransifyKey({
    transifyKeyMap = {},
    resource = defaultResource,
    isUpdate = false,
  }: {
    transifyKeyMap: TransifyKeyMap;
    resource: string;
    isUpdate?: boolean;
  }) {
    const action = isUpdate ? 'Update' : 'Add';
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
      errorMessage = e?.message || `${action} transify key failed.`;
    }
    utils.showMessage(
      `[${addSuccess ? 'Success' : 'Failed'}] ${action} transify key [${Object.keys(transifyKeyMap)}] .`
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
      const res = await reqGetTransifyKeys({ resource, language: this.currentLanguage });
      if (res?.status && res?.status >= 200 && res?.status < 300) {
        // 请求成功
        this.updateTransifyMap(resource, res?.data ?? {});
        success = true;
      }
    } catch (e: any) {
      errorMessage = e?.message || `Get resource [${resource}] transify keys failed.`;
      vscode.window.showErrorMessage(`Failed to get transify keys from resource [${resource}]: ${errorMessage}`);
    }
    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }
}
