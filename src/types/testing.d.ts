declare module '@testing-library/react-native' {
  export const render: (...args: any[]) => any;
  export type RenderOptions = any;
}

declare module 'react-test-renderer' {
  export const act: (...args: any[]) => Promise<void>;
}

