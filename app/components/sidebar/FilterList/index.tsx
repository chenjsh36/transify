import React, { CSSProperties, ReactNode, useEffect, useState } from 'react';
import VirtualList, { ListProps } from 'rc-virtual-list';
import { List, Spin, Radio, RadioChangeEvent, Table, Button } from 'antd';
import { useSize } from 'ahooks';
import './styles.less';

export interface FilterListProps {
  filterList: { key: string; content: string }[];
  loading: boolean;
  resource: string;
}

const options = [
  { label: 'List', value: 'list' },
  { label: 'Table', value: 'table' },
];

export default function FilterList(props: FilterListProps) {
  const { filterList, loading, resource } = props;
  const [listType, setListType] = useState<string>(options[0].value);
  const [resourceObj, setResourceObj] = useState<{ type: string; resourceId: string }>({
    type: 'resource',
    resourceId: '',
  });

  const listSize = useSize(document.querySelector('.filter-list-spin'));
  console.log('list size:', listSize);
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
        return <span className="filter-table-text">{key}</span>;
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
            ? `https://transify.sea.com/resources/${resourceId}`
            : `https://tsp.i.seller.shopee.io/collection/detail/${resourceId}`;
        const label = type === 'resource' ? `Resource-${resourceId}` : `Collection-${resourceId}`;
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
        return <span className="filter-table-text">{content}</span>;
      },
      width: '40%',
    },
  ];

  const virtualListProps: ListProps<{ key: string; content: string }> = {
    data: filterList,
    height: (listSize?.height || 200) - 20,
    itemHeight: 70,// 30
    itemKey: "key",
    children: function (item: { key: string; content: string; }, index: number, props: { style?: CSSProperties | undefined; }): ReactNode {
      return (
        <List.Item className="filter-list-item">
          <List.Item.Meta
            avatar={null}
            title={<div className="filter-list-title">{item.key}</div>}
            description={<div className="filter-list-desc">{item.content}</div>}
          />
        </List.Item>
      );
    }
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
        <div className="filter-list-result">Found {filterList.length} results</div>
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
