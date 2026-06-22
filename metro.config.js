// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// @tensorflow/tfjs-react-native statically imports `react-native-fs` (only used
// by bundleResourceIO, which we never call). Redirect it to a local stub so
// Metro can bundle without the native module.
const reactNativeFsStub = path.resolve(__dirname, 'src/stubs/react-native-fs.js');
const originalResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react-native-fs') {
    return { type: 'sourceFile', filePath: reactNativeFsStub };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
