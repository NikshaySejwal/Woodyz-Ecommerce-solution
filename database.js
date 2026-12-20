(() => {
  const DATABASE_NAME = 'woodyz-personal-workspace';
  const DATABASE_VERSION = 1;
  const DATA_STORES = [
    'products',
    'economics',
    'rules',
    'daily',
    'experiments',
    'productCaptures',
    'researchSources',
    'researchState'
  ];
  const BACKUP_STORES = [...DATA_STORES, 'appSettings'];
  const LEGACY_KEYS = [
    'woodyz-db:workspace',
    'woodyz-listing-lab-v2',
    'woodyz-listing-lab-v1'
  ];
  let databasePromise;
  let previousRows;
  let saveQueue = Promise.resolve();

  function openDatabase() {
    if (!window.indexedDB) throw new Error('IndexedDB is unavailable in this browser.');
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        for (const name of [...DATA_STORES, 'appSettings']) {
          if (!database.objectStoreNames.contains(name)) {
            database.createObjectStore(name, { keyPath: 'id' });
          }
        }
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => reject(request.error || new Error('Could not open the local database.'));
      request.onblocked = () => reject(new Error('Close other WOODYZ tabs to finish the database upgrade.'));
    }).catch(error => {
      databasePromise = null;
      throw error;
    });

    return databasePromise;
  }

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('A local database request failed.'));
    });
  }

  function transactionResult(transaction) {
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error || new Error('The local database transaction was aborted.'));
      transaction.onerror = () => reject(transaction.error || new Error('The local database transaction failed.'));
    });
  }

  function stableValue(value) {
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.keys(value).sort().map(key => [key, stableValue(value[key])])
      );
    }
    return value;
  }

  function sameValue(left, right) {
    return JSON.stringify(stableValue(left)) === JSON.stringify(stableValue(right));
  }

  function makeRows(items, storeName, getId) {
    const seen = new Set();
    return (items || []).map((data, position) => {
      const baseId = String(getId(data, position) || `${storeName}:${position}`);
      let id = baseId;
      let occurrence = 0;
      while (seen.has(id)) id = `${baseId}#${++occurrence}`;
      seen.add(id);
      return {
        id,
        position,
        data
      };
    });
  }

  function rowsForWorkspace(state) {
    const research = state.research || {};
    return {
      products: [{ id: 'active', position: 0, data: state.product || {} }],
      economics: [{ id: 'active', position: 0, data: state.economics || {} }],
      rules: makeRows(state.rules, 'rules', (item, index) => item.id || `rule:${index}`),
      daily: makeRows(state.daily, 'daily', item => `${item.date || ''}|${item.marketplace || ''}`),
      experiments: makeRows(state.experiments, 'experiments', (item, index) => item.id || `experiment:${index}`),
      productCaptures: makeRows(
        research.productCaptures,
        'productCaptures',
        (item, index) => item.id || item.sourceUrl || `${item.marketplace || ''}|${item.title || index}`
      ),
      researchSources: makeRows(
        research.sources,
        'researchSources',
        (item, index) => item.id || `${item.marketplace || ''}|${item.sourceUrl || item.title || index}`
      ),
      researchState: [{
        id: 'active',
        position: 0,
        data: {
          imageData: research.imageData || '',
          signals: research.signals || [],
          risks: research.risks || [],
          draft: research.draft || null
        }
      }]
    };
  }

  async function readRows(database) {
    const transaction = database.transaction(DATA_STORES, 'readonly');
    const completed = transactionResult(transaction);
    const rows = await Promise.all(DATA_STORES.map(name =>
      requestResult(transaction.objectStore(name).getAll())
    ));
    await completed;
    return Object.fromEntries(DATA_STORES.map((name, index) => [
      name,
      rows[index].sort((left, right) => left.position - right.position)
    ]));
  }

  function normalizeBackupRows(name, rows) {
    if (name === 'appSettings') {
      return rows.map((row, position) => ({ id: row.id, position, data: row.data }));
    }
    return rows.sort((left, right) => left.position - right.position);
  }

  async function readBackupRows(database, storeNames = BACKUP_STORES) {
    const transaction = database.transaction(storeNames, 'readonly');
    const completed = transactionResult(transaction);
    const rows = await Promise.all(storeNames.map(name =>
      requestResult(transaction.objectStore(name).getAll())
    ));
    await completed;
    return Object.fromEntries(storeNames.map((name, index) => [
      name,
      normalizeBackupRows(name, rows[index])
    ]));
  }

  function validateBackupRows(rows, storeNames) {
    if (!rows || typeof rows !== 'object' || Array.isArray(rows)) {
      throw new Error('Backup database records are missing or invalid.');
    }
    const names = Object.keys(rows).sort();
    const expectedNames = [...storeNames].sort();
    if (!sameValue(names, expectedNames)) {
      throw new Error('Backup does not contain the expected database stores.');
    }
    for (const name of storeNames) {
      if (!Array.isArray(rows[name])) throw new Error(`Backup store “${name}” is invalid.`);
      const ids = new Set();
      const positions = new Set();
      for (const row of rows[name]) {
        if (!row || typeof row.id !== 'string' || !row.id || !Number.isSafeInteger(row.position)
          || row.position < 0 || !Object.hasOwn(row, 'data')
          || !row.data || typeof row.data !== 'object' || Array.isArray(row.data)) {
          throw new Error(`Backup contains an invalid record in “${name}”.`);
        }
        if (ids.has(row.id) || positions.has(row.position)) {
          throw new Error(`Backup contains duplicate record IDs or positions in “${name}”.`);
        }
        ids.add(row.id);
        positions.add(row.position);
      }
    }
  }

  function validateIncomingRows(rows) {
    const storeNames = Object.keys(rows || {});
    const isLegacyWorkspace = sameValue([...storeNames].sort(), [...DATA_STORES].sort());
    const isFullBackup = sameValue([...storeNames].sort(), [...BACKUP_STORES].sort());
    if (!isLegacyWorkspace && !isFullBackup) {
      throw new Error('Backup does not contain all expected database stores.');
    }
    validateBackupRows(rows, storeNames);
    return storeNames;
  }

  function isEmptyPlaceholder(name, data) {
    if (name === 'products') return Object.values(data).every(value => !String(value ?? '').trim());
    if (name === 'economics') return Object.values(data).every(value => Number(value) === 0);
    if (name === 'researchState') {
      return !data.imageData && !data.draft
        && !(data.signals || []).length && !(data.risks || []).length;
    }
    return false;
  }

  function restoreSummary(incomingRows, currentRows, storeNames) {
    const stores = {};
    for (const name of storeNames) {
      const currentById = new Map(currentRows[name].map(row => [row.id, row]));
      const counts = { added: 0, identical: 0, conflicts: 0, emptyPlaceholdersReplaced: 0 };
      for (const row of incomingRows[name]) {
        const current = currentById.get(row.id);
        if (!current) counts.added += 1;
        else if (sameValue(current.data, row.data)) counts.identical += 1;
        else if (isEmptyPlaceholder(name, current.data)) counts.emptyPlaceholdersReplaced += 1;
        else counts.conflicts += 1;
      }
      stores[name] = counts;
    }
    return {
      stores,
      totals: Object.values(stores).reduce((total, counts) => ({
        added: total.added + counts.added,
        identical: total.identical + counts.identical,
        conflicts: total.conflicts + counts.conflicts,
        emptyPlaceholdersReplaced: total.emptyPlaceholdersReplaced + counts.emptyPlaceholdersReplaced
      }), { added: 0, identical: 0, conflicts: 0, emptyPlaceholdersReplaced: 0 })
    };
  }

  async function commitRestore(incomingRows, expectedCurrentRows, storeNames) {
    const database = await openDatabase();
    validateBackupRows(incomingRows, storeNames);
    validateBackupRows(expectedCurrentRows, storeNames);
    let stalePreview = false;
    let finalRows;
    let summary;
    const transaction = database.transaction(storeNames, 'readwrite');
    const completed = transactionResult(transaction);
    const currentRows = {};
    let remaining = storeNames.length;

    for (const name of storeNames) {
      const request = transaction.objectStore(name).getAll();
      request.onsuccess = () => {
        currentRows[name] = normalizeBackupRows(name, request.result);
        remaining -= 1;
        if (remaining) return;

        if (!sameValue(currentRows, expectedCurrentRows)) {
          stalePreview = true;
          transaction.abort();
          return;
        }

        finalRows = structuredClone(currentRows);
        summary = restoreSummary(incomingRows, currentRows, storeNames);
        for (const name of storeNames) {
          const currentById = new Map(finalRows[name].map(row => [row.id, row]));
          let nextPosition = Math.max(-1, ...finalRows[name].map(row => row.position)) + 1;
          const store = transaction.objectStore(name);
          for (const row of incomingRows[name]) {
            const current = currentById.get(row.id);
            if (current) {
              if (!sameValue(current.data, row.data) && isEmptyPlaceholder(name, current.data)) {
                const replacement = { ...row, position: current.position };
                const index = finalRows[name].findIndex(item => item.id === row.id);
                finalRows[name][index] = replacement;
                currentById.set(row.id, replacement);
                store.put(name === 'appSettings'
                  ? { id: replacement.id, data: replacement.data }
                  : replacement);
              }
              continue;
            }
            const restored = { ...row, position: nextPosition++ };
            finalRows[name].push(restored);
            currentById.set(restored.id, restored);
            store.put(name === 'appSettings'
              ? { id: restored.id, data: restored.data }
              : restored);
          }
        }
      };
    }

    try {
      await completed;
    } catch (error) {
      if (stalePreview) throw new Error('The local database changed after preview. Preview the backup again before restoring.');
      throw error;
    }

    if (storeNames.some(name => !DATA_STORES.includes(name))) {
      for (const name of DATA_STORES) {
        if (!finalRows[name]) {
          finalRows[name] = (await readRows(database))[name];
        }
      }
    }
    const workspace = workspaceFromRows(finalRows);
    previousRows = rowsForWorkspace(workspace);
    return { workspace, summary };
  }

  function workspaceFromRows(rows) {
    const values = name => (rows[name] || []).map(row => row.data);
    return {
      version: 3,
      product: values('products')[0] || {},
      economics: values('economics')[0] || {},
      rules: values('rules'),
      daily: values('daily'),
      experiments: values('experiments'),
      research: {
        ...((values('researchState')[0]) || {}),
        productCaptures: values('productCaptures'),
        sources: values('researchSources')
      }
    };
  }

  async function readMigration(database) {
    const transaction = database.transaction('appSettings', 'readonly');
    const completed = transactionResult(transaction);
    const result = await requestResult(transaction.objectStore('appSettings').get('migration'));
    await completed;
    return result?.data || null;
  }

  function writeRows(transaction, rows, storeNames = DATA_STORES) {
    for (const name of storeNames) {
      const store = transaction.objectStore(name);
      store.clear();
      for (const row of rows[name]) store.put(row);
    }
  }

  function queueWrite(action) {
    const operation = saveQueue.then(action);
    saveQueue = operation.catch(() => {});
    return operation;
  }

  async function saveSnapshot(state) {
    const database = await openDatabase();
    const nextRows = rowsForWorkspace(state);
    const changedStores = DATA_STORES.filter(name =>
      !previousRows || !sameValue(nextRows[name], previousRows[name])
    );
    if (!changedStores.length) return;

    const transaction = database.transaction(changedStores, 'readwrite');
    const completed = transactionResult(transaction);
    writeRows(transaction, nextRows, changedStores);
    await completed;
    previousRows = nextRows;
  }

  window.WOODYZ_DB = {
    async inspect() {
      const database = await openDatabase();
      const migration = await readMigration(database);
      if (!migration) return { status: 'uninitialized' };
      const rows = await readRows(database);
      const workspace = workspaceFromRows(rows);
      previousRows = rowsForWorkspace(workspace);
      return { status: migration.status, migration, workspace };
    },

    async exportAll() {
      await saveQueue;
      const database = await openDatabase();
      return {
        databaseVersion: DATABASE_VERSION,
        stores: await readBackupRows(database)
      };
    },

    workspaceToStores(state) {
      return rowsForWorkspace(state);
    },

    validateRestore(incomingRows) {
      return validateIncomingRows(incomingRows);
    },

    async previewRestore(incomingRows) {
      const storeNames = validateIncomingRows(incomingRows);
      const database = await openDatabase();
      const currentRows = await readBackupRows(database, storeNames);
      return {
        storeNames,
        currentRows,
        summary: restoreSummary(incomingRows, currentRows, storeNames)
      };
    },

    restoreAll(incomingRows, expectedCurrentRows) {
      const storeNames = Object.keys(incomingRows || {});
      return queueWrite(() => commitRestore(incomingRows, expectedCurrentRows, storeNames));
    },

    async recordBackupExport(entry) {
      return queueWrite(async () => {
        const database = await openDatabase();
        const transaction = database.transaction('appSettings', 'readwrite');
        const completed = transactionResult(transaction);
        const store = transaction.objectStore('appSettings');
        const request = store.get('backupHistory');
        request.onsuccess = () => {
          const entries = request.result?.data?.entries;
          if (entries !== undefined && !Array.isArray(entries)) {
            transaction.abort();
            return;
          }
          store.put({
            id: 'backupHistory',
            data: { entries: [...(entries || []), entry] }
          });
        };
        await completed;
      });
    },

    async backupHistory() {
      const database = await openDatabase();
      const transaction = database.transaction('appSettings', 'readonly');
      const completed = transactionResult(transaction);
      const record = await requestResult(transaction.objectStore('appSettings').get('backupHistory'));
      await completed;
      const entries = record?.data?.entries;
      if (entries !== undefined && !Array.isArray(entries)) {
        throw new Error('Stored backup history is invalid.');
      }
      return entries || [];
    },

    matches(actual, expected) {
      return sameValue(rowsForWorkspace(actual), rowsForWorkspace(expected));
    },

    async prepareMigration(workspace, sourceVersion, backupConfirmed) {
      const database = await openDatabase();
      const rows = rowsForWorkspace(workspace);
      const transaction = database.transaction([...DATA_STORES, 'appSettings'], 'readwrite');
      const completed = transactionResult(transaction);
      writeRows(transaction, rows);
      transaction.objectStore('appSettings').put({
        id: 'migration',
        data: {
          status: 'prepared',
          sourceVersion,
          backupConfirmed,
          preparedAt: new Date().toISOString()
        }
      });
      await completed;
      previousRows = rows;
    },

    async activateMigration() {
      const database = await openDatabase();
      const transaction = database.transaction('appSettings', 'readwrite');
      const completed = transactionResult(transaction);
      const store = transaction.objectStore('appSettings');
      const request = store.get('migration');
      request.onsuccess = () => {
        const record = request.result;
        if (!record || record.data.status !== 'prepared') {
          transaction.abort();
          return;
        }
        store.put({
          id: 'migration',
          data: { ...record.data, status: 'active', activatedAt: new Date().toISOString() }
        });
      };
      await completed;
    },

    saveWorkspace(state) {
      const snapshot = structuredClone(state);
      return queueWrite(() => saveSnapshot(snapshot));
    },

    async resetWorkspace(state) {
      return queueWrite(async () => {
        const database = await openDatabase();
        const rows = rowsForWorkspace(state);
        const transaction = database.transaction([...DATA_STORES, 'appSettings'], 'readwrite');
        const completed = transactionResult(transaction);
        writeRows(transaction, rows);
        transaction.objectStore('appSettings').put({
          id: 'migration',
          data: {
            status: 'active',
            resetAt: new Date().toISOString()
          }
        });
        await completed;
        previousRows = rows;
      });
    },

    deleteLegacyCopies() {
      for (const key of LEGACY_KEYS) localStorage.removeItem(key);
    }
  };
})();
