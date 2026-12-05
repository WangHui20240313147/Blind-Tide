/**
 * 测试入口：先跑剧情引擎用例，再跑存档用例，最后输出汇总。
 * 任何用例失败都会让进程以非 0 退出，便于 CI 使用。
 */
import { Harness } from './harness';
import { runStoryTests } from './story.test';
import { runSaveTests } from './save.test';

declare const process: { exitCode: number };

async function main(): Promise<void> {
  const h: Harness = new Harness();
  console.log('== 剧情引擎 / 核心业务逻辑 ==');
  runStoryTests(h);
  console.log('== 存档 / 档案 / 成就 ==');
  await runSaveTests(h);
  const failed: number = h.report();
  if (failed > 0) {
    process.exitCode = 1;
    console.log('\n存在失败用例：' + failed);
  } else {
    console.log('\n全部用例通过 ✔');
  }
}

main();
