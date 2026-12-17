export function complexitySample(complexity: number) {
  const conditions = Array.from({ length: complexity - 1 }, (_, index) => [
    '  if (value === ' + String(index) + ') {',
    '    return true;',
    '  }',
  ].join('\n'));
  return ['function matches() {', '  const value = Date.now();', ...conditions, '  return false;', '}', 'matches();', ''].join('\n');
}
