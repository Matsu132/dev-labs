import type {Finding} from './lint.js';

type AddFinding = (code: Finding['code'], path: Finding['path'], message: Finding['message']) => void;
const size = /^(?:any|[1-9]\d*[xX][1-9]\d*)(?![\s\S])/;

export function lintIconMetadata(icons: unknown, path: string, add: AddFinding): void {
  if (!Array.isArray(icons)) {
    add('ICONS_ARRAY',path,'Expected an array of icon metadata');
    return;
  }
  for (const [index, row] of icons.entries()) {
    const entry = path + '[' + index + ']';
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      add('ICON_OBJECT',entry,'Expected an icon metadata object');
      continue;
    }
    const icon = row as Record<string, unknown>;
    if (typeof icon.src !== 'string' || !icon.src.trim()) {
      add('ICON_SRC',entry + '.src','Expected a nonblank source string');
    }
    if (Object.hasOwn(icon,'theme') && icon.theme !== 'light' && icon.theme !== 'dark') {
      add('ICON_THEME',entry + '.theme','Expected light or dark');
    }
    if (!Object.hasOwn(icon,'sizes')) continue;
    if (!Array.isArray(icon.sizes)) {
      add('ICON_SIZES',entry + '.sizes','Expected an array of icon sizes');
      continue;
    }
    for (const [sizeIndex, value] of icon.sizes.entries()) {
      if (typeof value !== 'string' || !size.test(value)) {
        add('ICON_SIZE',entry + '.sizes[' + sizeIndex + ']','Expected any or positive dimensions such as 48x48');
      }
    }
  }
}
