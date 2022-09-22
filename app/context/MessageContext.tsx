import React from 'react';
import { TransifyMap } from '../../src/transify/transifyProvider';
import { UseTransifyRes } from '../hooks/useTransify';

export const MessagesContext = React.createContext<string[]>([]);

export const CurViewContext = React.createContext<'add' | 'search'>('add');

export const SelectedTextContect = React.createContext<string>('');

export const TransifyMapContext = React.createContext<UseTransifyRes>({
  keyPrefix: '',
  transifyMap: {
    resource: {},
    collection: {},
  },
  updateTransifyMap: () => {},
  getTransify: () => {},
  getTransifyLoading: false,
  initError: '',
  currentTranslatorConfigPath: '',
  translatorConfigMap: {},
  updateTranslatorConfig: (currentTranslatorConfigPath: string) => {},
  initTransify: () => {},
});
