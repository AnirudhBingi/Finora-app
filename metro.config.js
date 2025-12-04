const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for environment variables
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Fix date-fns import resolution for React Native
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.resolver.alias = {
  'date-fns': 'date-fns/esm',
};

// Additional resolver configuration for better module resolution
config.resolver.unstable_enablePackageExports = false;
config.resolver.unstable_enableSymlinks = false;

// Ensure proper handling of environment variables
config.transformer.minifierConfig = {
  keep_fnames: true,
  mangle: {
    keep_fnames: true,
  },
};

// Add error handling for symbolication
config.server = {
  ...config.server,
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
