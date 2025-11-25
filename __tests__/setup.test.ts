/**
 * Sample Test - Verify Jest Setup
 *
 * This test ensures that the Jest configuration is working correctly.
 * It should pass immediately to confirm the test environment is ready.
 */

describe('Jest Setup Verification', () => {
  it('should run basic math operations', () => {
    expect(1 + 1).toBe(2);
    expect(2 * 3).toBe(6);
  });

  it('should handle async operations', async () => {
    const promise = Promise.resolve('success');
    await expect(promise).resolves.toBe('success');
  });

  it('should mock functions', () => {
    const mockFn = jest.fn();
    mockFn('test');
    expect(mockFn).toHaveBeenCalledWith('test');
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should work with arrays and objects', () => {
    const arr = [1, 2, 3];
    const obj = { name: 'test', value: 42 };

    expect(arr).toContain(2);
    expect(arr).toHaveLength(3);
    expect(obj).toHaveProperty('name', 'test');
    expect(obj).toMatchObject({ value: 42 });
  });
});
