const path = require('path');

module.exports = {
  entry: {
    sidebar: path.join(__dirname, 'app', 'webviews', 'sidebar', 'index.tsx'),
    'translation-status': path.join(__dirname, 'app', 'webviews', 'translationStatus', 'index.tsx'),
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.css'],
  },
  devtool: 'inline-source-map',
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
      {
        test: /\.less$/,
        use: [{
          loader: 'style-loader',
        }, {
          loader: 'css-loader', // translates CSS into CommonJS
        }, {
          loader: 'less-loader', // compiles Less to CSS
          options: {
            lessOptions: { // 如果使用less-loader@5，请移除 lessOptions 这一级直接配置选项。
              modifyVars: {
                'primary-color': '#1DA57A',
                'link-color': '#1DA57A',
                'body-background': 'rgba(0,0,0,0)'
              },
              javascriptEnabled: true,
            },
          },
        }],
      }
    ],
  },
  output: {
    filename: '[name].js',
    path: path.resolve(__dirname, 'out', 'app'),
    clean: true,
  }
};
