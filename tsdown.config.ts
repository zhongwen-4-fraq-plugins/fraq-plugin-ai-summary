import { defineConfig } from 'tsdown';

export default defineConfig({
  // playwright-core 不能打包：内部 wasm/工具代码在 ESM 作用域用 __dirname 会报错
  external: ['playwright-core'],
  entry: 'src/index.ts',
  dts: true,
});
