import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const packageRoot = new URL('../', import.meta.url);

test('the npm tarball is board-free and works from a clean install', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'inkwing-compiler-package-'));
  try {
    const packed = JSON.parse(execFileSync('npm', [
      'pack', '--json', '--pack-destination', directory,
    ], { cwd: packageRoot, encoding: 'utf8' }))[0];
    const paths = packed.files.map(({ path }) => path);

    assert.ok(paths.includes('dist/index.js'));
    assert.ok(paths.includes('scripts/s9c.mjs'));
    assert.ok(paths.includes('README.md'));
    assert.ok(paths.includes('LICENSE'));
    assert.equal(paths.some(path => /(?:^|\/)(?:firmware|rom|vm|board|analysis)(?:\/|$)/i.test(path)), false);
    assert.equal(paths.some(path => /\.(?:bin|rom|wasm)$/i.test(path)), false);
    assert.equal(paths.some(path => /^(?:compiler|examples|tests)\//.test(path)), false);

    await writeFile(join(directory, 'package.json'), '{"private":true}\n');
    execFileSync('npm', [
      'install', '--ignore-scripts', '--no-audit', '--no-fund', packed.filename,
    ], { cwd: directory, stdio: 'pipe' });

    execFileSync(process.execPath, ['--input-type=module', '-e', `
      import assert from 'node:assert/strict';
      import { compile } from '@inkwing/compiler';
      import { enc } from '@inkwing/compiler/encoder';
      const artifact = compile('function main():u16{return 42;}');
      assert.ok(artifact.bytes instanceof Uint8Array);
      assert.ok(artifact.bytes.length > 0);
      assert.deepEqual(enc.imm(2, 42), [0xda2a, 0xc200]);
    `], { cwd: directory, stdio: 'pipe' });

    const source = join(directory, 'main.ts');
    const output = join(directory, 'output');
    const cli = join(directory, 'node_modules', '.bin', process.platform === 'win32' ? 's9c.cmd' : 's9c');
    await writeFile(source, 'function main():u16{return 42;}\n');
    execFileSync(cli, [source, '--out', output], {
      cwd: directory,
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });

    const binary = await readFile(join(output, 'program.bin'));
    const report = JSON.parse(await readFile(join(output, 'build-report.json'), 'utf8'));
    assert.ok(binary.length > 0);
    assert.equal(report.codeBytes, binary.length);
    assert.equal(report.bootable, false);
    assert.equal(report.romBindings, false);
    assert.equal(report.sourceFile, source);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
