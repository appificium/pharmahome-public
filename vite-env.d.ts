/// <reference types="vite/client" />

import type { ServerInstanceConfig } from './services/instanceConfig';

declare global {
  interface Window {
    __PHARMAHOME_CONFIG__?: ServerInstanceConfig;
  }
}
