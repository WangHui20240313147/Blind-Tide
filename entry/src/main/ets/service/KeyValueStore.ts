/**
 * 键值存储抽象（抽象类，保证运行时也有导出）
 * ------------------------------------------------------------------
 * 存档逻辑只依赖这个抽象，不直接依赖 @ohos.data.preferences，
 * 因此单元测试可以用内存 Mock 或「必定失败」的 Mock 替换真实存储，
 * 从而覆盖正常、边界、异常三类情况。
 */
export abstract class KeyValueStore {
  /** 读取字符串，缺失时返回 defaultValue */
  abstract getString(key: string, defaultValue: string): Promise<string>;

  /** 写入字符串 */
  abstract putString(key: string, value: string): Promise<void>;

  /** 删除键 */
  abstract deleteKey(key: string): Promise<void>;
}
