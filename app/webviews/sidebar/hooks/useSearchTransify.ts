import { useState, useEffect, useMemo } from 'react';
import { useDebounceFn } from 'ahooks';
import { Form } from 'antd';
import { WebviewTransifyMap, WebviewTranslatorConfigMap } from '../types/transify';
import { useSettingConfig } from './useSettingConfig';

export interface UseSearchTransifyProps {
  transifyMap: WebviewTransifyMap;
  getTransify: (params: { resources: string[]; collections: string[] }) => void;
  currentTranslatorConfigPath: string;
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

export default function useSearchTransify({
  transifyMap,
  getTransify,
  currentTranslatorConfigPath,
  translatorConfigMap,
}: UseSearchTransifyProps) {
  const [options, setOptions] = useState<Option[]>([]);
  const [form] = Form.useForm<SearchForm>();
  const [filterList, setFilterList] = useState<FilterItem[]>([]);

  const { settingConfig } = useSettingConfig({});
  const currentTranslatorConfig = translatorConfigMap?.[currentTranslatorConfigPath] ?? {};

  const toSortedIds = (ids: string[]) => {
    return Array.from(new Set(ids.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  };

  const resourceSelectOptions = useMemo(() => {
    const fromProject = Object.keys(transifyMap?.resource ?? {});
    const fromConfig = [
      ...(currentTranslatorConfig.resources ?? []),
      ...(currentTranslatorConfig.lazyResources ?? []),
    ];
    const fromSetting = Object.keys(settingConfig?.resourceProjectMap ?? {});
    return toSortedIds([...fromConfig, ...fromProject, ...fromSetting]);
  }, [
    currentTranslatorConfig.resources,
    currentTranslatorConfig.lazyResources,
    settingConfig?.resourceProjectMap,
    transifyMap?.resource,
  ]);

  const collectionSelectOptions = useMemo(() => {
    const fromProject = Object.keys(transifyMap?.collection ?? {});
    const fromConfig = [
      ...(currentTranslatorConfig.collections ?? []),
      ...(currentTranslatorConfig.lazyCollections ?? []),
      ...(currentTranslatorConfig.utmCollections ?? []),
      ...(currentTranslatorConfig.utmLazyCollections ?? []),
    ];
    return toSortedIds([...fromConfig, ...fromProject]);
  }, [
    currentTranslatorConfig.collections,
    currentTranslatorConfig.lazyCollections,
    currentTranslatorConfig.utmCollections,
    currentTranslatorConfig.utmLazyCollections,
    transifyMap?.collection,
  ]);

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
    const newOptions: Option[] = [];
    // Merge in resources from settings (resourceProjectMap) for UTM-migrated projects
    resourceSelectOptions.forEach((id: string) => {
      newOptions.push({
        label: `Resource: ${id}`,
        value: `resource-${id}`,
      });
    });
    collectionSelectOptions.forEach((id: string) => {
      newOptions.push({
        label: `Collection: ${id}`,
        value: `collection-${id}`,
      });
    });
    setOptions(newOptions);
    debouceUpdateFilterList();
  }, [collectionSelectOptions, debouceUpdateFilterList, resourceSelectOptions]);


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
    searchTerm: form.getFieldValue('search') || '', // 导出搜索词用于高亮
    filterBy: form.getFieldValue('filterBy') || 'key', // 导出过滤类型
  };
}
