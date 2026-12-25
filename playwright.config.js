import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'tests/e2e',
  timeout:60000,
  expect:{timeout:15000},
  fullyParallel:true,
  workers:2,
  reporter:'list',
  forbidOnly:Boolean(process.env.CI),
  use:{
    baseURL:'http://127.0.0.1:4179',
    viewport:{width:1280,height:800},
    trace:'retain-on-failure',
    launchOptions:{
      // Software rendering, so tests also run on machines without a GPU.
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
      executablePath:process.env.CHROMIUM_PATH||undefined,
    },
  },
  webServer:{command:'npx vite --host 127.0.0.1 --port 4179 --strictPort',url:'http://127.0.0.1:4179',reuseExistingServer:!process.env.CI},
});
