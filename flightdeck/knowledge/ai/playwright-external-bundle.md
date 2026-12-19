# ⚠ playwright-core 不能打进插件 bundle

SUMMARY: tsdown 打包 playwright-core 会把内部 wasm/工具代码内联进 chunk，其中 ESM 作用域的 __dirname 引用运行时报 ReferenceError；必须 external + dependencies。
READ WHEN: when 插件运行时报 __dirname is not defined in ES module scope、或 Playwright 搜索工具报技术性错误

---

## 根因

- tsdown 默认把依赖打进 bundle。playwright-core 内部（wasm 加载、xdg-open 等工具代码）在 ESM 作用域引用 __dirname。
- 打包器只在部分模块作用域定义了局部 __dirname（用 import.meta.url），但 wasm 部分的作用域拿不到 → ReferenceError。
- 错误被 web_search 工具包装为 tool-error 返回给模型。

## 修复

1. tsdown.config.ts 加 `external: ['playwright-core']`——运行时从 node_modules 动态 import。
2. package.json 把 playwright-core 从 devDependencies 移到 dependencies（file: 依赖安装时 npm 会装到插件副本的 node_modules 里）。

## 注意

- 应用端 `npm install` 对 file: 依赖的变更可能报 "up to date" 不重新解析；需删除插件副本目录强制重装。
- ESM 解析：插件 dist 在 app/node_modules/fraq-plugin-ai-summary/dist，import('playwright-core') 从插件副本的 node_modules 解析。
