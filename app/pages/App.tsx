import React, { useEffect } from 'react';
import { MemoryRouter as Router, Switch } from 'react-router-dom';
import { Button, Space, Alert } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { routes } from '../routes/config';
import { RouteWithSubRoutes } from '../routes/RouteWithSubRoutes';
import { TransifyMapContext } from '../context/MessageContext';
import { Message } from '../../src/types/messageFromExt';
import { ReqReloadMessage } from '../../src/types/messageFromWebview';
import useTransify from '../hooks/useTransify';
import { listenMessage } from '../api';

export const App = () => {
  const { initError, keyPrefix, transifyMap, currentTranslatorConfigPath, translatorConfigMap, updateTransifyMap, getTransifyLoading, getTransify, updateTranslatorConfig } =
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

  return (
    <Router initialEntries={['/sidebar/search', '/sidebar/add']}>
      <div id="transify-layout">
        <Button
          onClick={handleReloadWebview}
          icon={<ReloadOutlined />}
          style={{ marginBottom: '8px', width: '120px' }}
        >
          Reload
        </Button>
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
