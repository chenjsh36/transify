import React from 'react';
import Sidebar from '../pages/Sidebar';
import SidebarAdd from '../pages/SidebarAdd';
import SidebarSearch from '../pages/SidebarSearch';

export type RouteConfigComponentProps = Pick<RouteConfig, 'routes'>;

export type RouteConfig = {
  path: string;
  component?: React.ComponentType<RouteConfigComponentProps>;
  exact?: boolean;
  redirectTo?: string;
  routes?: RouteConfig[];
};

export const routes: RouteConfig[] = [
  {
    path: '/',
    exact: true,
    redirectTo: '/sidebar/add',
  },
  {
    path: '/sidebar',
    component: Sidebar,
    routes: [
      {
        path: '/sidebar/add',
        component: SidebarAdd,
      },
      {
        path: '/sidebar/search',
        component: SidebarSearch,
      },
    ],
  },
  {
    path: '*',
    redirectTo: '/sidebar/add',
  },
];
