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
  reqGetUtmCollectionTranslations,
  Translation,
} from '../apis/utm';
import * as utils from '../utils';
import { getKeyPrefixFromSetting, getResourceProjectMap } from '../utils/configuration';
import { DEFAULT_LANGUAGE_CODE, getLanguageIdByCode, LanguageCode } from '../constants/language';
import { TransifyLocalCache } from './localCache';

export interface TransifyMap {
  resource: {
    [resource: string]: TransifyKeyMap;
  };
  collection: {
    [collectionId: string]: TransifyKeyMap;
  };
}

export interface TranslatorConfig {
  /**
   * Resource IDs loaded from Transify native export API.
   */
  resources: string[];
  lazyResources: string[];

  /**
   * Legacy field still seen in migrated projects.
   * Treat these as UTM collection IDs.
   */
  collections: string[];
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
  public inited = false;
  public transifyMap: TransifyMap = {
    resource: {},
    collection: {},
  };
  private localCache = new TransifyLocalCache();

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
  public currentLanguage: LanguageCode = DEFAULT_LANGUAGE_CODE;

  public updateTransifyMap(resource: string, transifyKeyMap: TransifyKeyMap) {
    this.transifyMap.resource[resource] = transifyKeyMap;
  }

  public resetTransifyMap() {
    this.transifyMap.resource = {};
    this.transifyMap.collection = {};
  }

  private enrichTranslatorConfigWithGlobalResources(
    translatorConfig: TranslatorConfig,
    globalResources: string[]
  ): TranslatorConfig {
    const resources = Array.from(
      new Set([...(translatorConfig.resources ?? []), ...globalResources].filter(Boolean))
    );
    const lazyResources = Array.from(
      new Set((translatorConfig.lazyResources ?? []).filter(resource => !!resource && !resources.includes(resource)))
    );

    return {
      ...translatorConfig,
      resources,
      lazyResources,
    };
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

  private mergeErrorMessages(...messages: Array<string | undefined>) {
    return messages.filter(Boolean).join(' ');
  }

  private normalizeCollectionTranslation(keyMap: Translation): TransifyKeyMap {
    const parsedCollection: TransifyKeyMap = {};
    Object.keys(keyMap ?? {}).forEach((key: string) => {
      const content = (keyMap as any)[key];
      if (typeof content === 'object') {
        parsedCollection[key] = content?.one ?? '';
        return;
      }
      parsedCollection[key] = content;
    });
    return parsedCollection;
  }

  private async fetchRemoteResources(resourceIds: string[], language: LanguageCode = this.currentLanguage): Promise<{
    parsedResources: Record<string, TransifyKeyMap>;
    errorMessage: string;
  }> {
    if (!resourceIds.length) {
      return {
        parsedResources: {},
        errorMessage: '',
      };
    }

    const settled = await Promise.all(
      resourceIds.map(async (resourceId: string) => {
        try {
          const res = await reqGetTransifyKeys({
            resource: resourceId,
            languageId: getLanguageIdByCode(language),
          });
          return { resourceId, res };
        } catch (error: any) {
          return { resourceId, error };
        }
      })
    );

    const parsedResources: Record<string, TransifyKeyMap> = {};
    const errors: string[] = [];

    settled.forEach(({ resourceId, res, error }) => {
      if (res?.status && res.status >= 200 && res.status < 300) {
        parsedResources[resourceId] = res?.data ?? {};
        return;
      }
      errors.push(error?.message || `Get resource [${resourceId}] transify keys failed.`);
    });

    return {
      parsedResources,
      errorMessage: errors.join(' '),
    };
  }

  private async fetchRemoteCollections(collectionIds: string[]): Promise<{
    parsedCollections: Record<string, TransifyKeyMap>;
    errorMessage: string;
  }> {
    if (!collectionIds.length) {
      return {
        parsedCollections: {},
        errorMessage: '',
      };
    }

    const settled = await Promise.all(
      collectionIds.map(async (collectionId: string) => {
        try {
          const res = await reqGetUtmCollectionTranslations({
            collectionId,
            languageCode: this.currentLanguage,
            environment: 'nonlive',
            cdnPrefix: 'tsp-default',
          });
          return { collectionId, res };
        } catch (error: any) {
          return { collectionId, error };
        }
      })
    );

    const parsedCollections: Record<string, TransifyKeyMap> = {};
    const errors: string[] = [];

    settled.forEach(({ collectionId, res, error }) => {
      if (res?.status && res.status >= 200 && res.status < 300) {
        parsedCollections[collectionId] = this.normalizeCollectionTranslation(
          (res?.data ?? {}) as Translation
        );
        return;
      }
      errors.push(`Get collection [${collectionId}] translations failed: ${error?.message}`);
    });

    return {
      parsedCollections,
      errorMessage: errors.join('. '),
    };
  }

  private async loadResourcesWithCache(
    resourceIds: string[],
    forceRefresh = false,
    language: LanguageCode = this.currentLanguage,
    writeCache = true
  ): Promise<{ parsedResources: Record<string, TransifyKeyMap>; success: boolean; errorMessage: string }> {
    const parsedResources: Record<string, TransifyKeyMap> = {};
    let fetchIds = [...resourceIds];

    if (!forceRefresh && resourceIds.length) {
      const cachedResources = await this.localCache.readResourceCaches(
        resourceIds,
        language,
        writeCache
      );
      fetchIds = [];
      resourceIds.forEach(resourceId => {
        const cached = cachedResources[resourceId];
        if (cached?.data) {
          parsedResources[resourceId] = cached.data;
        }
        if (!cached || cached.status !== 'fresh') {
          fetchIds.push(resourceId);
        }
      });
    }

    let errorMessage = '';
    if (fetchIds.length) {
      const remoteResult = await this.fetchRemoteResources(fetchIds, language);
      if (Object.keys(remoteResult.parsedResources).length) {
        Object.assign(parsedResources, remoteResult.parsedResources);
        if (writeCache) {
          await this.localCache.writeResourceCaches(language, remoteResult.parsedResources);
        }
      }
      errorMessage = remoteResult.errorMessage;
    }

    return {
      parsedResources,
      success: resourceIds.length === 0 || Object.keys(parsedResources).length > 0,
      errorMessage,
    };
  }

  private async loadCollectionsWithCache(
    collectionIds: string[],
    forceRefresh = false,
    writeCache = true
  ): Promise<{ parsedCollections: Record<string, TransifyKeyMap>; success: boolean; errorMessage: string }> {
    const parsedCollections: Record<string, TransifyKeyMap> = {};
    let fetchIds = [...collectionIds];

    if (!forceRefresh && collectionIds.length) {
      const cachedCollections = await this.localCache.readCollectionCaches(
        collectionIds,
        this.currentLanguage,
        writeCache
      );
      fetchIds = [];
      collectionIds.forEach(collectionId => {
        const cached = cachedCollections[collectionId];
        if (cached?.data) {
          parsedCollections[collectionId] = cached.data;
        }
        if (!cached || cached.status !== 'fresh') {
          fetchIds.push(collectionId);
        }
      });
    }

    let errorMessage = '';
    if (fetchIds.length) {
      const remoteResult = await this.fetchRemoteCollections(fetchIds);
      if (Object.keys(remoteResult.parsedCollections).length) {
        Object.assign(parsedCollections, remoteResult.parsedCollections);
        if (writeCache) {
          await this.localCache.writeCollectionCaches(this.currentLanguage, remoteResult.parsedCollections);
        }
      }
      errorMessage = remoteResult.errorMessage;
    }

    return {
      parsedCollections,
      success: collectionIds.length === 0 || Object.keys(parsedCollections).length > 0,
      errorMessage,
    };
  }

  public initTransifyForStartup() {
    return this.initTransify(false, undefined, false, { writeCache: false });
  }

  public async initTransify(
    forceUpdate?: boolean,
    language?: string,
    forceRefresh?: boolean,
    { writeCache = true }: { writeCache?: boolean } = {}
  ) {
    let success = true;
    let errorMessage = '';
    this.currentLanguage = (language as LanguageCode) ?? this.currentLanguage;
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
          forceRefresh,
          writeCache,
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

  public async updateCurrentTranslatorConfig(currentTranslatorConfigPath: string, forceRefresh?: boolean) {
    this.resetTransifyMap();
    this.currentTranslatorConfigPath = currentTranslatorConfigPath;
    this.currentTranslatorConfig = this.translatorConfigMap[currentTranslatorConfigPath];

    const res = await this.getCollectionsAndResources({
      translatorConfig: this.currentTranslatorConfig,
      forceRefresh,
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
          const workspacePath = vscode.workspace.workspaceFolders;
          const relativePath = workspacePath?.length
            ? path.relative(workspacePath[0].uri.path, uri.path)
            : uri.path;
          resolve({
            success: true,
            path: relativePath,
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
      const globalResources = Object.keys(getResourceProjectMap());
      if (validTranslatorConfigs.length) {
        validTranslatorConfigs.forEach(config => {
          translatorConfigMap[config.path as string] = this.enrichTranslatorConfigWithGlobalResources(
            config.translatorConfig as TranslatorConfig,
            globalResources
          );
        });
        const { path, translatorConfig } = validTranslatorConfigs[0];
        this.currentTranslatorConfigPath = path as string;
        this.currentTranslatorConfig = this.enrichTranslatorConfigWithGlobalResources(
          translatorConfig as TranslatorConfig,
          globalResources
        );
        this.translatorConfigMap = translatorConfigMap;
        return Promise.resolve();
      }
      // 如果找不到配置文件，尝试使用 resourceProjectMap 作为兜底配置
      const fallbackResources = globalResources;
      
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
    forceRefresh = false,
    writeCache = true,
  }: {
    translatorConfig: TranslatorConfig;
    forceRefresh?: boolean;
    writeCache?: boolean;
  }) {
    let success = false;

    const {
      resources,
      collections,
      lazyCollections,
      lazyResources,
      utmCollections,
      utmLazyCollections,
    } = translatorConfig;

    const allResources = Array.from(
      new Set([...(resources ?? []), ...(lazyResources ?? [])].filter(Boolean))
    );
    const allUtmCollections = Array.from(
      new Set([
      ...(collections ?? []),
      ...(lazyCollections ?? []),
      ...(utmCollections ?? []),
      ...(utmLazyCollections ?? []),
      ].filter(Boolean))
    );

    const resourceResult = await this.loadResourcesWithCache(
      allResources,
      forceRefresh,
      this.currentLanguage,
      writeCache
    );
    const collectionResult = await this.loadCollectionsWithCache(
      allUtmCollections,
      forceRefresh,
      writeCache
    );

    this.transifyMap.collection = {
      ...this.transifyMap.collection,
      ...collectionResult.parsedCollections,
    };

    this.transifyMap.resource = {
      ...this.transifyMap.resource,
      ...resourceResult.parsedResources,
    };

    success =
      (!allResources.length && !allUtmCollections.length) ||
      resourceResult.success ||
      collectionResult.success;

    const combinedErrorMessage = this.mergeErrorMessages(
      resourceResult.errorMessage,
      collectionResult.errorMessage
    );
    if (success && combinedErrorMessage) {
      vscode.window.showWarningMessage(combinedErrorMessage);
    }

    return {
      success,
      errorMessage: combinedErrorMessage,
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

    if (addSuccess) {
      const refreshResult = await this.getTransifyKeys({
        resource,
        forceRefresh: true,
      });
      if (!refreshResult.success && refreshResult.errorMessage) {
        errorMessage = this.mergeErrorMessages(
          errorMessage,
          `Remote refresh failed after ${action.toLowerCase()}: ${refreshResult.errorMessage}`
        );
        vscode.window.showWarningMessage(errorMessage);
      }
    }

    return {
      success: addSuccess,
      errorMessage,
    };
  }

  public async getTransifyKeys({ resource, forceRefresh = false }: { resource: string; forceRefresh?: boolean }) {
    const result = await this.loadResourcesWithCache([resource], forceRefresh, this.currentLanguage);
    if (result.parsedResources[resource]) {
      this.updateTransifyMap(resource, result.parsedResources[resource]);
    }
    if (!result.success && result.errorMessage) {
      vscode.window.showErrorMessage(
        `Failed to get transify keys from resource [${resource}]: ${result.errorMessage}`
      );
    } else if (result.errorMessage) {
      vscode.window.showWarningMessage(result.errorMessage);
    }
    return {
      success: result.success,
      errorMessage: result.errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  public async getResourceTranslationsByLanguage({
    resourceIds,
    language,
    forceRefresh = false,
  }: {
    resourceIds: string[];
    language: LanguageCode;
    forceRefresh?: boolean;
  }) {
    return this.loadResourcesWithCache(resourceIds, forceRefresh, language);
  }
}
