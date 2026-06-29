import React from 'react';
import { Route, Redirect } from 'react-router-dom';
import { RouteConfig } from './config';

export const RouteWithSubRoutes = (route: RouteConfig) => {
  if (route.component) {
    return (
      <Route path={route.path} exact={route.exact}>
        <route.component routes={route.routes} />
      </Route>
    );
  }
  return <Redirect path={route.path} to={route.redirectTo as string} exact={route.exact} />;
};
