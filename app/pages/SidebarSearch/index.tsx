import React, { useContext, useEffect, useState } from 'react';
import { Input, Select, Form, FormProps, Button, Space } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { TransifyMapContext } from '../../context/MessageContext';
import FilterList from '../../components/sidebar/FilterList';
import AddTransifyForm, { AddTransifyFormProps } from '../../components/sidebar/AddTransifyForm';
import useSearchTransify from '../../hooks/useSearchTransify';
import './styles.less';
import {
  ReqAddTransifyMessage,
  ReqGetTransifyMessage,
} from '../../../src/types/messageFromWebview';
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
  const { debouceUpdateFilterList, form, filterList, options } = useSearchTransify({
    transifyMap,
    getTransify,
  });
  const searchFormProps: FormProps = {
    form,
    name: 'searchForm',
    layout: 'vertical',
    autoComplete: 'off',
    initialValues: { transifyKey: 'sl_' },
    onValuesChange: values => {
      const changedKeys = Object.keys(values);
      const hasChangedResource = changedKeys.includes('resource');
      console.log('has value change', values);
      if (hasChangedResource) {
        const resourceValue = values.resource;
        const [type, resourceId] = resourceValue.split('-');
        const payload: { resources: string[]; collections: string[] } = {
          resources: type === 'resource' ? [resourceId] : [],
          collections: type === 'collection' ? [resourceId] : [],
        };
        getTransify(payload);

        // console.log('on value change', hasChangedResource);
        // vscode.postMessage<ReqGetTransifyMessage>({
        //   type: 'MSG_REQ_GET_TRANSIFY',
        //   payload: {
        //     resources: type === 'resource' ? [resourceId] : [],
        //     collections: type === 'collection' ? [resourceId] : [],
        //   },
        // });
      }
      debouceUpdateFilterList();
    },
  };

  const addTransifyFormProps: AddTransifyFormProps = {
    resource: form.getFieldValue('resource'),
    search: form.getFieldValue('transifyKey'),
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
      <AddTransifyForm {...addTransifyFormProps} />
      <FilterList filterList={filterList} />
    </div>
  );
}
