# ⚠ Bing 搜索必须走首页搜索框提交，不能直接 GET 搜索 URL

SUMMARY: Playwright 抓 Bing 结果时，直接 goto 搜索 URL（带/不带 mkt 参数）会被市场参数干扰返回无关结果；先访问 cn.bing.com 首页、在 #sb_form_q 输入并回车提交，则始终返回正确结果。
READ WHEN: when Bing/Playwright 搜索结果与查询词不相关、或搜索结果质量突然变差

---

## 现象

- `pr是什么药` 直接 GET `bing.com/search?q=...` 返回 Premiere 剪辑教程（zh-CN 市场 50% 概率），en-US 市场返回无关结果。
- 模拟真实用户路径（cn.bing.com 首页 → #sb_form_q 输入 → Enter）100% 返回普瑞巴林相关结果。

## 修复（src/search.ts PlaywrightProvider）

```ts
await page.goto('https://cn.bing.com', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2_000);
await page.fill('#sb_form_q', query);
await page.press('#sb_form_q', 'Enter');
await page.waitForLoadState('domcontentloaded').catch(() => undefined);
await page.waitForTimeout(4_000);
```

之前的多市场合并（zh-CN + en-US）已删除——首页路径不需要。

## 其他

- 提交后等 4 秒让页面渲染完成，再等 `#b_results li.b_algo h2 a` 选择器。
- 双市场合并逻辑和 looksIrrelevant 已一并移除（不再需要）。
