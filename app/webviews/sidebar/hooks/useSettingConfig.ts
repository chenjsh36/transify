import React, { useEffect, useState } from 'react';
import { SettingConfigProps } from '../../../../src/driveExtensionSettings';
import { ReqGetSettingConfigMessage } from '../../../../src/types/messageFromWebview';
import { postMessage } from '../api';
interface UseSettingConfigProps {
  gid?: string;
}

export function useSettingConfig({ gid }: UseSettingConfigProps) {
  const [ settingConfig, setSettingConfig] = useState<SettingConfigProps>({
    token: '',
    keyPrefix: '',
    spreadsheetId: '',
    resourceProjectMap: {},
    enableLocalCache: false,
    cacheTtlHours: 24,
    translationStatusDefaultLanguageCodes: [],
  });


  useEffect(() => {
    getSettingConfig();
  }, []);

  const getSettingConfig = async () => {
    let newToken = '';
    let newKeyPrefix = '';
    let newSpreadsheetId = '';
    let newResourceProjectMap: Record<string, string> = {};
    let newEnableLocalCache = false;
    let newCacheTtlHours = 24;
    let newTranslationStatusDefaultLanguageCodes: string[] = [];
    try {
      const res = await postMessage<ReqGetSettingConfigMessage>({
        type: "MSG_REQ_GET_SETTING_CONFIG"
      });
      if (res.success) {
        newToken = res?.token;
        newKeyPrefix = res?.keyPrefix;
        newSpreadsheetId = res?.spreadsheetId;
        newResourceProjectMap = res?.resourceProjectMap || {};
        newEnableLocalCache = res?.enableLocalCache ?? false;
        newCacheTtlHours = res?.cacheTtlHours ?? 24;
        newTranslationStatusDefaultLanguageCodes = res?.translationStatusDefaultLanguageCodes || [];
      }
    } catch (e) {
      console.error('err:', e);
    }
    setSettingConfig({
      token: newToken,
      keyPrefix: newKeyPrefix,
      spreadsheetId: newSpreadsheetId,
      resourceProjectMap: newResourceProjectMap,
      enableLocalCache: newEnableLocalCache,
      cacheTtlHours: newCacheTtlHours,
      translationStatusDefaultLanguageCodes: newTranslationStatusDefaultLanguageCodes,
    });
  };

  return {
    settingConfig,
    getSettingConfig
  };
}
