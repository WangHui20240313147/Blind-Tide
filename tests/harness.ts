/**
 * 极简测试框架：不依赖任何第三方断言库，直接输出「用例表 + 统计」。
 * 每条用例记录：类别（正常/边界/异常）、Mock 输入、预期、实际、结论。
 */

export class TestRecord {
  id: string = '';
  category: string = '';
  name: string = '';
  mockInput: string = '';
  expected: string = '';
  actual: string = '';
  pass: boolean = false;

  constructor(id: string, category: string, name: string, mockInput: string, expected: string, actual: string) {
    this.id = id;
    this.category = category;
    this.name = name;
    this.mockInput = mockInput;
    this.expected = expected;
    this.actual = actual;
    this.pass = expected === actual;
  }
}

export class Harness {
  records: TestRecord[] = [];

  check(id: string, category: string, name: string, mockInput: string, expected: string, actual: string): void {
    this.records.push(new TestRecord(id, category, name, mockInput, expected, actual));
  }

  /** 断言「抛出指定错误码」，用于异常用例 */
  expectErrorCode(id: string, category: string, name: string, mockInput: string,
    expectedCode: string, fn: () => void): void {
    let actual: string = '(没有抛出异常)';
    try {
      fn();
    } catch (e) {
      const err: Error = e as Error;
      const code: string = (e as Record<string, string>)['code'];
      actual = code === undefined ? 'Error:' + err.message : code;
    }
    this.check(id, category, name, mockInput, expectedCode, actual);
  }

  report(): number {
    console.log('\n========== 用例明细 ==========');
    for (let i = 0; i < this.records.length; i++) {
      const r: TestRecord = this.records[i];
      console.log('[' + (r.pass ? 'PASS' : 'FAIL') + '] ' + r.id + ' [' + r.category + '] ' + r.name);
      console.log('        输入: ' + r.mockInput);
      console.log('        预期: ' + r.expected);
      console.log('        实际: ' + r.actual);
    }
    let pass: number = 0;
    let normal: number = 0;
    let edge: number = 0;
    let abnormal: number = 0;
    let failedNormal: number = 0;
    let failedEdge: number = 0;
    let failedAbnormal: number = 0;
    for (let i = 0; i < this.records.length; i++) {
      const r: TestRecord = this.records[i];
      if (r.pass) {
        pass++;
      }
      if (r.category === '正常') {
        normal++;
        if (!r.pass) {
          failedNormal++;
        }
      } else if (r.category === '边界') {
        edge++;
        if (!r.pass) {
          failedEdge++;
        }
      } else {
        abnormal++;
        if (!r.pass) {
          failedAbnormal++;
        }
      }
    }
    console.log('\n========== 统计 ==========');
    console.log('正常用例: ' + (normal - failedNormal) + '/' + normal + ' 通过');
    console.log('边界用例: ' + (edge - failedEdge) + '/' + edge + ' 通过');
    console.log('异常用例: ' + (abnormal - failedAbnormal) + '/' + abnormal + ' 通过');
    console.log('总计: ' + pass + '/' + this.records.length + ' 通过');
    return this.records.length - pass;
  }
}
