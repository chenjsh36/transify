import React, { useContext, useEffect, useState } from 'react';
import {
  VSCodePanels,
  VSCodePanelTab,
  VSCodePanelView,
  VSCodeDropdown,
  VSCodeOption,
} from '@vscode/webview-ui-toolkit/react';
import { TransifyMapContext } from '../../context/MessageContext';

interface Option {
  label: string;
  value: string;
}

export default function SidebarSearch() {
  const { transifyMap, getTransifyLoading, getTransify } = useContext(TransifyMapContext);
  const [options, setOptions] = useState<Option[]>([]);
  const [selectedOption, setSelectedOption] = useState<Option>();

  useEffect(() => {
    const { collection, resource } = transifyMap;
    const newOptions: Option[] = [];
    Object.keys(resource).forEach((id: string) => {
      newOptions.push({
        label: `resource-${id}`,
        value: `resouce-${id}`,
      });
    });
    Object.keys(collection).forEach((id: string) => {
      newOptions.push({
        label: `collection-${id}`,
        value: `collection-${id}`,
      });
    });
    setOptions(newOptions);
  }, [transifyMap]);

  return (
    <div>
      <VSCodeDropdown>
        {options.map(item => {
          return <VSCodeOption key={item.value}>{item.label}</VSCodeOption>;
        })}
      </VSCodeDropdown>
      {Object.keys(transifyMap.resource).map((resource: string) => {
        const transifyKeyMap = transifyMap.resource[resource] ?? {};
        return (
          <div key={resource}>
            resource: {resource}
            {Object.keys(transifyKeyMap).map((key: string) => {
              return (
                <div key={key}>
                  <span>{key}: </span>
                  <span>{transifyKeyMap[key] || '-'}</span>
                </div>
              );
            })}
          </div>
        );
      })}
      {/* {Object.keys(transifyMap.collection).map((resource: string) => {
        const transifyKeyMap = transifyMap.resource[resource] ?? {};
        return (
          <div key={resource}>
            resource: {resource}
            {Object.keys(transifyKeyMap).map((key: string) => {
              return (
                <div key={key}>
                  <span>{key}: </span>
                  <span>{transifyKeyMap[key] || '-'}</span>
                </div>
              );
            })}
          </div>
        );
      })} */}
    </div>
  );
}
