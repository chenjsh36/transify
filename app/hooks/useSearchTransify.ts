import { useState, useEffect } from 'react';
import { useDebounceFn } from 'ahooks';
import { Form } from 'antd';
import { TransifyMap } from '../../src/views/sidebar/ReactViewLoader';
import { ReqGetTransifyMessage } from '../../src/types/messageFromWebview';

export interface UseSearchTransifyProps {
  transifyMap: TransifyMap;
  getTransify: (params: { resources: string[]; collections: string[] }) => void;
}

export interface Option {
  label: string;
  value: string;
}

export interface SearchForm {
  resource: string;
  transifyKey: string;
}

export default function useSearchTransify({ transifyMap, getTransify }: UseSearchTransifyProps) {
  const [options, setOptions] = useState<Option[]>([]);
  const [form] = Form.useForm<SearchForm>();
  const [filterList, setFilterList] = useState<{ key: string; content: string }[]>([]);

  const updateFilterList = () => {
    const { resource, transifyKey } = form.getFieldsValue(true);
    if (!resource) {
      setFilterList([]);
      return;
    }
    const [type, id] = resource.split('-');
    const transifyKeyMap = transifyMap?.[type as 'resource' | 'collection']?.[id];

    const newFilterList: { key: string; content: string }[] = [];
    Object.keys(transifyKeyMap)
      .filter(key => transifyKey === '' || key.includes(transifyKey))
      .forEach(key => {
        newFilterList.push({
          key,
          content: transifyKeyMap[key],
        });
      });
    setFilterList(newFilterList);
  };

  const { run: debouceUpdateFilterList } = useDebounceFn(
    () => {
      updateFilterList();
    },
    {
      wait: 300,
    }
  );

  useEffect(() => {
    const { collection, resource } = transifyMap;
    const newOptions: Option[] = [];
    Object.keys(resource).forEach((id: string) => {
      newOptions.push({
        label: `Resource - ${id}`,
        value: `resource-${id}`,
      });
    });
    Object.keys(collection).forEach((id: string) => {
      newOptions.push({
        label: `Collection - ${id}`,
        value: `collection-${id}`,
      });
    });
    setOptions(newOptions);
  }, [transifyMap]);

  useEffect(() => {
    const curSelectedResource = form.getFieldValue('resource');
    // 当前选择的 resource 是否合法
    const curSelectedResourceValid =
      options.findIndex(item => item.value === curSelectedResource) >= 0;

    // 当前没有选择或者当前选择的为非法 resource, 初始化 resource
    if ((!curSelectedResource || !curSelectedResourceValid) && options.length) {
      const resourceValue = options[0].value;
      form.setFieldsValue({
        resource: resourceValue,
      });
      const [type, resourceId] = resourceValue.split('-');
      const payload: { resources: string[]; collections: string[] } = {
        resources: type === 'resource' ? [resourceId] : [],
        collections: type === 'collection' ? [resourceId] : [],
      };
      getTransify(payload);
      debouceUpdateFilterList();
    }
  }, [options, form, debouceUpdateFilterList, getTransify]);

  return {
    debouceUpdateFilterList,
    form,
    filterList,
    options,
  };
}
