import React, { useEffect } from 'react';
import { MemoryRouter as Router, Switch } from 'react-router-dom';
import { Button, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { routes } from '../routes/config';
import { RouteWithSubRoutes } from '../routes/RouteWithSubRoutes';
import { TransifyMapContext } from '../context/MessageContext';
import { Message } from '../../src/types/messageFromExt';
import { ReqReloadMessage } from '../../src/types/messageFromWebview';
import useTransify from '../hooks/useTransify';
import { listenMessage } from '../api';

export const App = () => {
  const { keyPrefix, transifyMap, updateTransifyMap, getTransifyLoading, getTransify } =
    useTransify();

  useEffect(() => {
    window.addEventListener('message', (event: MessageEvent<Message>) => {
      listenMessage(event);
    });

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
      <Space>
        <Button
          onClick={handleReloadWebview}
          icon={<ReloadOutlined />}
          style={{ marginBottom: '8px' }}
        >
          Reload
        </Button>
      </Space>
      <TransifyMapContext.Provider
        value={{
          keyPrefix,
          transifyMap,
          updateTransifyMap,
          getTransifyLoading,
          getTransify,
        }}
      >
        <Switch>
          {routes.map((route, i) => (
            <RouteWithSubRoutes key={i} {...route} />
          ))}
        </Switch>
      </TransifyMapContext.Provider>
    </Router>
  );
};
