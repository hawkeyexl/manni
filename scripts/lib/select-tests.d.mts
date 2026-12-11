export function selectTests(
  changed: string[],
  builtBinTests: string[],
): { all: true } | { all: false; alsoRun: string[] };
export function spawnsBuiltBin(text: string): boolean;
