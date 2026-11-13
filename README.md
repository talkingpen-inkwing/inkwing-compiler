# inkwing-compiler

独立的 S9KE 交叉编译器。实现用 TypeScript；输入是用于固件的受限 TS（例如 `u16`、`u32`、`bool` 和静态具名导入）。不依赖板仓、VM、原厂 ROM 或固件库。

- `@inkwing/compiler` 提供 `compile`、`compileModules`、诊断与参考求值器；编译库由调用者提供源码、模块解析和目标布局，可供 Node 与浏览器共用。
- 编译结果包含程序字节、重定位、符号、源码映射和栈布局。`program.bin` 是程序段；启动头、SPI 镜像、资源布局和构建清单由平台打包器生成。
- `@inkwing/compiler/encoder` 和两个 ISA 子路径为平台原生绑定及指令实验提供编码接口。固件应用依赖目标固件源码库，宿主构建工具才调用编译器。

```sh
npm ci
npm run check
npm test
npm run build
node scripts/s9c.mjs examples/c1/addresses.ts --out build/addresses
```

基线取自同级内部仓 `inkwing-mmc-v2` 的 `internal-s35-s37-baseline`（`7923d9438eccc302500fa51005bcccf79040d283`），保留该版编译器的局部栈槽复用和高地址栈选项。VM 差分入口仍由原工程保留。现有平台和 S35–S37 构建尚未切换到本包。
