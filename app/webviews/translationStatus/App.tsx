import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Empty, Input, Spin } from 'antd';
import { ReloadOutlined, SearchOutlined, SyncOutlined } from '@ant-design/icons';
import {
  TranslationStatusIncomingMessage,
  TranslationStatusItem,
  TranslationStatusOutgoingMessage,
  TranslationStatusPayload,
} from './types';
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

const matchesKeyword = (item: TranslationStatusItem, keyword: string) => {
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

export const App = () => {
  const [payload, setPayload] = useState<TranslationStatusPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [search, setSearch] = useState('');
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading translation status...');

  useEffect(() => {
    const handleMessage = (event: MessageEvent<TranslationStatusIncomingMessage>) => {
      const message = event.data;
      if (!message?.type) {
        return;
      }

      switch (message.type) {
        case 'loading':
          setPayload(null);
          setLoading(true);
          setErrorMessage('');
          setLoadingMessage(
            message.forceRefresh ? 'Refreshing Google Sheet and remote translations...' : 'Loading translation status...'
          );
          return;
        case 'data':
          setPayload(message.payload);
          setErrorMessage('');
          setLoading(false);
          return;
        case 'error':
          setPayload(null);
          setErrorMessage(message.message);
          setLoading(false);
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

  const postRefresh = (forceRefresh: boolean) => {
    const message: TranslationStatusOutgoingMessage = {
      type: 'refresh',
      forceRefresh,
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

  return (
    <div className="translation-status-page">
      <div className="translation-status-toolbar">
        <Button icon={<ReloadOutlined />} onClick={() => postRefresh(false)} disabled={loading}>
          Refresh Sheet + Cache
        </Button>
        <Button icon={<SyncOutlined />} onClick={() => postRefresh(true)} disabled={loading}>
          Force Refresh Remote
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

      {payload && (
        <div className="translation-status-meta">
          Branch: {payload.branchName} | Jira: {payload.jiraId} | Sheet: {payload.sheetTitle} | Visible Keys: {items.length}
        </div>
      )}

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
        {loading ? (
          <div className="translation-status-empty translation-status-loading">
            <Spin tip={loadingMessage} />
          </div>
        ) : !payload ? (
          <div className="translation-status-empty">
            <Empty description="No translation status data yet" />
          </div>
        ) : items.length === 0 ? (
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
                      <div className="translation-status-pills">
                        {translatedStatuses.length ? (
                          translatedStatuses.map(status => (
                            <span
                              key={`${item.resourceId}:${item.key}:${status.code}`}
                              className="translation-status-pill done"
                              title={status.value}
                            >
                              {status.label}
                            </span>
                          ))
                        ) : (
                          <span className="translation-status-muted">-</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="translation-status-pills">
                        {missingStatuses.length ? (
                          missingStatuses.map(status => (
                            <span
                              key={`${item.resourceId}:${item.key}:${status.code}`}
                              className="translation-status-pill missing"
                            >
                              {status.label}
                            </span>
                          ))
                        ) : (
                          <span className="translation-status-muted">-</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
