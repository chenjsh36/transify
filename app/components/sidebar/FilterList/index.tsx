import React, { CSSProperties, ReactNode, useEffect, useState } from 'react';
import VirtualList, { ListProps } from 'rc-virtual-list';
import { List, Spin, Radio, RadioChangeEvent, Table, Button } from 'antd';
import { useSize } from 'ahooks';
import { FilterItem } from '../../../hooks/useSearchTransify';
import HighlightText from '../../common/HighlightText';
import { useSettingConfig } from '../../../hooks/useSettingConfig';
import { getTransifyResourceUrl } from '../../../utils';
import './styles.less';

export interface FilterListProps {
  filterList: FilterItem[];
  loading: boolean;
  resource: string;
  searchTerm?: string; // 搜索关键词，用于高亮
  filterBy?: string; // 过滤类型（key 或 content）
}

const options = [
  { label: 'List', value: 'list' },
  { label: 'Table', value: 'table' },
];

export default function FilterList(props: FilterListProps) {
  const { filterList, loading, resource, searchTerm = '', filterBy = 'key' } = props;
  const [listType, setListType] = useState<string>(options[0].value);
  const [resourceObj, setResourceObj] = useState<{ type: string; resourceId: string }>({
    type: 'resource',
    resourceId: '',
  });
  const { settingConfig } = useSettingConfig({});

  const listSize = useSize(document.querySelector('.filter-list-spin'));
  useEffect(() => {
    const [type, resourceId] = (resource ?? '')?.split('-');
    setResourceObj({
      type,
      resourceId,
    });
  }, [resource]);

  const onListTypeChange = (e: RadioChangeEvent) => {
    setListType(e.target.value);
  };

  const columns = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      render: (key: string) => {
        return (
          <HighlightText
            text={key}
            highlight={filterBy === 'key' ? searchTerm : ''}
            className="filter-table-text"
          />
        );
      },
      width: '40%',
    },
    {
      title: 'Resource',
      dataIndex: 'resource',
      key: 'resource',
      render: () => {
        const { type, resourceId } = resourceObj;
        if (!resourceId) {
          return '-';
        }
        const href =
          type === 'resource'
            ? getTransifyResourceUrl(resourceId, settingConfig.resourceProjectMap)
            : type === 'utmCollection'
              ? `https://deo.shopeemobile.com/shopee/stm-sg-live/tsp-default/en.col${resourceId}.json`
              : `https://tsp.i.seller.shopee.io/collection/detail/${resourceId}`;
        const label =
          type === 'resource'
            ? `Resource-${resourceId}`
            : type === 'utmCollection'
              ? `UTMCollection-${resourceId}`
              : `Collection-${resourceId}`;
        return (
          <Button type="link" href={href} target="_blank" className="filter-table-text">
            {label}
          </Button>
        );
      },
    },
    {
      title: 'Content',
      dataIndex: 'content',
      key: 'content',
      render: (content: string) => {
        return (
          <HighlightText
            text={content}
            highlight={filterBy === 'content' ? searchTerm : ''}
            className="filter-table-text"
          />
        );
      },
      width: '40%',
    },
  ];

  const virtualListProps: ListProps<FilterItem> = {
    data: filterList,
    height: (listSize?.height || 200) - 20,
    itemHeight: 70,// 30
    itemKey: "key",
    children: function (item: FilterItem, index: number, props: { style?: CSSProperties | undefined; }): ReactNode {
      return (
        <List.Item className="filter-list-item">
          <List.Item.Meta
            avatar={null}
            title={
              <div className="filter-list-title">
                <HighlightText
                  text={item.key}
                  highlight={filterBy === 'key' ? searchTerm : ''}
                />
              </div>
            }
            description={
              <div className="filter-list-desc">
                <HighlightText
                  text={item.content}
                  highlight={filterBy === 'content' ? searchTerm : ''}
                />
              </div>
            }
          />
        </List.Item>
      );
    }
  };

  // 统计匹配类型
  const matchStats = filterList.reduce(
    (acc, item) => {
      acc[item.matchType] = (acc[item.matchType] || 0) + 1;
      return acc;
    },
    { exact: 0, prefix: 0, contains: 0 } as Record<string, number>
  );

  // 生成统计文本
  const getResultText = () => {
    const total = filterList.length;
    if (total === 0) return 'No results';
    
    const trimmedSearch = searchTerm.trim();
    if (!trimmedSearch) {
      return `Found ${total} result${total > 1 ? 's' : ''}`;
    }
    
    const parts: string[] = [];
    if (matchStats.exact > 0) parts.push(`${matchStats.exact} exact`);
    if (matchStats.prefix > 0) parts.push(`${matchStats.prefix} prefix`);
    if (matchStats.contains > 0) parts.push(`${matchStats.contains} contains`);
    
    return `Found ${total} result${total > 1 ? 's' : ''} (${parts.join(', ')})`;
  };

  return (
    <div className="filter-container">
      <div className="filter-oper">
        {/* <Radio.Group
          options={options}
          onChange={onListTypeChange}
          value={listType}
          optionType="button"
        /> */}
        <div className="filter-list-result">{getResultText()}</div>
      </div>
      <div className="filter-list-spin">
        <Spin spinning={loading}>
          <VirtualList 
            {...virtualListProps}
          />
          {/* 切换会导致高度变化，导致 list 和 table 的问题 */}
          {/* {listType === 'list' ? (
            <VirtualList 
              {...virtualListProps}
            />
          ) : (
            <Table
              scroll={{ y: (listSize?.height || 200) - 20 }}
              className="filter-table"
              dataSource={filterList}
              columns={columns}
              size="small"
              pagination={false}
            />
          )} */}
        </Spin>
      </div>
    </div>
  );
}
