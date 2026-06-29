import React from 'react';
import ReactDOM from 'react-dom';
import { ConfigProvider } from 'antd';
import { App } from './App';
import 'antd/dist/antd.dark.less';
import '../../shared/styles/base.css';

ReactDOM.render(
  <ConfigProvider componentSize="small">
    <App />
  </ConfigProvider>,
  document.getElementById('root')
);
