// ===================================================
// AI CS Tracker Pro — IndexedDB Wrapper
// Promise-based CRUD for all data stores
// ===================================================

const TrackerDB = (() => {
  const DB_NAME = 'AICSTrackerDB';
  const DB_VERSION = 1;
  let db = null;

  const STORES = {
    tasks: { keyPath: 'id', indexes: ['subject', 'status', 'dueDate'] },
    sessions: { keyPath: 'id', indexes: ['subject', 'startTime', 'type'] },
    expenses: { keyPath: 'id', indexes: ['category', 'date'] },
    skills: { keyPath: 'id', indexes: ['category', 'name'] },
    habits: { keyPath: 'id', indexes: ['name'] },
    timetable: { keyPath: 'id', indexes: ['day', 'slot'] },
    notes: { keyPath: 'id', indexes: ['title', 'createdAt'] },
    mood: { keyPath: 'id', indexes: ['date'] },
    coding: { keyPath: 'id', indexes: ['platform', 'date', 'difficulty'] },
    interviews: { keyPath: 'id', indexes: ['date', 'topic'] }
  };

  function open() {
    return new Promise((resolve, reject) => {
      if (db) { resolve(db); return; }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (e) => {
        const database = e.target.result;
        Object.entries(STORES).forEach(([name, config]) => {
          if (!database.objectStoreNames.contains(name)) {
            const store = database.createObjectStore(name, { keyPath: config.keyPath });
            config.indexes.forEach(idx => store.createIndex(idx, idx, { unique: false }));
          }
        });
      };
      request.onsuccess = (e) => { db = e.target.result; resolve(db); };
      request.onerror = (e) => reject(e.target.error);
    });
  }

  function tx(storeName, mode = 'readonly') {
    return open().then(database => {
      const transaction = database.transaction(storeName, mode);
      return transaction.objectStore(storeName);
    });
  }

  function add(storeName, data) {
    if (!data.id) data.id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substr(2);
    if (!data.createdAt) data.createdAt = new Date().toISOString();
    return new Promise((resolve, reject) => {
      tx(storeName, 'readwrite').then(store => {
        const req = store.add(data);
        req.onsuccess = () => resolve(data);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function put(storeName, data) {
    data.updatedAt = new Date().toISOString();
    return new Promise((resolve, reject) => {
      tx(storeName, 'readwrite').then(store => {
        const req = store.put(data);
        req.onsuccess = () => resolve(data);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function get(storeName, id) {
    return new Promise((resolve, reject) => {
      tx(storeName).then(store => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function getAll(storeName) {
    return new Promise((resolve, reject) => {
      tx(storeName).then(store => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function remove(storeName, id) {
    return new Promise((resolve, reject) => {
      tx(storeName, 'readwrite').then(store => {
        const req = store.delete(id);
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function clear(storeName) {
    return new Promise((resolve, reject) => {
      tx(storeName, 'readwrite').then(store => {
        const req = store.clear();
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function query(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
      tx(storeName).then(store => {
        const index = store.index(indexName);
        const req = index.getAll(value);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function queryRange(storeName, indexName, lower, upper) {
    return new Promise((resolve, reject) => {
      tx(storeName).then(store => {
        const index = store.index(indexName);
        const range = IDBKeyRange.bound(lower, upper);
        const req = index.getAll(range);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function count(storeName) {
    return new Promise((resolve, reject) => {
      tx(storeName).then(store => {
        const req = store.count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e.target.error);
      });
    });
  }

  async function exportAll() {
    const data = {};
    for (const name of Object.keys(STORES)) {
      data[name] = await getAll(name);
    }
    data._settings = {};
    ['theme', 'pin', 'language', 'budgets', 'goals', 'userData'].forEach(key => {
      const val = localStorage.getItem(key);
      if (val) data._settings[key] = val;
    });
    data._exportDate = new Date().toISOString();
    return data;
  }

  async function importAll(jsonData) {
    for (const [name, records] of Object.entries(jsonData)) {
      if (name.startsWith('_')) continue;
      if (!STORES[name]) continue;
      await clear(name);
      for (const record of records) {
        await add(name, record);
      }
    }
    if (jsonData._settings) {
      Object.entries(jsonData._settings).forEach(([k, v]) => localStorage.setItem(k, v));
    }
  }

  return { open, add, put, get, getAll, remove, clear, query, queryRange, count, exportAll, importAll };
})();
