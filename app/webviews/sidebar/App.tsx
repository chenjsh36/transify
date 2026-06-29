import React, { useEffect, useState } from 'react';
import { MemoryRouter as Router, Switch } from 'react-router-dom';
import { Button, Alert, Select } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { routes } from './routes/config';
import { RouteWithSubRoutes } from './routes/RouteWithSubRoutes';
import { TransifyMapContext } from './context/MessageContext';
import useTransify from './hooks/useTransify';
import { listenMessage } from './api';
import {
  DEFAULT_LANGUAGE_CODE,
  LanguageCode,
  SORTED_TRANSIFY_LANGUAGES,
} from '../../../src/constants/language';

export const App = () => {
  const { initError, keyPrefix, transifyMap, currentTranslatorConfigPath, translatorConfigMap, updateTransifyMap, getTransifyLoading, getTransify, updateTranslatorConfig, initTransify } =
    useTransify();
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(DEFAULT_LANGUAGE_CODE);

  useEffect(() => {
    window.addEventListener('message', listenMessage);

    return () => {
      window.removeEventListener('message', listenMessage);
    };
  }, []);

  const handleReloadWebview = () => {
    initTransify(selectedLanguage, true);
  };

  const handleLangChange = (lang: LanguageCode) => {
    setSelectedLanguage(lang);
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
            value={selectedLanguage}
            onChange={handleLangChange}
          >
            {
              SORTED_TRANSIFY_LANGUAGES.map(language => {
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
