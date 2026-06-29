import React, { useState, useEffect } from 'react';
import { Checkbox, CheckboxProps, Alert, Button } from 'antd';
import { getSheetLink } from '../../utils';
import { postMessage, listenMessage } from '../../api';
import { 
  ReqOpenSettingsMessage,
  ReqCheckGoogleCredentialsMessage,
  ReqConfigureGoogleCredentialsMessage,
} from '../../../../../src/types/messageFromWebview';
import { 
  CheckGoogleCredentialsDoneMessage,
  ConfigureGoogleCredentialsDoneMessage,
} from '../../../../../src/types/messageFromExt';
import './styles.less';

interface Sync2GoogleSheetProps extends CheckboxProps {
  branchName: string;
  spreadsheetId?: string;
  jiraId?: string;
}

export default function Sync2GoogleSheet(props: Sync2GoogleSheetProps) {
  const { branchName, spreadsheetId, jiraId, checked, onChange, ...checkboxProps } = props;
  
  const hasSpreadsheetId = !!spreadsheetId;
  const isChecked = checked === true;
  const [googleCredentialsConfigured, setGoogleCredentialsConfigured] = useState<boolean | null>(null);
  const [checkingCredentials, setCheckingCredentials] = useState(false);
  
  // 监听来自扩展的消息
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      
      // 如果是 postMessage 的响应（有 reqId），使用 listenMessage 处理
      if (message.reqId) {
        listenMessage(event);
      }
      
      // 处理特定的消息类型（这些消息可能没有 reqId，或者是广播消息）
      if (message.type === 'MSG_CHECK_GOOGLE_CREDENTIALS_DONE') {
        const payload = (message as CheckGoogleCredentialsDoneMessage).payload;
        setGoogleCredentialsConfigured(payload.configured);
        setCheckingCredentials(false);
      }
      
      if (message.type === 'MSG_CONFIGURE_GOOGLE_CREDENTIALS_DONE') {
        const payload = (message as ConfigureGoogleCredentialsDoneMessage).payload;
        if (payload.success) {
          // 配置成功后重新检查
          setCheckingCredentials(true);
          postMessage<ReqCheckGoogleCredentialsMessage>({
            type: 'MSG_REQ_CHECK_GOOGLE_CREDENTIALS',
          });
        }
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);
  
  // 组件挂载时检查 credentials
  useEffect(() => {
    const checkCredentials = async () => {
      setCheckingCredentials(true);
      await postMessage<ReqCheckGoogleCredentialsMessage>({
        type: 'MSG_REQ_CHECK_GOOGLE_CREDENTIALS',
      });
    };
    
    checkCredentials();
  }, []);
  
  // 当用户勾选 checkbox 时，只调用原始的 onChange
  const handleCheckboxChange = (e: any) => {
    onChange?.(e);
  };
  
  const handleOpenSettings = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    await postMessage<ReqOpenSettingsMessage>({
      type: 'MSG_REQ_OPEN_SETTINGS',
    });
  };
  
  const handleConfigureCredentials = async () => {
    // 发送配置请求，等待配置完成的消息（在 useEffect 中处理）
    await postMessage<ReqConfigureGoogleCredentialsMessage>({
      type: 'MSG_REQ_CONFIGURE_GOOGLE_CREDENTIALS',
    });
  };
  
  const sheetLink = hasSpreadsheetId ? getSheetLink({
    spreadsheetId: spreadsheetId ?? '',
    sheetTitle: jiraId,
  }) : '';
  
  const showSpreadsheetIdWarning = !hasSpreadsheetId && isChecked;
  const showCredentialsWarning = isChecked && googleCredentialsConfigured === false;
  const showContent = isChecked && hasSpreadsheetId && googleCredentialsConfigured !== false;
  
  return (
    <div className="sync-google-cheet">
      <Checkbox 
        {...checkboxProps}
        checked={checked}
        onChange={handleCheckboxChange}
      >
        Update Transify Keys to Google Sheet
      </Checkbox>
      {showCredentialsWarning && (
        <Alert
          description={
            <span>
              Google Drive API credentials not configured.
              Please{' '}
              <Button 
                type="link" 
                size="small"
                onClick={handleConfigureCredentials}
                style={{ padding: 0, height: 'auto', textDecoration: 'underline' }}
              >
                configure credentials
              </Button>
              {' '}to enable Google Sheet sync.
            </span>
          }
          type="warning"
          style={{ marginTop: '8px', padding: '4px 8px' }}
        />
      )}      
      {showSpreadsheetIdWarning && (
        <Alert
          description={
            <span>
              Google Sheet not configured.
              Please{' '}
              <a 
                href="#" 
                onClick={handleOpenSettings}
                style={{ textDecoration: 'underline' }}
              >
                open Settings
              </a>
              {' '}to set <code style={{ display: 'inline-block' }}>transify.spreadsheetId</code>.
            </span>
          }
          type="warning"
          style={{ marginTop: '8px', padding: '4px 8px' }}
        />
      )}
      
      {showContent && (
        <>
          {branchName && (
            <div className="branch-name" style={{ marginTop: '8px' }}>
              Current branch: <strong>{branchName}</strong>
            </div>
          )}
          {sheetLink && (
            <div className="branch-name" style={{ marginTop: '4px' }}>
              <a href={sheetLink} target="_blank" rel="noopener noreferrer">
                Click me to open Google Sheet
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
}
