const path = require('path');
const createFieldTransformer = require('./field-descriptions');

const isDev = process.env.NODE_ENV === 'development';

const scriptRule = (engine) => {
  const loader = require.resolve('ts-loader');
  const options = {
    transpileOnly: true,
    getCustomTransformers: () => ({ before: [createFieldTransformer()] }),
  };
  const scripts = { loader, options };

  if (!engine) {
    return scripts;
  }

  return {
    oneOf: [
      {
        include: engine,
        loader,
        options: {
          ...options,
          instance: 'engine',
          configFile: path.resolve(engine, '../tsconfig.esm.json'),
          getCustomTransformers: () => ({
            before: [createFieldTransformer(engine)],
          }),
        },
      },
      scripts,
    ],
  };
};

module.exports = (engine) => ({
  mode: 'none',

  externals: {
    react: 'React',
    'react/jsx-runtime': 'ReactJSXRuntime',
    'react-dom': 'ReactDOM',
    i18next: 'i18next',
    'react-i18next': 'ReactI18next',
    dayjs: 'dayjs',
    antd: 'antd',
  },

  devtool: isDev ? 'eval' : false,

  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx'],
  },

  module: {
    rules: [
      {
        test: /\.(j|t)s(x?)$/,
        exclude: [/node_modules/, /[\\/]packages[\\/][^\\/]+[\\/]build[\\/]/],
        ...scriptRule(engine),
      },
      {
        test: /\.css$/i,
        use: [
          {
            loader: require.resolve('style-loader'),
          },
          {
            loader: require.resolve('css-loader'),
            options: {
              modules: {
                auto: /\.module\.css$/,
                localIdentName: '[name]__[local]--[hash:base64:5]',
                namedExport: true,
                exportLocalsConvention: 'as-is',
              },
            },
          },
        ],
      },
    ],
  },
});
