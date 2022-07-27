import React from 'react';
import { List } from 'antd';
import './styles.less';

export interface FilterListProps {
  filterList: { key: string; content: string }[];
}

export default function FilterList(props: FilterListProps) {
  const { filterList } = props;
  return (
    <>
      <List
        className="filter-list"
        size="small"
        itemLayout="horizontal"
        dataSource={filterList}
        renderItem={item => (
          <List.Item className="filter-list-item">
            <List.Item.Meta
              avatar={null}
              title={<div className="filter-list-title">{item.key}</div>}
              description={<div className="filter-list-desc">{item.content}</div>}
            />
          </List.Item>
        )}
      />
      <div className="filter-list-result">Found {filterList.length} results</div>
    </>
  );
}
