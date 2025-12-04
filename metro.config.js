const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
// Get exclusionList in a Node-compatible way across versions
let exclusionList;
try {
  ({ exclusionList } = require('metro-config'));
} catch {
  try {
    exclusionList = require('metro-config/src/defaults/exclusionList');
  } catch {
    exclusionList = (list) => list; // graceful no-op fallback
  }
}

const isWin = process.platform === 'win32';
const isProd = process.env.NODE_ENV === 'production';
const heapSafe = process.env.METRO_HEAP_SAFE === '1';
const victoryEnabled = process.env.VICTORY_ENABLE === '1';

const config = getDefaultConfig(__dirname);

// Add support for environment variables
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Fix date-fns import resolution for React Native
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.resolver.alias = {
  'date-fns': 'date-fns/esm',
};

// Fix SVG duplicate registration issues
config.resolver.alias = {
  ...config.resolver.alias,
  'react-native-svg': require.resolve('react-native-svg'),
  // In development (e.g., Expo Go), alias victory-native to a tiny shim to avoid bundling heavy deps
  ...(victoryEnabled ? {} : { 'victory-native': path.resolve(__dirname, 'src/shims/victory-native-shim') }),
};

// Exclude large non-app folders from Metro (docs, cloud functions, tests, coverage, scripts)
try {
  config.resolver.blockList = exclusionList([
    /(^|[\/\\])docs[\/\\].*/,
    /(^|[\/\\])functions[\/\\].*/,
    /(^|[\/\\])__tests__[\/\\].*/,
    /(^|[\/\\])coverage[\/\\].*/,
    /(^|[\/\\])scripts[\/\\].*/,
  ]);
} catch {}

// Additional resolver configuration for better module resolution
config.resolver.unstable_enablePackageExports = false;
config.resolver.unstable_enableSymlinks = false;

// Ensure proper handling of environment variables
config.transformer.minifierConfig = {
  keep_fnames: isProd,
  mangle: {
    keep_fnames: isProd,
  },
};

// Enable inlineRequires to reduce peak memory during transforms
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: true,
  },
});

// Reduce parallelism on Windows to lower peak memory during transforms
if (isWin) {
  config.maxWorkers = 1;
}

// Add error handling for symbolication
const existingServer = config.server || {};
config.server = {
  ...existingServer,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      try {
        return middleware(req, res, next);
      } catch (error) {
        console.warn('Metro middleware error:', error.message);
        if (res.headersSent) {
          return;
        }
        res.status(500).json({ error: 'Internal server error' });
      }
    };
  },
};

// Fix symbolication issues with proper error handling
config.symbolicator = {
  customizeFrame: (frame) => {
    try {
      if (frame && frame.file && frame.file.includes('node_modules')) {
        return {
          ...frame,
          collapse: true,
        };
      }
      return frame;
    } catch (error) {
      console.warn('Symbolication frame error:', error.message);
      return frame || {};
    }
  },
};

module.exports = config;
