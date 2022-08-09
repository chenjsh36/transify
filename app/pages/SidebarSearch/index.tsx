import React, { useContext, useEffect } from 'react';
import { Input, Select, Form, FormProps } from 'antd';
import { TransifyMapContext } from '../../context/MessageContext';
import FilterList, { FilterListProps } from '../../components/sidebar/FilterList';
import AddTransifyForm, { AddTransifyFormProps } from '../../components/sidebar/AddTransifyForm';
import useSearchTransify from '../../hooks/useSearchTransify';
import './styles.less';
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
  const { keyPrefix, transifyMap, getTransifyLoading, getTransify } =
    useContext(TransifyMapContext);

  // Search logic
  const { debouceUpdateFilterList, form, filterList, options } = useSearchTransify({
    transifyMap,
    getTransify,
  });

  useEffect(() => {
    const hasInputTransifyKeyField = form.getFieldValue('transifyKey');
    if (!hasInputTransifyKeyField) {
      form.setFieldsValue({ transifyKey: keyPrefix });
    }
  }, [keyPrefix, form]);

  const searchFormProps: FormProps = {
    form,
    name: 'searchForm',
    layout: 'vertical',
    autoComplete: 'off',
    initialValues: { transifyKey: keyPrefix },
    onValuesChange: values => {
      const changedKeys = Object.keys(values);
      const hasChangedResource = changedKeys.includes('resource');
      if (hasChangedResource) {
        const resourceValue = values.resource;
        const [type, resourceId] = resourceValue.split('-');
        const payload: { resources: string[]; collections: string[] } = {
          resources: type === 'resource' ? [resourceId] : [],
          collections: type === 'collection' ? [resourceId] : [],
        };
        getTransify(payload);
      }
      debouceUpdateFilterList();
    },
  };

  const addTransifyFormProps: AddTransifyFormProps = {
    resource: form.getFieldValue('resource'),
    search: form.getFieldValue('transifyKey'),
    onAddSuccess: () => {
      const resource = form.getFieldValue('resource');
      const [__newType, newResourceId] = (resource ?? '').split('-');
      getTransify({
        resources: [newResourceId],
        collections: [],
      });
    },
  };

  const filterListProps: FilterListProps = {
    filterList: filterList,
    loading: getTransifyLoading,
    resource: form.getFieldValue('resource'),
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
      <FilterList {...filterListProps} />
    </div>
  );
}
