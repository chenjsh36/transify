import React, { useState, useEffect, useCallback } from 'react';
import { GetTransifyDoneMessage, ShowTransifyViewMessage } from '../../src/types/messageFromExt';
import { ReqGetTransifyMessage, ReqInitTransify } from '../../src/types/messageFromWebview';
import { TransifyMap } from '../../src/views/sidebar/ReactViewLoader';

export interface UseTransifyRes {
  transifyMap: TransifyMap;
  updateTransifyMap: (value: TransifyMap) => void;
  getTransifyLoading: boolean;
  getTransify: (params: { resources: string[]; collections: string[] }) => void;
}

export default function useTransify(): UseTransifyRes {
  const [transifyMap, setTransifyMap] = useState<TransifyMap>({ resource: {}, collection: {} });
  const [getTransifyLoading, setGetTransifyLoading] = useState<boolean>(false);

  const handleMessagesFromExtension = useCallback((event: MessageEvent<Message>) => {
    console.log('handleMessagesFromExtension', event);
    if (event.data?.type === 'MSG_GET_TRANSIFY_DONE') {
      const { payload } = event.data as GetTransifyDoneMessage;
      const { success, transifyMap } = payload;
      if (success) {
        setTransifyMap(transifyMap || { resource: {}, collection: {} });
      }
      setGetTransifyLoading(false);
    }
  }, []);

  const updateTransifyMap = (value: TransifyMap) => {
    setTransifyMap(value);
  };

  const initTransify = () => {
    setGetTransifyLoading(true);
    vscode.postMessage<ReqInitTransify>({
      type: 'MSG_REQ_INIT_TRANSIFY',
    });
  };

  const getTransify = (params: { resources: string[]; collections: string[] }) => {
    setGetTransifyLoading(true);
    vscode.postMessage<ReqGetTransifyMessage>({
      type: 'MSG_REQ_GET_TRANSIFY',
      payload: params,
    });
  };

  useEffect(() => {
    console.log('get transify key when mounted');
    initTransify();
  }, []);

  useEffect(() => {
    window.addEventListener('message', (event: MessageEvent<Message>) => {
      console.log('message:', event);
      handleMessagesFromExtension(event);
    });

    return () => {
      window.removeEventListener('message', handleMessagesFromExtension);
    };
  }, [handleMessagesFromExtension]);

  return {
    transifyMap,
    updateTransifyMap,
    getTransifyLoading,
    getTransify,
  };
}
