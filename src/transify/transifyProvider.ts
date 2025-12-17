const fs = require('fs');
const path = require('path');
import * as vscode from 'vscode';
import {
  reqGetTransifyKeys,
  reqAddTransifyKeys,
  TransifyKeyMap,
  defaultResource,
} from '../apis/transify';
import { reqGetCollectionsAndResouces, ReqGetCollectionsAndResoucesResponse } from '../apis/tsp';
import * as utils from '../utils';
import { getKeyPrefixFromSetting, getResourceProjectMap } from '../utils/configuration';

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

export interface TranslatorConfigMap {
  [path: string]: TranslatorConfig;
}

export class TransifyProvider {
  public inited?: boolean;
  public transifyMap: TransifyMap = {
    resource: {},
    collection: {},
  };

  public translatorConfigMap: TranslatorConfigMap = {};

  public currentTranslatorConfigPath: string = '';
  public currentTranslatorConfig: TranslatorConfig = {
    resources: [],
    collections: [],
    lazyResources: [],
    lazyCollections: [],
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
          } = translator;
          const workspacePath = vscode.workspace.workspaceFolders;
          const relativePath = workspacePath?.length ? path.relative(workspacePath[0].uri.path, uri.path) : uri.path;
          resolve({
            success: true,
            path: relativePath,
            translatorConfig: {
              resources,
              collections,
              lazyCollections,
              lazyResources,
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
          const resourcesResult = resourcesReg.exec(data);
          const collectionsResult = collectionsReg.exec(data);

          if (!resourcesResult && !collectionsResult) {
            resolve(errorRes);
            return;
          }

          // const moduleJs = JSON.parse(match[0]);
          const resourcesArr = resourcesResult?.[1].replace(/[\s]+/ig, '')?.split(',').filter(s => !!s) ?? [];
          const collectionsArr = collectionsResult?.[1].replace(/[\s]+/ig, '')?.split(',').filter(s => !!s) ?? [];
          resolve({
            success: true,
            path: uri.path,
            translatorConfig: {
              resources: resourcesArr,
              collections: collectionsArr,
              lazyCollections: [],
              lazyResources: [],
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

    const { resources, collections, lazyCollections, lazyResources } = translatorConfig;
    const res = await reqGetCollectionsAndResouces({
      language: this.currentLanguage,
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
