import React, { useEffect } from 'react';
import { MemoryRouter as Router, Switch } from 'react-router-dom';
import { Button, Space, Alert, Select } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { routes } from '../routes/config';
import { RouteWithSubRoutes } from '../routes/RouteWithSubRoutes';
import { TransifyMapContext } from '../context/MessageContext';
import { Message } from '../../src/types/messageFromExt';
import { ReqReloadMessage } from '../../src/types/messageFromWebview';
import useTransify from '../hooks/useTransify';
import { listenMessage } from '../api';
import {
  DEFAULT_LANGUAGE_CODE,
  LanguageCode,
  TRANSIFY_LANGUAGES,
} from '../../src/constants/language';

export const App = () => {
  const { initError, keyPrefix, transifyMap, currentTranslatorConfigPath, translatorConfigMap, updateTransifyMap, getTransifyLoading, getTransify, updateTranslatorConfig, initTransify } =
    useTransify();

  useEffect(() => {
    window.addEventListener('message', listenMessage);

    return () => {
      window.removeEventListener('message', listenMessage);
    };
  }, []);

  const handleReloadWebview = () => {
    vscode.postMessage<ReqReloadMessage>({
      type: 'MSG_REQ_RELOAD',
    });
  };

  const handleLangChange = (lang: LanguageCode) => {
    initTransify(lang);
  };

  return (
    <Router initialEntries={['/sidebar/search', '/sidebar/add']}>
      <div id="transify-layout">
        <div
        style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}
        >
         <Button
            onClick={handleReloadWebview}
            icon={<ReloadOutlined />}
            style={{ width: '100px' }}
          >
            Reload
          </Button>
          <Select
            style={{ flex: 1 }}
            defaultValue={DEFAULT_LANGUAGE_CODE}
            onChange={handleLangChange}
          >
            {
              TRANSIFY_LANGUAGES.map(language => {
                return (
                  <Select.Option value={language.code} key={language.code}>
                    {language.label}
                  </Select.Option>
                );
              })
            }
          </Select>
        </div>
        {initError && <Alert message={initError} type="warning" style={{ marginBottom: '8px' }} showIcon />}
        <TransifyMapContext.Provider
          value={{
            currentTranslatorConfigPath,
            translatorConfigMap,
            initError,
            keyPrefix,
            transifyMap,
            updateTransifyMap,
            getTransifyLoading,
            getTransify,
            updateTranslatorConfig,
            initTransify,
          }}
        >
          <Switch>
            {routes.map((route, i) => (
              <RouteWithSubRoutes key={i} {...route} />
            ))}
          </Switch>
        </TransifyMapContext.Provider>
      </div>
    </Router>
  );
};
