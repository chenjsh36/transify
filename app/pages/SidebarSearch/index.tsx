import React, { useContext, useEffect, useState } from 'react';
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

export interface Option {
  label: string;
  value: string;
}

export default function SidebarSearch() {
  const {
    keyPrefix,
    transifyMap,
    getTransifyLoading,
    currentTranslatorConfigPath,
    translatorConfigMap,
    getTransify,
    updateTranslatorConfig,
  } = useContext(TransifyMapContext);

  // Project Select logic
  const [projectOptions, setProjectOptions] = useState<Option[]>([]);
  const [projectSelectForm] = Form.useForm();

  useEffect(() => {
    const relativePaths = Object.keys(translatorConfigMap);
    const newProjectOptions: Option[] = relativePaths.map(item => {
      const projectNameArr = item?.split('/') ?? [];
      const projectName = projectNameArr.length >= 2 ? projectNameArr?.slice(-2)?.[0] : item;
      return {
        value: item,
        label: projectName
      };
    });
    setProjectOptions(newProjectOptions);
  }, [translatorConfigMap]);

  useEffect(() => {
    projectSelectForm.setFieldsValue({
      currentTranslatorConfigPath
    });
  }, [currentTranslatorConfigPath, projectSelectForm]);

  const projectSelectFormProps: FormProps = {
    form: projectSelectForm,
    name: 'projectSelectForm',
    layout: 'vertical',
    autoComplete: 'off',
    initialValues: { transifyKey: keyPrefix },
    onValuesChange: values => {
      const changedKeys = Object.keys(values);
      const hasChangedProject = changedKeys.includes('currentTranslatorConfigPath');
      updateTranslatorConfig(values.currentTranslatorConfigPath);
    }
  };


  // Search logic
  const { debouceUpdateFilterList, form, filterList, options } = useSearchTransify({
    transifyMap,
    getTransify,
    currentTranslatorConfigPath,
    translatorConfigMap,
  });

  useEffect(() => {
    const hasInputSearchField = form.getFieldValue('search');
    if (!hasInputSearchField) {
      form.setFieldsValue({ search: keyPrefix });
    }
  }, [keyPrefix, form]);

  const searchFormProps: FormProps = {
    form,
    name: 'searchForm',
    layout: 'vertical',
    autoComplete: 'off',
    initialValues: { search: keyPrefix, filterBy: 'key' },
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
      {
        projectOptions.length >= 2 && (
          <Form {...projectSelectFormProps}>
            <Form.Item name="currentTranslatorConfigPath">
              <Select placeholder="Select project">
                {projectOptions.map(item => {
                  return (
                    <Select.Option value={item.value} key={item.value}>
                      {item.label}
                    </Select.Option>
                  );
                })}
              </Select>
            </Form.Item>
          </Form>
        )
      }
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
        <Form.Item name="filterBy">
          <Select placeholder="Filter By">
            <Select.Option value="key" key="key">
              Filter by key
            </Select.Option>
            <Select.Option value="content" key="content">
              Filter by content
            </Select.Option>
          </Select>
        </Form.Item>
        <Form.Item name="search">
          <Input placeholder="Filter for input" />
        </Form.Item>
      </Form>
      <AddTransifyForm {...addTransifyFormProps} />
      <FilterList {...filterListProps} />
    </div>
  );
}
