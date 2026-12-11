# ⚠ GitHub Release 多行说明不要走 GITHUB_OUTPUT

SUMMARY: GitHub Actions 的 GITHUB_OUTPUT 多行块用「key<<定界符」结构，正文里出现反引号、定界符重复或格式异常会报 Matching delimiter not found；多行文本直接写文件后用 body_path 传给 release action。
READ WHEN: when 写自动生成 Release 说明、多行输出步骤，或排查 delimiters/output 报错

---

## 规则

- 单行输出（版本号、sha）可以放心用 `echo "k=v" >> $GITHUB_OUTPUT`。
- 多行文本：写入临时文件，action 里用 `body_path: 文件`（softprops/action-gh-release 支持）。
- 失败案例：`echo 'body<<SECTION_BODY'` + `cat body.md` 组合，在步骤名含中文时偶发定界符匹配失败（Invalid value. Matching delimiter not found）。

## 其他要点

- workflow_run 触发的运行 checkout 出来的是默认分支代码，要拿上游 run 的 commit，用 `github.event.workflow_run.head_sha` 或先 checkout 再按需取。
- 「从上一次成功发布取范围」：用 API 过滤 `actions/workflows/<file>/runs?status=success`，排除本次 run id 后取第一条的 head_sha；没有任何成功 run 时回退到仓库首个 commit。
- npm 发布幂等：publish 失败后先用 registry 端点确认版本是否已存在，存在则视为成功（透明日志 5xx 重试后最常见的场景就是「已传上但 tlog 失败」）。
- 说明生成逻辑放独立 `.cjs` 脚本（`.github/scripts/`），本地 `node` 直接跑就能验证，比 heredoc 内嵌可靠得多；注意项目 `type: module`，本地验证要存成 `.cjs`。
