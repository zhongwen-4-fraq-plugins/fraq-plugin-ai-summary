import { createColoredLogHandler } from '@fraqjs/color-log';
import { Context } from '@fraqjs/fraq';
import AiPlugin from '@fraqjs/plugin-ai';

import AiSummaryPlugin from '../src';

// 冒烟测试：对接一个真实的 Milky 协议端，机器人主人、群主或管理员先发送 zssm 开启，再发送 zssm <关键词> 验证。
// 需要已安装 @fraqjs/color-log，并将下面的 apiKey / baseURL 换成你自己的。
const ctx = Context.fromUrl('http://127.0.0.1:30001', {
  logHandler: createColoredLogHandler({ minLevel: 'debug' }),
});

ctx.install(AiPlugin, {
  providers: {
    xqapi: {
      sdk: '@ai-sdk/openai-compatible',
      options: { apiKey: 'sk-xxx', baseURL: 'https://xqapi.com/v1' },
      models: ['glm-5.4'],
    },
  },
  defaultModel: 'xqapi/glm-5.4',
});
ctx.install(AiSummaryPlugin);

ctx.start();

process.on('SIGINT', async () => {
  await ctx.stop();
  process.exit(0);
});
