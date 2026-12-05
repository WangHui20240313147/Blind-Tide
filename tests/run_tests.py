#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Node 单元测试执行脚本
------------------------------------------------------------------
ArkTS 工程里的 import 不带扩展名（DevEco 编译要求），而 Node 的 ESM 必须带扩展名。
因此脚本会把 ets 源码与 tests 目录镜像到 tests/.build，并批量补全 .ts 后缀，
然后在 Node 22 的类型剥离（--experimental-transform-types）模式下直接运行。

用法：
    python3 tests/run_tests.py
"""
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "tests", ".build")
ETS_SRC = os.path.join(ROOT, "entry", "src", "main", "ets")
TESTS_SRC = os.path.join(ROOT, "tests")

IMPORT_RE = re.compile(r"(from\s+')([^']+)(')")


def rewrite_imports(path):
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()

    def repl(m):
        prefix, spec, suffix = m.group(1), m.group(2), m.group(3)
        if spec.endswith(".ts") or spec.endswith(".js") or spec.endswith(".json"):
            return prefix + spec + suffix
        if spec.startswith("."):
            return prefix + spec + ".ts" + suffix
        return m.group(0)

    new_text = IMPORT_RE.sub(repl, text)
    if new_text != text:
        with open(path, "w", encoding="utf-8") as f:
            f.write(new_text)


def mirror(src, dst):
    for item in os.listdir(src):
        if item in (".build", "__pycache__"):
            continue
        s = os.path.join(src, item)
        d = os.path.join(dst, item)
        if os.path.isdir(s):
            os.makedirs(d, exist_ok=True)
            mirror(s, d)
        elif item.endswith(".ts"):
            shutil.copy2(s, d)


def main():
    if os.path.isdir(BUILD):
        shutil.rmtree(BUILD)
    os.makedirs(os.path.join(BUILD, "entry", "src", "main", "ets"))
    os.makedirs(os.path.join(BUILD, "tests"))

    mirror(ETS_SRC, os.path.join(BUILD, "entry", "src", "main", "ets"))
    mirror(TESTS_SRC, os.path.join(BUILD, "tests"))

    for root, _, files in os.walk(BUILD):
        for name in files:
            if name.endswith(".ts"):
                rewrite_imports(os.path.join(root, name))

    cmd = [
        "node",
        "--experimental-transform-types",
        "--no-warnings",
        os.path.join("tests", ".build", "tests", "runTests.ts"),
    ]
    print("$ " + " ".join(cmd))
    result = subprocess.run(cmd, cwd=ROOT)
    sys.exit(result.returncode)


if __name__ == "__main__":
    main()
