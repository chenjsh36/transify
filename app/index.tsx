import React from 'react';
import ReactDOM from 'react-dom';
import { ConfigProvider } from 'antd';
import { App } from './pages/App';
import 'antd/dist/antd.dark.less';
import './index.css';

ReactDOM.render(
  <ConfigProvider componentSize="small">
    <App />
  </ConfigProvider>,
  document.getElementById('root')
);
