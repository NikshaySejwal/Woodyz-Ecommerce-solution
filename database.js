(() => {
  const PREFIX = 'woodyz-db:';

  window.WOODYZ_DB = {
    get(collection, fallback = null) {
      try {
        const value = localStorage.getItem(`${PREFIX}${collection}`);
        return value === null ? fallback : JSON.parse(value);
      } catch (error) {
        return fallback;
      }
    },

    put(collection, value) {
      localStorage.setItem(`${PREFIX}${collection}`, JSON.stringify(value));
      return value;
    },

    delete(collection) {
      localStorage.removeItem(`${PREFIX}${collection}`);
    },

    has(collection) {
      return localStorage.getItem(`${PREFIX}${collection}`) !== null;
    },

    getKey(key, fallback = null) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch (error) {
        return fallback;
      }
    },

    deleteKey(key) {
      localStorage.removeItem(key);
    }
  };
})();
