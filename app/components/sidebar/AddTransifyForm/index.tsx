import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Input, Select, Form, FormProps, Button, Space, Radio, Checkbox } from 'antd';
import { PlusOutlined, SyncOutlined } from '@ant-design/icons';
import { MinusCircleOutlined } from '@ant-design/icons';

import { ReqAddTransifyMessage, ReqGetJiraIdMessage } from '../../../../src/types/messageFromWebview';
import { TransifyKeyMap } from '../../../../src/apis/transify';
import { postMessage } from '../../../api';
import {
  GetJiraIdDoneMessage,
  ShowTransifyViewMessage,
} from '../../../../src/types/messageFromExt';
import Sync2GoogleSheet from '../Sync2GoogleSheet';
import { useSettingConfig } from '../../../hooks/useSettingConfig';
import { TransifyMapContext } from '../../../context/MessageContext';

const { TextArea, Search } = Input;

export interface AddTransifyForm {
  transifyKeyType: TransifyKeyTypeEnum;
  transifyKey: string;
  transifyContent: string;
  isPluralKey: boolean;
  pluralKeys?: {
    transifyKey: string;
    transifyContent: string;
  }[];
  sync2GoogleSheet: boolean;
  sheetTitle?: string;
}

export interface AddTransifyFormProps {
  resource?: string;
  search?: string;
  
  onAddSuccess?: () => void;
}

enum TransifyKeyTypeEnum {
  Normal = 1,
  Plural = 2,
  Area = 3,
}

const PluralKeySuffixs = ['__zero', '__one', '__two', '__few', '__many', '__other'];

export default function AddTransifyForm(props: AddTransifyFormProps) {
  const {
    currentTranslatorConfigPath,
    transifyMap,
  } = useContext(TransifyMapContext);
  const { resource, onAddSuccess } = props;
  const [addForm] = Form.useForm<AddTransifyForm>();
  const [expand, setExpand] = useState<boolean>(false);
  const [type, setType] = useState<string>('');
  const [resourceId, setResourceId] = useState<string>('');
  const [addLoading, setAddLoading] = useState<boolean>(false);

  const [jiraLoading, setJiraLoading] = useState<boolean>(false);
  const [branchName, setBranchName] = useState<string>('');
  
  const [keyExist, setKeyExist] = useState<boolean>(false);

  const { settingConfig } = useSettingConfig({});

  useEffect(() => {
    const [newType, newResourceId] = (resource ?? '').split('-');
    setType(newType);
    setResourceId(newResourceId);
  }, [resource]);

  useEffect(() => {
    const listenAddKeyMessage = (event: MessageEvent<Message>) => {
      const { reqId, payload, type } = event.data;
      if (type === 'MSG_SHOW_TRANSIFY_VIEW') {
        const { type, selectedText } = (event.data as ShowTransifyViewMessage).payload;
        if (type === 'add') {
          setExpand(true);
        }
        addForm.setFieldsValue({
          transifyKey: selectedText || '',
        });
      }
    };
    window.addEventListener('message', listenAddKeyMessage);

    return () => {
      window.removeEventListener('message', listenAddKeyMessage);
    };
  }, [addForm]);

  const onShowAddForm = () => {
    addForm.setFieldsValue({
      transifyKey: props.search ?? '',
    });
    getJiraId();
    setExpand(true);
  };
  const onCancelAddForm = () => {
    addForm.resetFields();
    setExpand(false);
  };

  /**
   * Call when transify key or content changed and is under plural key
   */
  const updatePluralKeys = () => {
    const {
      transifyKey = '',
      pluralKeys = [],
      transifyContent,
    } = addForm.getFieldsValue(true) as AddTransifyForm;
    const newPluralKeys = pluralKeys.map((item, index) => {
      // const suffix = '__' + item.transifyKey?.split('__')?.slice(-1)?.[0];
      const suffix = PluralKeySuffixs[index];
      return {
        ...item,
        transifyKey: `${transifyKey}${suffix}`,
        transifyContent,
      };
    });
    addForm.setFieldsValue({
      pluralKeys: newPluralKeys,
    });
  };

  /**
   * Call when change transify key type (normal, plural, region)
   */
  const resetPluralKeys = () => {
    const {
      transifyKeyType,
      transifyKey = '',
      transifyContent = '',
    } = addForm.getFieldsValue(true) as AddTransifyForm;
    if (transifyKeyType === TransifyKeyTypeEnum.Normal) {
      addForm.setFieldsValue({
        pluralKeys: [],
      });
      return;
    }
    if (transifyKeyType === TransifyKeyTypeEnum.Plural) {
      const newPluralKeys = PluralKeySuffixs.map((suffix: string) => {
        return {
          transifyKey: `${transifyKey}${suffix}`,
          transifyContent,
        };
      });
      addForm.setFieldsValue({
        pluralKeys: newPluralKeys,
      });
    }
  };

  const getJiraId = useCallback(async () => {
      setJiraLoading(true);
      let newJiraId = '';
      let newBranchName = '';
      try {
        const res = await postMessage<ReqGetJiraIdMessage>({
          type: 'MSG_REQ_GET_JIRA_ID',
        });
        if (res.success) {
          newJiraId = res?.jiraId;
          newBranchName = res?.branchName;
          // setJIraId(res?.jiraId);
        }
      } catch (e) {
        console.error('err:', e);
      }
  
      setJiraLoading(false);
      setBranchName(newBranchName);
      addForm.setFieldsValue({
        sheetTitle: newJiraId,
      });
  }, [addForm]);

  const checkKeyExist = (key: string) => {
    const exist = !!transifyMap[type as 'resource'][resourceId][key];
    setKeyExist(exist);
  };

  useEffect(() => {
    getJiraId();
  }, [currentTranslatorConfigPath, getJiraId]);

  const addFormProps: FormProps = {
    form: addForm,
    name: 'addForm',
    layout: 'vertical',
    autoComplete: 'off',
    onValuesChange: (values: AddTransifyForm) => {
      const changedKeys = Object.keys(values);
      if (changedKeys.includes('transifyKeyType')) {
        resetPluralKeys();
        return;
      }
      if (changedKeys.includes('transifyKey') || changedKeys.includes('transifyContent')) {
        const isPluralKey = addForm.getFieldValue('transifyKeyType') === TransifyKeyTypeEnum.Plural;
        isPluralKey && updatePluralKeys();
        return;
      }
    },
    onFinish: async (values: AddTransifyForm) => {
      const {
        transifyKey,
        transifyContent,
        transifyKeyType,
        pluralKeys,
        sync2GoogleSheet,
        sheetTitle,
      } = values;
      const transifyKeyMap: TransifyKeyMap = {
        [transifyKey]: transifyContent,
      };
      if (transifyKeyType === TransifyKeyTypeEnum.Plural) {
        (pluralKeys ?? [])?.forEach(({ transifyKey, transifyContent }) => {
          transifyKeyMap[transifyKey] = transifyContent;
        });
      }
      setAddLoading(true);
      const res = await postMessage<ReqAddTransifyMessage>({
        type: 'MSG_REQ_ADD_TRANSIFY',
        payload: {
          resource: resourceId,
          transifyKeyMap,
          sync2GoogleSheet,
          sheetTitle,
          isUpdate: keyExist,
        },
      });
      if (res.success) {
        // addForm.resetFields();
        setKeyExist(true);
        onAddSuccess?.();
      }
      setAddLoading(false);
    },
  };

  return (
    <div>
      {!expand ? (
        <Button block type="primary" onClick={onShowAddForm} style={{ marginBottom: '16px' }}>
          <PlusOutlined /> Add Key
        </Button>
      ) : (
        <Form {...addFormProps}>
          <Form.Item name="transifyKeyType" initialValue={TransifyKeyTypeEnum.Normal}>
            <Radio.Group>
              <Radio value={TransifyKeyTypeEnum.Normal}>Normal</Radio>
              <Radio value={TransifyKeyTypeEnum.Plural}>Plural</Radio>
              <Radio value={TransifyKeyTypeEnum.Area} disabled>
                Area
              </Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item
            name="transifyKey"
            rules={[
              { required: true, message: 'Please input transify key' },
            ]}
          >
            <Input placeholder="New Transify key" onChange={(e) => checkKeyExist(e.target.value)}/>
          </Form.Item>
          <Form.Item
            name="transifyContent"
            rules={[{ required: true, message: 'Please input transify content' }]}
          >
            <TextArea rows={4} placeholder="New Transify content" />
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(prevValues, curValues) => {
              return prevValues.transifyKeyType !== curValues.transifyKeyType;
            }}
          >
            {({ getFieldValue }) => {
              if (getFieldValue('transifyKeyType') === TransifyKeyTypeEnum.Normal) {
                return null;
              }
              return (
                <Form.List name="pluralKeys">
                  {(fields, { add, remove }) => (
                    <>
                      {fields.map((field, index) => (
                        <div key={field.key}>
                          <Form.Item noStyle shouldUpdate={(prevValues, curValues) => true}>
                            {({ getFieldValue }) => {
                              const transifyKey = getFieldValue([
                                'pluralKeys',
                                index,
                                'transifyKey',
                              ]);
                              const suffix = '__' + transifyKey.split('__')?.slice(-1)?.[0];
                              return (
                                <Form.Item {...field} name={[field.name, 'transifyKey']}>
                                  <Input placeholder="Transify key" disabled />
                                </Form.Item>
                              );
                            }}
                          </Form.Item>
                          <Form.Item
                            {...field}
                            name={[field.name, 'transifyContent']}
                            rules={[{ required: true, message: 'Missing price' }]}
                          >
                            <TextArea rows={1} placeholder="Transify content" />
                          </Form.Item>
                        </div>
                      ))}
                      {/* <Form.Item>
                        <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                          Add sights
                        </Button>
                      </Form.Item> */}
                    </>
                  )}
                </Form.List>
              );
              return null;
            }}
          </Form.Item>
          <Form.Item name="sync2GoogleSheet" valuePropName="checked" initialValue={true}>
            <Sync2GoogleSheet branchName={branchName} spreadsheetId={settingConfig.spreadsheetId}/>
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(preValue, curValue) => {
              return preValue.sync2GoogleSheet !== curValue.sync2GoogleSheet;
            }}
          >
            {({ getFieldValue }) => {
              const sync2GoogleSheet = getFieldValue('sync2GoogleSheet');
              const sheetTitle = getFieldValue('sheetTitle');
              if (!sync2GoogleSheet) {
                return null;
              }
              return (
                <Form.Item
                  name="sheetTitle"
                  rules={[{ required: true, message: 'Please input sheet ID' }]}
                >
                  <Search
                    size="small"
                    placeholder="input sheet id"
                    enterButton={<SyncOutlined />}
                    loading={jiraLoading}
                    onSearch={getJiraId}
                  />
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                type="primary"
                htmlType="submit"
                disabled={type !== 'resource' || !!keyExist}
                loading={addLoading}
              >
                Add Key
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                disabled={type !== 'resource' || !keyExist}
                loading={addLoading}
              >
                Update Key
              </Button>
              <Button htmlType="button" onClick={onCancelAddForm}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      )}
    </div>
  );
}
