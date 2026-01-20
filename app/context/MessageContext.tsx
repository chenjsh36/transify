import React from 'react';
import { WebviewTransifyMap } from '../types/transify';
import { UseTransifyRes } from '../hooks/useTransify';

export const MessagesContext = React.createContext<string[]>([]);

export const CurViewContext = React.createContext<'add' | 'search'>('add');

export const SelectedTextContect = React.createContext<string>('');

export const TransifyMapContext = React.createContext<UseTransifyRes>({
  keyPrefix: '',
  transifyMap: {
    resource: {},
    collection: {},
    utmCollection: {},
  } as WebviewTransifyMap,
  updateTransifyMap: () => {},
  getTransify: () => {},
  getTransifyLoading: false,
  initError: '',
  currentTranslatorConfigPath: '',
  translatorConfigMap: {},
  updateTranslatorConfig: (currentTranslatorConfigPath: string) => {},
  initTransify: () => {},
});
