import React, { useEffect, useState, useCallback } from 'react';
import { MemoryRouter as Router, Switch } from 'react-router-dom';
import { Button, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { routes } from '../routes/config';
import { RouteWithSubRoutes } from '../routes/RouteWithSubRoutes';
import { MessagesContext, TransifyMapContext } from '../context/MessageContext';
import {
  Message,
  AddTransifyDoneMessage,
  GetTransifyDoneMessage,
  ShowTransifyViewMessage,
} from '../../src/types/messageFromExt';
import { ReqReloadMessage } from '../../src/types/messageFromWebview';
import { TransifyMap } from '../../src/views/sidebar/ReactViewLoader';
import useTransify from '../hooks/useTransify';

export const App = () => {
  const [messagesFromExtension, setMessagesFromExtension] = useState<string[]>([]);

  const { transifyMap, updateTransifyMap, getTransifyLoading, getTransify } = useTransify();

  const [selectedText, setSelectedText] = useState<string>('');
  const [addTransifyLoading, setAddTransifyLoading] = useState<boolean>(false);

  const handleMessagesFromExtension = useCallback(
    (event: MessageEvent<Message>) => {
      if (event.data.type === 'MSG_SHOW_TRANSIFY_VIEW') {
        const { payload } = event.data as ShowTransifyViewMessage;
        const { type = 'add', selectedText = '' } = payload;
        if (type === 'add') {
          setSelectedText(selectedText);
        }
      }
      // if (event.data?.type === 'MSG_GET_TRANSIFY_DONE') {
      //   const { payload } = event.data as GetTransifyDoneMessage;
      //   const { success, transifyMap } = payload;
      //   if (success) {
      //     setTransifyMap(transifyMap || {});
      //   }
      //   setGetTransifyLoading(false);
      // }
      if (event.data?.type === 'MSG_ADD_TRANSIFY_DONE') {
        const { payload } = event.data as AddTransifyDoneMessage;
        // const { success } = payload;
        setAddTransifyLoading(false);
      }
      setMessagesFromExtension([...messagesFromExtension, event?.data?.type]);
    },
    [messagesFromExtension]
  );

  useEffect(() => {
    window.addEventListener('message', (event: MessageEvent<Message>) => {
      console.log('message:', event);
      handleMessagesFromExtension(event);
    });

    return () => {
      window.removeEventListener('message', handleMessagesFromExtension);
    };
  }, [handleMessagesFromExtension]);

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
      <MessagesContext.Provider value={messagesFromExtension}>
        <TransifyMapContext.Provider
          value={{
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
      </MessagesContext.Provider>
    </Router>
  );
};
