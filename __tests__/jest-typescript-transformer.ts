import * as ts from "typescript";

export function process(
  sourceText: string,
  sourcePath: string,
): {
  code: string;
  map?: string;
} {
  const result = ts.transpileModule(sourceText, {
    fileName: sourcePath,
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
      esModuleInterop: true,
      sourceMap: true,
    },
    reportDiagnostics: true,
  });

  const errors = result.diagnostics?.filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );
  if (errors?.length) {
    const message = ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: (fileName) => fileName,
      getCurrentDirectory: () => ts.sys.getCurrentDirectory(),
      getNewLine: () => "\n",
    });
    throw new Error(message);
  }

  return {
    code: result.outputText,
    ...(result.sourceMapText ? { map: result.sourceMapText } : {}),
  };
}

export default { process };
