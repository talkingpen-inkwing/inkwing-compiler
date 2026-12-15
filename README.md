# @inkwing/compiler

Board-independent compiler for Inkwing's restricted TypeScript subset. It accepts scalar `bool`, `u16`, and `u32` programs with static named imports and emits an S9KE program section plus linker/debug metadata.

The package exposes parsing, checking, IR lowering, module linking, relocation, source maps, and a source-level reference evaluator. Instruction encoding is provided by the exact runtime dependency `@inkwing/engine@0.1.0`; the compiler does not carry a second encoder implementation.

## Install

Node.js 22.18 or newer is required.

```sh
npm install @inkwing/compiler
```

## Package API

```js
import { writeFile } from 'node:fs/promises';
import { compile } from '@inkwing/compiler';

const artifact = compile('function main():u16 { return 42; }', {
  file: 'main.ts',
});

await writeFile('program.bin', artifact.bytes);
console.log(artifact.report, artifact.symbols, artifact.sourceMap);
```

`compileModules` accepts a caller-owned module loader for relative modules and explicitly supplied source packages. The package never reads host packages or target firmware implicitly. `@inkwing/compiler/encoder` is a compatibility re-export of the engine encoder; new consumers may import `@inkwing/engine/compiler/encoder.js` directly.

## CLI

```sh
npx s9c src/main.ts --out build/main
```

The output directory contains:

- `program.bin`: little-endian program-section bytes generated from the user's source.
- `program.s9obj`: linked words, relocations, and symbols.
- `ir.json`, `symbols.json`, and `source-map.json`: compiler/debug metadata.
- `memory-map.json` and `build-report.json`: layout, hashes, module inputs, and reproducibility metadata.

These files are compiler outputs, not a bootable image. Startup headers, board memory policy, resources, firmware assembly, and image packing belong to a platform tool. The compiler tarball contains no VM, ROM, firmware, board definition, or prebuilt program binary. Its broader `@inkwing/engine` dependency remains a separate package; compiler code imports only the encoder subpath.

## Release provenance and differences

The compiler implementation is aligned with the reviewed compiler sources on public Inkwing Core `main` at commit `f9cddcc10e9a1e280a44de79ce9244ab83b2a42a`. The standalone package adds only the package entry point, CLI, release metadata, and package-boundary tests.

Two experimental behaviors from the earlier standalone snapshot are intentionally not released: block-local stack-slot compaction and stack layouts above RAM word `0x0fff`. Omitting them keeps code generation and layout validation identical to the public Core compiler. Core's VM adapter and VM differential suite are also outside this package; release verification instead covers the reviewed fixed encoder vectors, source-level compiler tests, and a clean tarball install that compiles through both the API and CLI.

## Development and release checks

```sh
npm ci
npm run check
npm test
```

`npm test` builds the package, runs compiler regressions, creates an npm tarball in a temporary directory, rejects out-of-scope release files, installs the tarball into a clean project, and exercises the installed API and CLI. Generated tarballs and binaries are never written to tracked paths.
