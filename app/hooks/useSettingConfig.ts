import React, { useEffect, useState } from 'react';
import { SettingConfigProps } from '../../src/driveExtensionSettings';
import { ReqGetSettingConfigMessage } from '../../src/types/messageFromWebview';
import { postMessage } from '../api';
interface UseSettingConfigProps {
  gid?: string;
}

export function useSettingConfig({ gid }: UseSettingConfigProps) {
  const [ settingConfig, setSettingConfig] = useState<SettingConfigProps>({
    token: '',
    keyPrefix: '',
    spreadsheetId: '',
  });


  useEffect(() => {
    getSettingConfig();
  }, []);

  const getSettingConfig = async () => {
    let newToken = '';
    let newKeyPrefix = '';
    let newSpreadsheetId = '';
    try {
      const res = await postMessage<ReqGetSettingConfigMessage>({
        type: "MSG_REQ_GET_SETTING_CONFIG"
      });
      if (res.success) {
        newToken = res?.token;
        newKeyPrefix = res?.keyPrefix;
        newSpreadsheetId = res?.spreadsheetId;
      }
    } catch (e) {
      console.error('err:', e);
    }
    setSettingConfig({
      token: newToken,
      keyPrefix: newKeyPrefix,
      spreadsheetId: newSpreadsheetId,
    });
  };

  return {
    settingConfig,
    getSettingConfig
  };
}