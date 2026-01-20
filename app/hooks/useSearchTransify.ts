import { useState, useEffect, useMemo } from 'react';
import { useDebounceFn } from 'ahooks';
import { Form } from 'antd';
import { WebviewTransifyMap, WebviewTranslatorConfigMap } from '../types/transify';
import { ReqGetTransifyMessage } from '../../src/types/messageFromWebview';
import { useSettingConfig } from './useSettingConfig';

export interface UseSearchTransifyProps {
  transifyMap: WebviewTransifyMap;
  currentTranslatorConfigPath: string;
  getTransify: (params: { resources: string[]; collections: string[]; utmCollections?: string[] }) => void;
  translatorConfigMap: WebviewTranslatorConfigMap;
}

export interface Option {
  label: string;
  value: string;
}

export interface SearchForm {
  resource: string;
  filterBy: string; // by key or content
  search: string;
  currentTranslatorConfigPath: string;
}

export interface FilterItem {
  key: string;
  content: string;
  matchType: 'exact' | 'prefix' | 'contains';
  matchIndex: number;
}

export default function useSearchTransify({ transifyMap, getTransify, currentTranslatorConfigPath, translatorConfigMap }: UseSearchTransifyProps) {
  const [options, setOptions] = useState<Option[]>([]);
  const [form] = Form.useForm<SearchForm>();
  const [filterList, setFilterList] = useState<FilterItem[]>([]);

  const { settingConfig } = useSettingConfig({});
  const resourceSelectOptions = useMemo(() => {
    const fromProject = Object.keys(transifyMap?.resource ?? {});
    const fromSetting = Object.keys(settingConfig?.resourceProjectMap ?? {});
    const dedup = new Set<string>([...fromProject, ...fromSetting].filter(Boolean));
    return Array.from(dedup).sort((a, b) => a.localeCompare(b));
  }, [settingConfig?.resourceProjectMap, transifyMap?.resource]);

  const updateFilterList = () => {
    const { resource, search, filterBy } = form.getFieldsValue(true);
    if (!resource) {
      setFilterList([]);
      return;
    }
    const [type, id] = resource.split('-');
    const transifyKeyMap =
      type === 'resource'
        ? transifyMap?.resource?.[id]
        : type === 'utmCollection'
          ? transifyMap?.utmCollection?.[id]
          : transifyMap?.collection?.[id];

    // Trim 空格并转小写
    const searchTerm = (search || '').trim().toLowerCase();
    const newFilterList: FilterItem[] = [];

    Object.keys(transifyKeyMap ?? {}).forEach(key => {
      const content = transifyKeyMap[key];
      
      // 根据 filterBy 决定搜索目标
      const searchTarget = filterBy === 'content' ? content : key;
      const searchTargetLower = searchTarget.toLowerCase();

      // 空搜索，显示所有
      if (searchTerm === '') {
        newFilterList.push({
          key,
          content,
          matchType: 'contains',
          matchIndex: 0,
        });
        return;
      }

      // 精确匹配（完全相等）
      if (searchTargetLower === searchTerm) {
        newFilterList.push({
          key,
          content,
          matchType: 'exact',
          matchIndex: 0,
        });
        return;
      }

      // 前缀匹配
      if (searchTargetLower.startsWith(searchTerm)) {
        newFilterList.push({
          key,
          content,
          matchType: 'prefix',
          matchIndex: 0,
        });
        return;
      }

      // 包含匹配
      const matchIndex = searchTargetLower.indexOf(searchTerm);
      if (matchIndex !== -1) {
        newFilterList.push({
          key,
          content,
          matchType: 'contains',
          matchIndex,
        });
      }
    });

    // 智能排序：精确 > 前缀 > 包含，同类型按匹配位置排序
    newFilterList.sort((a, b) => {
      const typeOrder = { exact: 0, prefix: 1, contains: 2 };
      
      // 按匹配类型排序
      if (a.matchType !== b.matchType) {
        return typeOrder[a.matchType] - typeOrder[b.matchType];
      }
      
      // 同类型按匹配位置排序（越早出现越靠前）
      if (a.matchIndex !== b.matchIndex) {
        return a.matchIndex - b.matchIndex;
      }
      
      // 位置相同按字母顺序排序
      return a.key.localeCompare(b.key);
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
    const { collection, utmCollection, resource } = transifyMap;
    const newOptions: Option[] = [];
    // Merge in resources from settings (resourceProjectMap) for UTM-migrated projects
    resourceSelectOptions.forEach((id: string) => {
      newOptions.push({
        label: `Resource: ${id}`,
        value: `resource-${id}`,
      });
    });
    Object.keys(collection).forEach((id: string) => {
      newOptions.push({
        label: `Collection: ${id}`,
        value: `collection-${id}`,
      });
    });
    Object.keys(utmCollection ?? {}).forEach((id: string) => {
      newOptions.push({
        label: `UTM Collection: ${id}`,
        value: `utmCollection-${id}`,
      });
    });
    setOptions(newOptions);
    debouceUpdateFilterList();
  }, [transifyMap, debouceUpdateFilterList, resourceSelectOptions]);


  useEffect(() => {
    const curSelectedResource = form.getFieldValue('resource');
    // 当前选择的 resource 是否合法
    const curSelectedResourceValid =
      options.findIndex(item => item.value === curSelectedResource) >= 0;

    // 没有 resource 和 collection, 清空 filter list
    if (!options.length) {
      setFilterList([]);
      form.setFieldsValue({
        resource: ''
      });
      return;
    }

    // 当前没有选择或者当前选择的为非法 resource, 初始化 resource
    if ((!curSelectedResource || !curSelectedResourceValid) && options.length) {
      const resourceValue = options[0].value;
      form.setFieldsValue({
        resource: resourceValue,
      });
      const [type, resourceId] = resourceValue.split('-');
      const payload: { resources: string[]; collections: string[]; utmCollections?: string[] } = {
        resources: type === 'resource' ? [resourceId] : [],
        collections: type === 'collection' ? [resourceId] : [],
        utmCollections: type === 'utmCollection' ? [resourceId] : [],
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
    searchTerm: form.getFieldValue('search') || '', // 导出搜索词用于高亮
    filterBy: form.getFieldValue('filterBy') || 'key', // 导出过滤类型
  };
}
