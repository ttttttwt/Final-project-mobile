/**
 * Mock for expo-secure-store
 * Simulates secure storage for Jest tests using in-memory storage
 */

const storage = new Map();

export const setItemAsync = jest.fn((key, value) => {
  storage.set(key, value);
  return Promise.resolve();
});

export const getItemAsync = jest.fn((key) => {
  return Promise.resolve(storage.get(key) || null);
});

export const deleteItemAsync = jest.fn((key) => {
  storage.delete(key);
  return Promise.resolve();
});

// Clear storage between tests
export const _clearAll = () => {
  storage.clear();
};

export default {
  setItemAsync,
  getItemAsync,
  deleteItemAsync,
  _clearAll,
};
