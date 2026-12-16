import { toCentavos, formatPHP } from './money';

describe('money', () => {
  it('converts decimal strings to exact centavos', () => {
    expect(toCentavos('5000.01')).toBe(500001);
    expect(toCentavos('1250.5')).toBe(125050);
    expect(toCentavos('0.1')).toBe(10);
  });
  it('formats pesos with grouping and 2 decimals', () => {
    expect(formatPHP('12500')).toBe('₱12,500.00');
    expect(formatPHP('3480.5')).toBe('₱3,480.50');
  });
});
