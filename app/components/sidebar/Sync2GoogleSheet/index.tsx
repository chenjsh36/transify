import React from 'react';
import { Checkbox, CheckboxProps } from 'antd';
import { getSheetLink } from '../../../utils';
import './styles.less';

interface Sync2GoogleSheetProps extends CheckboxProps {
  branchName: string;
  spreadsheetId?: string;
  jiraId?: string;
}

export default function Sync2GoogleSheet(props: Sync2GoogleSheetProps) {
  const { branchName, spreadsheetId, jiraId, ...checkboxProps } = props;
  const sheetLink = getSheetLink({sheetId: spreadsheetId ?? '', gid: jiraId ?? '' });
  return (
    <div className="sync-google-cheet">
      <Checkbox {...checkboxProps}>Update Transify Keys to Goggle Sheet</Checkbox>
      {branchName && <div className="branch-name">Current branch: <strong>{branchName}</strong></div>}
      {spreadsheetId && <div className="branch-name">
        <a href={sheetLink}>Click me to open Google Sheet</a>  
      </div>}
    </div>
  );
}
