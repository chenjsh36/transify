import React from 'react';
import { Checkbox, CheckboxProps } from 'antd';
import { getSheetLink } from '../../../utils';
import './styles.less';

interface Sync2GoogleSheetProps extends CheckboxProps {
  branchName: string;
  spreadsheetId?: string;
}

export default function Sync2GoogleSheet(props: Sync2GoogleSheetProps) {
  const { branchName, spreadsheetId, ...checkboxProps } = props;
  return (
    <div className="sync-google-cheet">
      <Checkbox {...checkboxProps}>Sync to Goggle Sheet</Checkbox>
      {branchName && <div className="branch-name">current project branch: {branchName}</div>}
      {spreadsheetId && <div className="branch-name">
        
        <span>
        open
        </span>
        <a href={getSheetLink({sheetId: spreadsheetId })}> sheet link</a>  
      </div>}
    </div>
  );
}
