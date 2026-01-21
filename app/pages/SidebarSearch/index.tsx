import React, { useContext, useEffect, useState } from 'react';
import { Input, Select, Form, FormProps, Radio } from 'antd';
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
      const projectName = projectNameArr.length >= 2 ? projectNameArr?.slice(0, -1).join('/') : item;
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
    size: 'small',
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
  const { debouceUpdateFilterList, form, filterList, options, searchTerm, filterBy } = useSearchTransify({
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
    size: 'small',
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
        const [type, ...rest] = String(resourceValue ?? '').split('-');
        const resourceId = rest.join('-');
        const payload: { resources: string[]; collections: string[]; utmCollections?: string[] } = {
          resources: type === 'resource' ? [resourceId] : [],
          collections: type === 'collection' ? [resourceId] : [],
          utmCollections: type === 'utmCollection' ? [resourceId] : [],
        };
        getTransify(payload);
      }
      debouceUpdateFilterList();
    },
  };

  const curSelected = form.getFieldValue('resource') ?? '';
  const [curType, ...curRest] = String(curSelected).split('-');
  const curId = curRest.join('-');
  const shouldShowAddForm = curType === 'resource' && !!curId;

  const addTransifyFormProps: AddTransifyFormProps = {
    search: form.getFieldValue('search'),
    resourceId: shouldShowAddForm ? curId : undefined,
    onAddSuccess: () => {
      const curSelected = form.getFieldValue('resource') ?? '';
      const [curType, ...rest] = String(curSelected).split('-');
      const curId = rest.join('-');
      // 只有当前选择的是 resource 才刷新（避免在 collection/utmCollection 视图下误触发）
      if (curType !== 'resource' || !curId) {
        return;
      }
      getTransify({
        resources: [curId],
        collections: [],
      });
    },
  };

  const filterListProps: FilterListProps = {
    filterList: filterList,
    loading: getTransifyLoading,
    resource: form.getFieldValue('resource'),
    searchTerm: searchTerm,
    filterBy: filterBy,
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
                      Project: {item.label}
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
        {shouldShowAddForm ? <AddTransifyForm {...addTransifyFormProps} /> : null}
        <Form.Item name="filterBy">
          <Radio.Group>
            <Radio value="key">Filter by key</Radio>
            <Radio value="content">Filter by content</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item name="search">
          <Input placeholder="Filter for input" />
        </Form.Item>
      </Form>
      <FilterList {...filterListProps} />
    </div>
  );
}
