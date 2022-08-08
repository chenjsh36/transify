import React, { useState } from 'react';
import { Switch, useHistory, useLocation } from 'react-router-dom';
import { Menu, MenuProps } from 'antd';
import { VSCodePanels, VSCodePanelTab, VSCodePanelView } from '@vscode/webview-ui-toolkit/react';
import { RouteWithSubRoutes } from '../../routes/RouteWithSubRoutes';
import { RouteConfigComponentProps } from '../../routes/config';

const menuItems: MenuProps['items'] = [
  {
    label: 'Add',
    key: 'add',
  },
  {
    label: 'Search',
    key: 'search',
  },
];

/**
 *
 * @param param0
 * @returns
 */
const Sidebar: React.FC<RouteConfigComponentProps> = ({ routes }) => {
  const history = useHistory();
  const location = useLocation();
  const [curView, setCurView] = useState<'add' | 'search'>(
    location.pathname.indexOf('add') >= 0 ? 'add' : 'search'
  );

  const onPannelChange = (event: any) => {
    const newCurView = event?.target?.activeid;
    const oldCurView = curView;
    if (newCurView === oldCurView) {
      return;
    }
    setCurView(newCurView);
    history.push(`/sidebar/${newCurView}`);
  };

  return (
    <div>
      {/* <VSCodePanels aria-label="Default" activeid={curView} onChange={onPannelChange}>
        <VSCodePanelTab id="add">Add</VSCodePanelTab>
        <VSCodePanelTab id="search">Search</VSCodePanelTab>
        <VSCodePanelView id="add"></VSCodePanelView>
        <VSCodePanelView id="search"></VSCodePanelView>
      </VSCodePanels> */}
      <Switch>
        {routes!.map((route, i) => (
          <RouteWithSubRoutes key={i} {...route} />
        ))}
      </Switch>
    </div>
  );
};

export default Sidebar;
