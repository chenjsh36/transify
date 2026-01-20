import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
import './styles.less';

const { TextArea, Search } = Input;

export interface AddTransifyForm {
  resourceToAdd: string;
  transifyKeyType: TransifyKeyTypeEnum;
  transifyKey: string;
  transifyContent: string;
  batchJson?: string; // 新增：批量添加的 JSON 字符串
  isPluralKey: boolean;
  pluralKeys?: {
    transifyKey: string;
    transifyContent: string;
  }[];
  sync2GoogleSheet: boolean;
  sheetTitle?: string;
}

export interface AddTransifyFormProps {
  search?: string;
  
  onAddSuccess?: (resourceToAdd?: string) => void;
}

enum TransifyKeyTypeEnum {
  Normal = 1,
  Plural = 2,
  Batch = 3,
  Area = 4,
}

const PluralKeySuffixs = ['__zero', '__one', '__two', '__few', '__many', '__other'];

export default function AddTransifyForm(props: AddTransifyFormProps) {
  const {
    currentTranslatorConfigPath,
    transifyMap,
  } = useContext(TransifyMapContext);
  const { onAddSuccess } = props;
  const [addForm] = Form.useForm<AddTransifyForm>();
  const [expand, setExpand] = useState<boolean>(false);
  const [resourceId, setResourceId] = useState<string>('');
  const [addLoading, setAddLoading] = useState<boolean>(false);

  const [jiraLoading, setJiraLoading] = useState<boolean>(false);
  const [branchName, setBranchName] = useState<string>('');
  const [jiraId, setJiraId] = useState<string>('');
  
  const [keyExist, setKeyExist] = useState<boolean>(false);
  
  // Batch JSON 相关状态
  const [batchJsonValid, setBatchJsonValid] = useState<boolean>(false);
  const [batchJsonError, setBatchJsonError] = useState<string>('');
  const [batchKeyCount, setBatchKeyCount] = useState<number>(0);
  const [batchHasExistingKeys, setBatchHasExistingKeys] = useState<boolean>(false);

  const { settingConfig } = useSettingConfig({});

  const resourceToAddOptions = useMemo(() => {
    const fromProject = Object.keys(transifyMap?.resource ?? {});
    const fromSetting = Object.keys(settingConfig?.resourceProjectMap ?? {});
    const dedup = new Set<string>([...fromProject, ...fromSetting].filter(Boolean));
    return Array.from(dedup).sort((a, b) => a.localeCompare(b));
  }, [settingConfig?.resourceProjectMap, transifyMap?.resource]);

  // Ensure we always have a valid default resourceToAdd
  useEffect(() => {
    if (resourceId) return;
    if (!resourceToAddOptions.length) return;
    const first = resourceToAddOptions[0];
    setResourceId(first);
    addForm.setFieldsValue({
      resourceToAdd: first,
    });
  }, [addForm, resourceId, resourceToAddOptions]);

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
    if (!addForm.getFieldValue('resourceToAdd') && resourceToAddOptions.length) {
      const first = resourceToAddOptions[0];
      addForm.setFieldsValue({ resourceToAdd: first });
      setResourceId(first);
    }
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

  /**
   * 验证并解析批量 JSON
   */
  const validateBatchJson = (jsonStr: string, overrideResourceId?: string) => {
    // 重置状态
    setBatchJsonValid(false);
    setBatchJsonError('');
    setBatchKeyCount(0);
    setBatchHasExistingKeys(false);

    if (!jsonStr || !jsonStr.trim()) {
      return;
    }

    try {
      const parsed = JSON.parse(jsonStr);

      // 验证是否为对象
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setBatchJsonError('JSON must be a plain object');
        return;
      }

      const entries = Object.entries(parsed);
      
      // 验证是否为空对象
      if (entries.length === 0) {
        setBatchJsonError('JSON object cannot be empty');
        return;
      }

      // 验证数量限制
      if (entries.length > 50) {
        setBatchJsonError(`Too many keys (${entries.length}). Maximum is 50 keys per batch`);
        return;
      }

      // 验证所有值都是字符串
      const invalidEntries = entries.filter(([k, v]) => typeof v !== 'string');
      if (invalidEntries.length > 0) {
        setBatchJsonError(`All values must be strings. Invalid key: "${invalidEntries[0][0]}"`);
        return;
      }

      // 检查是否有已存在的 key
      const targetResourceId = overrideResourceId ?? resourceId;
      const existingKeys = entries.filter(([key]) => {
        return !!transifyMap?.resource?.[targetResourceId]?.[key];
      });

      // 验证通过
      setBatchJsonValid(true);
      setBatchKeyCount(entries.length);
      setBatchHasExistingKeys(existingKeys.length > 0);

    } catch (e: any) {
      setBatchJsonError(`Invalid JSON: ${e.message}`);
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
        }
      } catch (e) {
        console.error('err:', e);
      }
  
      setJiraLoading(false);
      setBranchName(newBranchName);
      setJiraId(newJiraId);
      addForm.setFieldsValue({
        sheetTitle: newJiraId,
      });
  }, [addForm]);

  const checkKeyExist = (key: string, overrideResourceId?: string) => {
    const targetResourceId = overrideResourceId ?? resourceId;
    if (!targetResourceId) {
      setKeyExist(false);
      return;
    }
    const exist = !!transifyMap?.resource?.[targetResourceId]?.[key];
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
      if (changedKeys.includes('resourceToAdd')) {
        const nextResourceId = values.resourceToAdd || '';
        setResourceId(nextResourceId);
        // re-check key exist with current key
        const curKey = addForm.getFieldValue('transifyKey') || '';
        if (curKey && nextResourceId) {
          checkKeyExist(curKey, nextResourceId);
        } else {
          setKeyExist(false);
        }
        // re-validate batch json if any
        const batchJson = addForm.getFieldValue('batchJson') || '';
        if (batchJson) {
          validateBatchJson(batchJson, nextResourceId);
        }
        return;
      }
      if (changedKeys.includes('transifyKeyType')) {
        resetPluralKeys();
        // 重置批量 JSON 状态
        setBatchJsonValid(false);
        setBatchJsonError('');
        setBatchKeyCount(0);
        setBatchHasExistingKeys(false);
        return;
      }
      if (changedKeys.includes('transifyKey') || changedKeys.includes('transifyContent')) {
        const isPluralKey = addForm.getFieldValue('transifyKeyType') === TransifyKeyTypeEnum.Plural;
        isPluralKey && updatePluralKeys();
        return;
      }
      if (changedKeys.includes('batchJson')) {
        validateBatchJson(values.batchJson || '');
        return;
      }
    },
    onFinish: async (values: AddTransifyForm) => {
      const {
        resourceToAdd,
        transifyKey,
        transifyContent,
        transifyKeyType,
        pluralKeys,
        batchJson,
        sync2GoogleSheet,
        sheetTitle,
      } = values;
      
      let transifyKeyMap: TransifyKeyMap = {};
      let isUpdate = keyExist;
      const targetResourceId = resourceToAdd || resourceId;
      if (!targetResourceId) {
        return;
      }

      // 根据不同类型处理
      if (transifyKeyType === TransifyKeyTypeEnum.Batch) {
        // 批量模式
        if (!batchJson || !batchJsonValid) {
          return;
        }
        try {
          transifyKeyMap = JSON.parse(batchJson);
          // 批量模式下，isUpdate 由 batchHasExistingKeys 决定
          isUpdate = batchHasExistingKeys;
        } catch (e) {
          return;
        }
      } else if (transifyKeyType === TransifyKeyTypeEnum.Plural) {
        // 复数模式
        transifyKeyMap = {
          [transifyKey]: transifyContent,
        };
        (pluralKeys ?? [])?.forEach(({ transifyKey, transifyContent }) => {
          transifyKeyMap[transifyKey] = transifyContent;
        });
      } else {
        // 普通模式
        transifyKeyMap = {
          [transifyKey]: transifyContent,
        };
      }

      setAddLoading(true);
      const res = await postMessage<ReqAddTransifyMessage>({
        type: 'MSG_REQ_ADD_TRANSIFY',
        payload: {
          resource: targetResourceId,
          transifyKeyMap,
          sync2GoogleSheet,
          sheetTitle,
          isUpdate,
        },
      });
      if (res.success) {
        // addForm.resetFields();
        if (transifyKeyType !== TransifyKeyTypeEnum.Batch) {
          setKeyExist(true);
        }
        onAddSuccess?.(targetResourceId);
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
        <div className="add-transify-form-container">
          <Form {...addFormProps}>
            <Form.Item
              name="resourceToAdd"
              rules={[{ required: true, message: 'Please select resource to add' }]}
            >
              <Select
                showSearch
                placeholder={
                  resourceToAddOptions.length
                    ? 'Select resource to add'
                    : 'No resource found (configure transify.resourceProjectMap)'
                }
                optionFilterProp="children"
                disabled={!resourceToAddOptions.length}
              >
                {resourceToAddOptions.map((id: string) => {
                  return (
                    <Select.Option value={id} key={id}>
                      {id}
                    </Select.Option>
                  );
                })}
              </Select>
            </Form.Item>
            <Form.Item name="transifyKeyType" initialValue={TransifyKeyTypeEnum.Normal}>
              <Radio.Group>
                <Radio value={TransifyKeyTypeEnum.Normal}>Single Key</Radio>
                <Radio value={TransifyKeyTypeEnum.Batch}>Batch Keys</Radio>
                <Radio value={TransifyKeyTypeEnum.Plural}>Plural Key</Radio>
                {/* TODO: create area mode */}
                {/* <Radio value={TransifyKeyTypeEnum.Area} disabled>
                  Area
                </Radio> */}
              </Radio.Group>
            </Form.Item>
          {/* Normal 和 Plural 模式下显示 */}
          <Form.Item
            noStyle
            shouldUpdate={(prevValues, curValues) => {
              return prevValues.transifyKeyType !== curValues.transifyKeyType;
            }}
          >
            {({ getFieldValue }) => {
              const keyType = getFieldValue('transifyKeyType');
              if (keyType !== TransifyKeyTypeEnum.Normal && keyType !== TransifyKeyTypeEnum.Plural) {
                return null;
              }
              return (
                <>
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
                    <TextArea rows={4} placeholder="New Transify content" onChange={(e) => checkKeyExist(getFieldValue('transifyKey') || '')}/>
                  </Form.Item>
                </>
              );
            }}
          </Form.Item>

          {/* Batch 模式下显示 */}
          <Form.Item
            noStyle
            shouldUpdate={(prevValues, curValues) => {
              return prevValues.transifyKeyType !== curValues.transifyKeyType;
            }}
          >
            {({ getFieldValue }) => {
              const keyType = getFieldValue('transifyKeyType');
              if (keyType !== TransifyKeyTypeEnum.Batch) {
                return null;
              }
              return (
                <>
                  <Form.Item
                    name="batchJson"
                    rules={[
                      { required: true, message: 'Please input JSON data' },
                      {
                        validator: (_, value) => {
                          if (!value || !value.trim()) {
                            return Promise.reject();
                          }
                          if (!batchJsonValid && batchJsonError) {
                            return Promise.reject(new Error(batchJsonError));
                          }
                          return Promise.resolve();
                        },
                      },
                    ]}
                    validateStatus={
                      batchJsonError ? 'error' : batchJsonValid ? 'success' : undefined
                    }
                    help={
                      batchJsonError
                        ? batchJsonError
                        : batchJsonValid
                        ? `✓ Valid JSON, ${batchKeyCount} key${batchKeyCount > 1 ? 's' : ''} detected${batchHasExistingKeys ? ' (some keys already exist, will be updated)' : ''}`
                        : 'Input JSON format: {"key1": "content1", "key2": "content2"}'
                    }
                  >
                    <TextArea
                      rows={10}
                      placeholder={`{\n  "key1": "content1",\n  "key2": "content2"\n}`}
                    />
                  </Form.Item>
                </>
              );
            }}
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(prevValues, curValues) => {
              return prevValues.transifyKeyType !== curValues.transifyKeyType;
            }}
          >
            {({ getFieldValue }) => {
              if (getFieldValue('transifyKeyType') !== TransifyKeyTypeEnum.Plural) {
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
            <Sync2GoogleSheet branchName={branchName} spreadsheetId={settingConfig.spreadsheetId} jiraId={jiraId}/>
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
          <Form.Item
            noStyle
            shouldUpdate={(prevValues, curValues) => {
              return prevValues.transifyKeyType !== curValues.transifyKeyType;
            }}
          >
            {({ getFieldValue }) => {
              const keyType = getFieldValue('transifyKeyType');
              
              // Batch 模式下显示单一按钮
              if (keyType === TransifyKeyTypeEnum.Batch) {
                return (
                  <Form.Item>
                    <Space>
                      <Button
                        type="primary"
                        disabled={!resourceId || !batchJsonValid}
                        loading={addLoading}
                        onClick={() => {
                          addForm.submit();
                        }}
                      >
                        {batchHasExistingKeys ? 'Add/Update Keys' : 'Add Keys'}
                      </Button>
                      <Button htmlType="button" onClick={onCancelAddForm}>
                        Cancel
                      </Button>
                    </Space>
                  </Form.Item>
                );
              }
              
              // Normal 和 Plural 模式下显示两个按钮
              return (
                <Form.Item>
                  <Space>
                    <Button
                      type="primary"
                      disabled={!resourceId || !!keyExist}
                      loading={addLoading}
                      onClick={() => {
                        addForm.submit();
                      }}
                    >
                      Add Key
                    </Button>
                    <Button
                      type="primary"
                      disabled={!resourceId || !keyExist}
                      loading={addLoading}
                      onClick={() => {
                        addForm.submit();
                      }}
                    >
                      Update Key
                    </Button>
                    <Button htmlType="button" onClick={onCancelAddForm}>
                      Cancel
                    </Button>
                  </Space>
                </Form.Item>
              );
            }}
          </Form.Item>
          </Form>
        </div>
      )}
    </div>
  );
}
