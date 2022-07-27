import React, { useContext, useEffect, useState } from 'react';
import { Input, Select, Form, FormProps, Button, Space } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { TransifyMapContext } from '../../context/MessageContext';
import FilterList from '../../components/sidebar/FilterList';
import useSearchTransify from '../../hooks/useSearchTransify';
import './styles.less';
import { ReqAddTransifyMessage } from '../../../src/types/messageFromWebview';
import { TransifyKeyMap } from '../../../src/apis/transify';

const { TextArea } = Input;
export interface AddTransifyForm {
  transifyKey: string;
  transifyContent: string;
  isPluralKey: boolean;
  pluralKeys?: {
    transifyKey: string;
    transifyContent: string;
  }[];
}

export default function SidebarSearch() {
  const { transifyMap, getTransifyLoading, getTransify } = useContext(TransifyMapContext);

  // Search logic
  const { debouceUpdateFilterList, form, filterList, options } = useSearchTransify({ transifyMap });
  const searchFormProps: FormProps = {
    form,
    name: 'searchForm',
    layout: 'vertical',
    autoComplete: 'off',
    initialValues: { transifyKey: 'sl_' },
    onValuesChange: debouceUpdateFilterList,
  };

  // Add logic
  const [addForm] = Form.useForm<AddTransifyForm>();
  const [expand, setExpand] = useState<boolean>(false);
  const onShowAddForm = () => {
    setExpand(true);
  };
  const onCancelAddForm = () => {
    addForm.resetFields();
    setExpand(false);
  };
  const addFormProps: FormProps = {
    form: addForm,
    name: 'addForm',
    layout: 'vertical',
    autoComplete: 'off',
    onFinish: (values: AddTransifyForm) => {
      const { transifyKey, transifyContent } = values;
      const [_type, resource] = form.getFieldValue('resource').split('-');
      const transifyKeyMap: TransifyKeyMap = {
        [transifyKey]: transifyContent,
      };
      vscode.postMessage<ReqAddTransifyMessage>({
        type: 'MSG_REQ_ADD_TRANSIFY',
        payload: {
          resource,
          transifyKeyMap,
        },
      });
    },
  };

  return (
    <div className="sidebar-search">
      <Form {...searchFormProps}>
        <Form.Item name="resource" rules={[{ required: true, message: 'Please config resources' }]}>
          <Select placeholder="Select resource">
            {options.map(item => {
              return (
                <Select.Option value={item.value} key={item.value}>
                  {item.label}
                </Select.Option>
              );
            })}
          </Select>
        </Form.Item>
        <Form.Item name="transifyKey">
          <Input placeholder="Filter for transify key" />
        </Form.Item>
      </Form>
      {!expand ? (
        <Button block type="primary" onClick={onShowAddForm} style={{ marginBottom: '16px' }}>
          <PlusOutlined /> Add Key
        </Button>
      ) : (
        <Form {...addFormProps}>
          <Form.Item
            name="transifyKey"
            rules={[{ required: true, message: 'Please input transify key' }]}
          >
            <Input placeholder="Transify key" />
          </Form.Item>
          <Form.Item
            name="transifyContent"
            rules={[{ required: true, message: 'Please input transify content' }]}
          >
            <TextArea rows={4} placeholder="Transify content" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                Submit
              </Button>
              <Button htmlType="button" onClick={onCancelAddForm}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      )}
      <FilterList filterList={filterList} />
    </div>
  );
}
