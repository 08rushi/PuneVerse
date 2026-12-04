/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const repoRoot = path.resolve(__dirname, '..', '..');

const contractSuite = path.join(__dirname, 'run_world_contract_tests.ts');
const config = ts.getParsedCommandLineOfConfigFile(
  path.join(repoRoot, 'tsconfig.json'),
  { incremental: false, noEmit: true },
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    },
  },
);
const diagnostics = [
  ...config.errors,
  ...ts.getPreEmitDiagnostics(ts.createProgram([contractSuite], config.options)),
];
if (diagnostics.length > 0) {
  throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: () => repoRoot,
    getCanonicalFileName: (filename) => filename,
    getNewLine: () => '\n',
  }));
}

require.extensions['.ts'] = function transpileTs(mod, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      strict: true,
    },
  });
  if (result.diagnostics && result.diagnostics.length > 0) {
    const formatted = ts.formatDiagnosticsWithColorAndContext(result.diagnostics, {
      getCurrentDirectory: () => repoRoot,
      getCanonicalFileName: (f) => f,
      getNewLine: () => '\n',
    });
    throw new Error(`TypeScript transpile diagnostics in ${filename}:\n${formatted}`);
  }
  return mod._compile(result.outputText, filename);
};

require('./run_logic_tests.ts');
require(contractSuite);
