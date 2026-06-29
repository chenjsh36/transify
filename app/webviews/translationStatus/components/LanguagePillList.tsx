import React, { useState } from 'react';
import { Button, Popover } from 'antd';
import { TranslationLanguageStatus } from '../types';

const DEFAULT_COLLAPSED_COUNT = 5;

export const LanguagePillList = ({
  statuses,
  variant,
  showValuePopover = false,
}: {
  statuses: TranslationLanguageStatus[];
  variant: 'done' | 'missing';
  showValuePopover?: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!statuses.length) {
    return <span className="translation-status-muted">-</span>;
  }

  const visibleStatuses = expanded ? statuses : statuses.slice(0, DEFAULT_COLLAPSED_COUNT);
  const extraCount = statuses.length - visibleStatuses.length;

  return (
    <div className="translation-status-pills">
      {visibleStatuses.map(status => {
        const pill = (
          <span
            key={status.code}
            className={`translation-status-pill ${variant}`}
          >
            {status.label}
          </span>
        );

        if (!showValuePopover) {
          return pill;
        }

        return (
          <Popover
            key={status.code}
            trigger="click"
            content={<div className="translation-status-popover">{status.value || '-'}</div>}
          >
            {pill}
          </Popover>
        );
      })}
      {extraCount > 0 ? (
        <Button
          type="link"
          size="small"
          className="translation-status-pill-toggle"
          onClick={() => setExpanded(true)}
        >
          +{extraCount}
        </Button>
      ) : null}
      {expanded && statuses.length > DEFAULT_COLLAPSED_COUNT ? (
        <Button
          type="link"
          size="small"
          className="translation-status-pill-toggle"
          onClick={() => setExpanded(false)}
        >
          Show less
        </Button>
      ) : null}
    </div>
  );
};
