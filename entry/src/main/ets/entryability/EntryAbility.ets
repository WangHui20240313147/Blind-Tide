/**
 * 应用入口 Ability
 * onCreate 中初始化持久化服务（用户首选项），onWindowStageCreate 中加载首页，
 * 并把窗口设为沉浸式，让剧情页的墨青底色铺满整屏。
 */
import { AbilityConstant, UIAbility, Want } from '@kit.AbilityKit';
import { hilog } from '@kit.PerformanceAnalysisKit';
import { window } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { GameService } from '../service/GameService';

const TAG: string = 'MistHarbor';
const DOMAIN: number = 0x0000;

export default class EntryAbility extends UIAbility {
  onCreate(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    hilog.info(DOMAIN, TAG, 'onCreate');
    // 存储初始化失败不能阻塞 UI，失败时存档相关操作会抛 NOT_INIT 由页面提示
    GameService.getInstance().init(this.context).catch((err: BusinessError) => {
      hilog.error(DOMAIN, TAG, 'init storage failed: %{public}s', JSON.stringify(err));
    });
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    windowStage.loadContent('pages/Index', (err: BusinessError) => {
      if (err.code) {
        hilog.error(DOMAIN, TAG, 'loadContent failed: %{public}s', JSON.stringify(err));
        return;
      }
      hilog.info(DOMAIN, TAG, 'loadContent succeeded');
    });
    try {
      const win: window.Window = windowStage.getMainWindowSync();
      win.setWindowLayoutFullScreen(true).catch((err: BusinessError) => {
        hilog.warn(DOMAIN, TAG, 'set full screen failed: %{public}s', JSON.stringify(err));
      });
      const bar: window.SystemBarProperties = {
        statusBarColor: '#0B1A20',
        statusBarContentColor: '#E8F1F2',
        navigationBarColor: '#0B1A20',
        navigationBarContentColor: '#E8F1F2'
      };
      win.setWindowSystemBarProperties(bar).catch((err: BusinessError) => {
        hilog.warn(DOMAIN, TAG, 'set system bar failed: %{public}s', JSON.stringify(err));
      });
    } catch (e) {
      hilog.warn(DOMAIN, TAG, 'window config failed');
    }
  }

  onWindowStageDestroy(): void {
    hilog.info(DOMAIN, TAG, 'onWindowStageDestroy');
  }

  onForeground(): void {
    hilog.info(DOMAIN, TAG, 'onForeground');
  }

  onBackground(): void {
    hilog.info(DOMAIN, TAG, 'onBackground');
  }

  onDestroy(): void {
    hilog.info(DOMAIN, TAG, 'onDestroy');
  }
}
