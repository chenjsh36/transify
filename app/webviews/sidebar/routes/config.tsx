import React from 'react';
import Layout from '../pages/Layout';
import Add from '../pages/Add';
import Search from '../pages/Search';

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
    component: Layout,
    routes: [
      {
        path: '/sidebar/add',
        component: Add,
      },
      {
        path: '/sidebar/search',
        component: Search,
      },
    ],
  },
  {
    path: '*',
    redirectTo: '/sidebar/add',
  },
];
