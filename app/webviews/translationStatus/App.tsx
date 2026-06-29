import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, Empty, Input, Select, Spin } from 'antd';
import { ReloadOutlined, SaveOutlined, SearchOutlined, SettingOutlined, UndoOutlined } from '@ant-design/icons';
import {
  TranslationLanguageStatus,
  TranslationStatusIncomingMessage,
  TranslationStatusOutgoingMessage,
  TranslationStatusPayload,
} from './types';
import { LanguageCode } from '../../../src/constants/language';
import { LanguagePillList } from './components/LanguagePillList';
import './styles.css';

const SUMMARY_CARDS: Array<{
  label: string;
  key: keyof TranslationStatusPayload['summary'];
}> = [
  { label: 'Total Keys', key: 'totalKeys' },
  { label: 'Fully Translated', key: 'fullyTranslatedKeys' },
  { label: 'Partially Translated', key: 'partiallyTranslatedKeys' },
  { label: 'Untranslated', key: 'untranslatedKeys' },
];

const matchesKeyword = (item: TranslationStatusPayload['items'][number], keyword: string) => {
  if (!keyword) {
    return true;
  }

  const haystack = [
    item.key,
    item.resourceId,
    item.content,
    item.dev,
    item.updateTime,
    item.statuses.filter(status => status.translated).map(status => status.label).join(' '),
    item.statuses.filter(status => !status.translated).map(status => status.label).join(' '),
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(keyword);
};

interface PersistedViewState {
  sheetTitleInput?: string;
  selectedLanguageCodes?: LanguageCode[];
  search?: string;
  onlyIncomplete?: boolean;
}

const restoredState = (vscode.getState() || {}) as PersistedViewState;
const hasRestoredControls =
  Object.prototype.hasOwnProperty.call(restoredState, 'sheetTitleInput') ||
  Object.prototype.hasOwnProperty.call(restoredState, 'selectedLanguageCodes');

export const App = () => {
  const [payload, setPayload] = useState<TranslationStatusPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [search, setSearch] = useState(restoredState.search ?? '');
  const [onlyIncomplete, setOnlyIncomplete] = useState(restoredState.onlyIncomplete ?? false);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading translation status...');
  const [sheetTitleInput, setSheetTitleInput] = useState(restoredState.sheetTitleInput ?? '');
  const [selectedLanguageCodes, setSelectedLanguageCodes] = useState<LanguageCode[]>(
    restoredState.selectedLanguageCodes ?? []
  );
  const [controlsHydrated, setControlsHydrated] = useState(hasRestoredControls);

  useEffect(() => {
    vscode.setState({
      sheetTitleInput,
      selectedLanguageCodes,
      search,
      onlyIncomplete,
    } as PersistedViewState);
  }, [sheetTitleInput, selectedLanguageCodes, search, onlyIncomplete]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<TranslationStatusIncomingMessage>) => {
      const message = event.data;
      if (!message?.type) {
        return;
      }

      switch (message.type) {
        case 'loading':
          setLoading(true);
          setErrorMessage('');
          setStatusMessage('');
          setLoadingMessage(message.message);
          return;
        case 'data':
          setPayload(message.payload);
          setErrorMessage('');
          setLoading(false);
          if (!controlsHydrated) {
            setSheetTitleInput(message.payload.sheetTitle);
            setSelectedLanguageCodes(message.payload.selectedLanguageCodes);
            setControlsHydrated(true);
          }
          return;
        case 'error':
          setErrorMessage(message.message);
          setLoading(false);
          return;
        case 'defaultLanguagesSaved':
          setStatusMessage(
            message.languageCodes.length
              ? `Saved ${message.languageCodes.length} default language(s) to workspace settings.`
              : 'Saved default languages: all languages.'
          );
          return;
      }
    };

    window.addEventListener('message', handleMessage);
    const readyMessage: TranslationStatusOutgoingMessage = { type: 'ready' };
    vscode.postMessage(readyMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const availableLanguages = payload?.languages ?? [];
  const effectiveSheetTitle = sheetTitleInput.trim() || payload?.suggestedSheetTitle || payload?.sheetTitle || '';
  const selectedLanguageSummary = selectedLanguageCodes.length
    ? `${selectedLanguageCodes.length} selected`
    : 'All languages';

  const postRefresh = (forceRefresh: boolean) => {
    if (!effectiveSheetTitle) {
      setErrorMessage('Sheet title is required. Please select a project or enter a sheet title.');
      return;
    }

    if (!sheetTitleInput.trim()) {
      setSheetTitleInput(effectiveSheetTitle);
    }

    const message: TranslationStatusOutgoingMessage = {
      type: 'refresh',
      forceRefresh,
      sheetTitle: effectiveSheetTitle,
      languageCodes: selectedLanguageCodes,
    };
    vscode.postMessage(message);
  };

  const handleSaveDefaultLanguages = () => {
    const message: TranslationStatusOutgoingMessage = {
      type: 'saveDefaultLanguages',
      languageCodes: selectedLanguageCodes,
    };
    vscode.postMessage(message);
  };

  const handleOpenDefaultLanguagesSetting = () => {
    const message: TranslationStatusOutgoingMessage = {
      type: 'openDefaultLanguagesSetting',
    };
    vscode.postMessage(message);
  };

  const keyword = search.trim().toLowerCase();
  const items = payload
    ? payload.items.filter(item => {
        if (onlyIncomplete && item.missingCount === 0) {
          return false;
        }
        return matchesKeyword(item, keyword);
      })
    : [];

  const languageOptions = useMemo(
    () =>
      availableLanguages.map(language => ({
        label: language.label,
        value: language.code,
      })),
    [availableLanguages]
  );

  return (
    <div className="translation-status-page">
      <div className="translation-status-toolbar">
        <Button icon={<ReloadOutlined />} onClick={() => postRefresh(true)} disabled={loading}>
          Refresh Latest
        </Button>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search by key / content / resource / language"
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
        <Checkbox checked={onlyIncomplete} onChange={event => setOnlyIncomplete(event.target.checked)}>
          Only incomplete
        </Checkbox>
      </div>

      <div className="translation-status-toolbar translation-status-toolbar-secondary">
        <Input
          value={sheetTitleInput}
          onChange={event => setSheetTitleInput(event.target.value)}
          placeholder={payload?.suggestedSheetTitle || 'Sheet title'}
          className="translation-status-sheet-input"
        />
        <Button
          icon={<UndoOutlined />}
          onClick={() => setSheetTitleInput(payload?.suggestedSheetTitle || '')}
          disabled={!payload?.suggestedSheetTitle || loading}
        >
          Use Current Project
        </Button>
        <Select<LanguageCode[]>
          mode="multiple"
          allowClear
          value={selectedLanguageCodes}
          options={languageOptions}
          placeholder="No language selected means all languages"
          className="translation-status-language-select"
          optionFilterProp="label"
          maxTagCount="responsive"
          onChange={values => setSelectedLanguageCodes(values as LanguageCode[])}
          disabled={loading || !availableLanguages.length}
        />
      </div>

      <div className="translation-status-toolbar translation-status-toolbar-tertiary">
        <span className="translation-status-muted">
          Edit sheet title or languages, then click <strong>Refresh Latest</strong>. Current scope: {selectedLanguageSummary}.
        </span>
        <Button
          icon={<SaveOutlined />}
          size="small"
          onClick={handleSaveDefaultLanguages}
          disabled={loading}
        >
          Set as Default
        </Button>
        <Button
          icon={<SettingOutlined />}
          size="small"
          onClick={handleOpenDefaultLanguagesSetting}
        >
          Open Settings
        </Button>
      </div>

      {payload && (
        <div className="translation-status-meta">
          Branch: {payload.branchName || '-'} | Jira: {payload.jiraId || '-'} | Sheet: {payload.sheetTitle} | Visible Keys: {items.length}
        </div>
      )}

      {statusMessage && <Alert message={statusMessage} type="success" showIcon closable onClose={() => setStatusMessage('')} />}
      {errorMessage && <Alert message={errorMessage} type="error" showIcon />}

      {payload && (
        <div className="translation-status-summary">
          {SUMMARY_CARDS.map(card => (
            <div key={card.key} className="translation-status-card">
              <span className="translation-status-card-label">{card.label}</span>
              <strong className="translation-status-card-value">{payload.summary[card.key]}</strong>
            </div>
          ))}
        </div>
      )}

      <div className="translation-status-content">
        {loading && !payload ? (
          <div className="translation-status-empty translation-status-loading">
            <Spin tip={loadingMessage} />
          </div>
        ) : !payload ? (
          <div className="translation-status-empty">
            <Empty description="No translation status data yet" />
          </div>
        ) : (
          <Spin spinning={loading} tip={loadingMessage}>
            {items.length === 0 ? (
              <div className="translation-status-empty">
                <Empty description="No matching keys" />
              </div>
            ) : (
              <table className="translation-status-table">
                <thead>
                  <tr>
                    <th>Key</th>
                    <th>Resource</th>
                    <th>Content</th>
                    <th>Coverage</th>
                    <th>Translated Languages</th>
                    <th>Missing Languages</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => {
                    const translatedStatuses = item.statuses.filter(status => status.translated);
                    const missingStatuses = item.statuses.filter(status => !status.translated);

                    return (
                      <tr key={`${item.resourceId}:${item.key}`}>
                        <td>
                          <div className="translation-status-key">{item.key}</div>
                          <div className="translation-status-muted">
                            {item.dev || '-'} {item.updateTime || ''}
                          </div>
                        </td>
                        <td>
                          <a
                            className="translation-status-link"
                            href={item.resourceUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {item.resourceId}
                          </a>
                        </td>
                        <td className="translation-status-content-cell">{item.content || '-'}</td>
                        <td>
                          {item.translatedCount} / {item.statuses.length}
                        </td>
                        <td>
                          <LanguagePillList
                            statuses={translatedStatuses as TranslationLanguageStatus[]}
                            variant="done"
                            showValuePopover
                          />
                        </td>
                        <td>
                          <LanguagePillList
                            statuses={missingStatuses as TranslationLanguageStatus[]}
                            variant="missing"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Spin>
        )}
      </div>
    </div>
  );
};
