(() => {
  const DATABASE_NAME = 'woodyz-personal-workspace';
  const DATABASE_VERSION = 2;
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
      request.onupgradeneeded = event => {
        const database = request.result;
        for (const name of [...DATA_STORES, 'appSettings']) {
          if (!database.objectStoreNames.contains(name)) {
            database.createObjectStore(name, { keyPath: 'id' });
          }
        }
        for (const name of ['economics', 'daily', 'experiments', 'productCaptures', 'researchSources', 'researchState']) {
          const store = request.transaction.objectStore(name);
          if (!store.indexNames.contains('productId')) store.createIndex('productId', 'productId', { unique: false });
        }
        if (event.oldVersion === 1) {
          const rows = {};
          let remaining = DATA_STORES.length;
          for (const name of DATA_STORES) {
            const read = request.transaction.objectStore(name).getAll();
            read.onsuccess = () => {
              rows[name] = read.result;
              remaining -= 1;
              if (remaining) return;
              const productId = createId();
              const migrated = migrateLegacyRows(rows, productId);
              for (const name of DATA_STORES) {
                const store = request.transaction.objectStore(name);
                store.clear();
                for (const row of migrated[name]) store.put(row);
              }
              if (migrated.products.length) {
                request.transaction.objectStore('appSettings').put({
                  id: 'activeProductId',
                  data: { productId }
                });
              }
            };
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

  function createId() {
    if (!window.crypto?.randomUUID) throw new Error('Secure UUID generation is unavailable in this browser.');
    return window.crypto.randomUUID();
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

  function hasProductData(state) {
    const product = state.product || {};
    const economics = state.economics || {};
    const research = state.research || {};
    return Object.values(product).some(value => String(value ?? '').trim())
      || Object.values(economics).some(value => Number(value) !== 0)
      || (state.daily || []).length > 0
      || (state.experiments || []).length > 0
      || (research.productCaptures || []).length > 0
      || (research.sources || []).length > 0
      || Boolean(research.imageData || research.draft);
  }

  function productDataForStorage(product, productId) {
    const {
      title = '', bullets = '', description = '', backend = '',
      createdAt, updatedAt, archived, age, dimensions, components, size,
      ...facts
    } = product || {};
    const now = new Date().toISOString();
    return {
      ...facts,
      productId,
      sku: facts.sku || '',
      sizeVariant: facts.sizeVariant || size || '',
      ageSuitability: facts.ageSuitability || age || '',
      exactDimensions: facts.exactDimensions || dimensions || '',
      componentCount: facts.componentCount || components || '',
      boxContents: facts.boxContents || components || '',
      archived: Boolean(archived),
      createdAt: createdAt || now,
      updatedAt: updatedAt || now,
      draft: {
        title,
        bullets: String(bullets).split('\n').filter(Boolean),
        description,
        backendTerms: backend
      }
    };
  }

  function productFromStorage(data = {}) {
    const {
      draft = {}, createdAt, updatedAt, archived,
      sizeVariant, ageSuitability, exactDimensions, componentCount, boxContents,
      ...facts
    } = data;
    return {
      ...facts,
      archived: Boolean(archived),
      size: sizeVariant || '',
      age: ageSuitability || '',
      dimensions: exactDimensions || '',
      components: componentCount || boxContents || '',
      title: draft.title || '',
      bullets: Array.isArray(draft.bullets) ? draft.bullets.join('\n') : '',
      description: draft.description || '',
      backend: draft.backendTerms || ''
    };
  }

  function migrateLegacyRows(rows, productId) {
    const oldProduct = rows.products?.[0]?.data || {};
    const oldEconomics = rows.economics?.[0]?.data || {};
    const research = rows.researchState?.[0]?.data || {};
    const legacy = {
      product: oldProduct,
      economics: oldEconomics,
      daily: rows.daily?.map(row => row.data) || [],
      experiments: rows.experiments?.map(row => row.data) || [],
      research: {
        ...research,
        productCaptures: rows.productCaptures?.map(row => row.data) || [],
        sources: rows.researchSources?.map(row => row.data) || []
      }
    };
    const hasProduct = hasProductData(legacy);
    const chosenProductId = hasProduct ? productId : null;
    const toLinkedRows = (name, items, getId) => makeRows(items, name, getId)
      .map(row => ({ ...row, ...(chosenProductId ? { productId: chosenProductId } : {}) }));
    return {
      products: chosenProductId
        ? [{ id: chosenProductId, position: 0, data: productDataForStorage(oldProduct, chosenProductId) }]
        : [],
      economics: chosenProductId
        ? [{ id: chosenProductId, position: 0, productId: chosenProductId, data: oldEconomics }]
        : [],
      rules: rows.rules || [],
      daily: toLinkedRows('daily', legacy.daily, item => `${productId}|${item.date || ''}|${item.marketplace || ''}`),
      experiments: toLinkedRows('experiments', legacy.experiments, (item, index) => `${productId}|${item.id || `experiment:${index}`}`),
      productCaptures: toLinkedRows('productCaptures', legacy.research.productCaptures, (item, index) => `${productId}|${item.id || item.sourceUrl || `${item.marketplace || ''}|${item.title || index}`}`),
      researchSources: toLinkedRows('researchSources', legacy.research.sources, (item, index) => `${productId}|${item.id || `${item.marketplace || ''}|${item.sourceUrl || item.title || index}`}`),
      researchState: chosenProductId
        ? [{
          id: chosenProductId,
          position: 0,
          productId: chosenProductId,
          data: {
            imageData: research.imageData || '',
            signals: research.signals || [],
            risks: research.risks || [],
            draft: research.draft || null
          }
        }]
        : []
    };
  }

  function rowsForWorkspace(state, productId = state.product?.productId || state.product?.id) {
    const research = state.research || {};
    const resolvedProductId = productId || (hasProductData(state) ? createId() : null);
    return {
      products: resolvedProductId
        ? [{ id: resolvedProductId, position: 0, data: productDataForStorage(state.product, resolvedProductId) }]
        : [],
      economics: resolvedProductId
        ? [{ id: resolvedProductId, position: 0, productId: resolvedProductId, data: state.economics || {} }]
        : [],
      rules: makeRows(state.rules, 'rules', (item, index) => item.id || `rule:${index}`),
      daily: makeRows(state.daily, 'daily', item => `${resolvedProductId || 'unassigned'}|${item.date || ''}|${item.marketplace || ''}`)
        .map(row => ({ ...row, ...(resolvedProductId ? { productId: resolvedProductId } : {}) })),
      experiments: makeRows(state.experiments, 'experiments', (item, index) => `${resolvedProductId || 'unassigned'}|${item.id || `experiment:${index}`}`)
        .map(row => ({ ...row, ...(resolvedProductId ? { productId: resolvedProductId } : {}) })),
      productCaptures: makeRows(
        research.productCaptures,
        'productCaptures',
        (item, index) => `${resolvedProductId || 'unassigned'}|${item.id || item.sourceUrl || `${item.marketplace || ''}|${item.title || index}`}`
      ).map(row => ({ ...row, ...(resolvedProductId ? { productId: resolvedProductId } : {}) })),
      researchSources: makeRows(
        research.sources,
        'researchSources',
        (item, index) => `${resolvedProductId || 'unassigned'}|${item.id || `${item.marketplace || ''}|${item.sourceUrl || item.title || index}`}`
      ).map(row => ({ ...row, ...(resolvedProductId ? { productId: resolvedProductId } : {}) })),
      researchState: resolvedProductId ? [{
        id: resolvedProductId,
        position: 0,
        productId: resolvedProductId,
        data: {
          imageData: research.imageData || '',
          signals: research.signals || [],
          risks: research.risks || [],
          draft: research.draft || null
        }
      }] : []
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
    return rows.sort((left, right) => left.position - right.position)
      .map((row, position) => ({ ...row, position }));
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
    if (!rows || typeof rows !== 'object' || Array.isArray(rows)) {
      throw new Error('Backup database records are missing or invalid.');
    }
    let normalized = rows;
    const storeNames = Object.keys(normalized);
    const isLegacyWorkspace = sameValue([...storeNames].sort(), [...DATA_STORES].sort());
    const isFullBackup = sameValue([...storeNames].sort(), [...BACKUP_STORES].sort());
    if (!isLegacyWorkspace && !isFullBackup) {
      throw new Error('Backup does not contain all expected database stores.');
    }
    validateBackupRows(normalized, storeNames);

    const linkedStores = ['economics', 'daily', 'experiments', 'productCaptures', 'researchSources', 'researchState'];
    const isV1 = (normalized.products || []).some(row => row.id === 'active')
      || linkedStores.some(name => (normalized[name] || []).some(row => !row.productId));
    if (isV1) {
      const oldRows = Object.fromEntries(DATA_STORES.map(name => [
        name,
        (normalized[name] || []).map(row => ({ id: row.id, position: row.position, data: row.data }))
      ]));
      const productId = createId();
      const migrated = migrateLegacyRows(oldRows, productId);
      normalized = { ...migrated };
      if (!isLegacyWorkspace) {
        const settings = (rows.appSettings || []).filter(row => row.id !== 'activeProductId');
        normalized.appSettings = [
          ...settings,
          ...(migrated.products.length
            ? [{ id: 'activeProductId', position: settings.length, data: { productId } }]
            : [])
        ];
      }
    }
    const normalizedNames = Object.keys(normalized);
    validateBackupRows(normalized, normalizedNames);
    const productIds = new Set((normalized.products || []).map(row => row.id));
    for (const row of normalized.products || []) {
      if (row.data.productId !== row.id) {
        throw new Error('Backup contains a product with an inconsistent product ID.');
      }
    }
    for (const name of linkedStores) {
      for (const row of normalized[name] || []) {
        if (typeof row.productId !== 'string' || !productIds.has(row.productId)) {
          throw new Error(`Backup record in “${name}” is not linked to a valid product.`);
        }
      }
    }
    const activeProductId = normalized.appSettings?.find(row => row.id === 'activeProductId')?.data?.productId;
    if (activeProductId && !productIds.has(activeProductId)) {
      throw new Error('Backup active-product selection does not exist in its product catalog.');
    }
    return normalized;
  }

  function isEmptyPlaceholder(name, data) {
    if (name === 'products') {
      const { productId, sku, archived, createdAt, updatedAt, draft = {}, ...facts } = data;
      return !Object.values(facts).some(value => String(value ?? '').trim())
        && !sku && !archived
        && !Object.values(draft).some(value => String(value ?? '').trim());
    }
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
        else if (sameValue({ ...current, position: 0 }, { ...row, position: 0 })) counts.identical += 1;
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
              if (!sameValue({ ...current, position: 0 }, { ...row, position: 0 }) && isEmptyPlaceholder(name, current.data)) {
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
    const activeRecord = finalRows.appSettings?.find(row => row.id === 'activeProductId');
    const activeProductId = activeRecord?.data?.productId
      || finalRows.products?.[0]?.id
      || null;
    const workspace = workspaceFromRows(finalRows, activeProductId);
    previousRows = await readRows(database);
    return { workspace, activeProductId, summary };
  }

  function workspaceFromRows(rows, productId) {
    const values = name => (rows[name] || []).map(row => row.data);
    const productRow = productId
      ? (rows.products || []).find(row => row.id === productId)
      : (rows.products || [])[0];
    const selectedId = productRow?.id || null;
    const linked = name => (rows[name] || [])
      .filter(row => selectedId ? row.productId === selectedId : !row.productId)
      .map(row => row.data);
    return {
      version: 3,
      product: productRow ? productFromStorage(productRow.data) : {},
      economics: (rows.economics || []).find(row => row.id === selectedId)?.data || {},
      rules: values('rules'),
      daily: linked('daily'),
      experiments: linked('experiments'),
      research: {
        ...((rows.researchState || []).find(row => row.id === selectedId)?.data || {}),
        productCaptures: linked('productCaptures'),
        sources: linked('researchSources')
      }
    };
  }

  async function readActiveProductId(database) {
    const transaction = database.transaction('appSettings', 'readonly');
    const completed = transactionResult(transaction);
    const record = await requestResult(transaction.objectStore('appSettings').get('activeProductId'));
    await completed;
    return record?.data?.productId || null;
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

  async function saveSnapshot(state, productId) {
    const database = await openDatabase();
    const resolvedProductId = productId || (hasProductData(state) ? createId() : null);
    const nextRows = rowsForWorkspace(state, resolvedProductId);
    const transaction = database.transaction([...DATA_STORES, 'appSettings'], 'readwrite');
    const completed = transactionResult(transaction);
    const currentRows = {};
    let remaining = DATA_STORES.length;
    for (const name of DATA_STORES) {
      const request = transaction.objectStore(name).getAll();
      request.onsuccess = () => {
        currentRows[name] = request.result;
        remaining -= 1;
        if (remaining) return;
        if (resolvedProductId && nextRows.products[0]) {
          const previousProduct = currentRows.products.find(row => row.id === resolvedProductId);
          nextRows.products[0].data.createdAt ||= previousProduct?.data.createdAt;
          nextRows.products[0].data.updatedAt = new Date().toISOString();
        }
        transaction.objectStore('rules').clear();
        for (const row of nextRows.rules) transaction.objectStore('rules').put(row);
        for (const name of DATA_STORES.filter(item => item !== 'rules')) {
          const store = transaction.objectStore(name);
          const preserved = currentRows[name].filter(row => row.productId !== resolvedProductId && row.id !== resolvedProductId);
          store.clear();
          for (const row of [...preserved, ...nextRows[name]]) store.put(row);
        }
        if (resolvedProductId) {
          transaction.objectStore('appSettings').put({
            id: 'activeProductId',
            data: { productId: resolvedProductId }
          });
        }
      };
    }
    await completed;
    previousRows = await readRows(database);
    return resolvedProductId;
  }

  window.WOODYZ_DB = {
    async inspect() {
      const database = await openDatabase();
      const migration = await readMigration(database);
      if (!migration) return { status: 'uninitialized' };
      const rows = await readRows(database);
      const savedActiveProductId = await readActiveProductId(database);
      const activeProductId = rows.products.some(row => row.id === savedActiveProductId)
        ? savedActiveProductId
        : rows.products[0]?.id || null;
      const products = rows.products.map(row => ({
        id: row.id,
        ...productFromStorage(row.data),
        competitorCount: rows.researchSources.filter(source =>
          source.productId === row.id
          && (source.data.captureType === 'competitor' || source.data.captureKind === 'competitor'
            || source.data.referenceType === 'competitor')
        ).length,
        activeExperiment: rows.experiments.some(experiment =>
          experiment.productId === row.id
          && ['running', 'planned'].includes(String(experiment.data.status || '').toLowerCase())
        )
      }));
      const workspace = workspaceFromRows(rows, activeProductId);
      previousRows = rows;
      return { status: migration.status, migration, workspace, products, activeProductId };
    },

    async exportAll() {
      await saveQueue;
      const database = await openDatabase();
      return {
        databaseVersion: DATABASE_VERSION,
        stores: await readBackupRows(database)
      };
    },

    workspaceToStores(state, productId) {
      return rowsForWorkspace(state, productId);
    },

    createProductId: createId,
    migrateLegacyRows,
    workspaceFromRows,

    validateRestore(incomingRows) {
      return validateIncomingRows(incomingRows);
    },

    async previewRestore(incomingRows) {
      incomingRows = validateIncomingRows(incomingRows);
      const storeNames = Object.keys(incomingRows);
      const database = await openDatabase();
      const currentRows = await readBackupRows(database, storeNames);
      return {
        incomingRows,
        storeNames,
        currentRows,
        summary: restoreSummary(incomingRows, currentRows, storeNames)
      };
    },

    restoreAll(incomingRows, expectedCurrentRows) {
      const normalizedRows = validateIncomingRows(incomingRows);
      const storeNames = Object.keys(normalizedRows);
      return queueWrite(() => commitRestore(normalizedRows, expectedCurrentRows, storeNames));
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
      const comparable = workspace => {
        const rows = rowsForWorkspace(workspace, workspace.product?.productId);
        rows.products = rows.products.map(row => {
          const data = { ...row.data };
          delete data.createdAt;
          delete data.updatedAt;
          return { ...row, data };
        });
        return rows;
      };
      return sameValue(comparable(actual), comparable(expected));
    },

    async prepareMigration(workspace, sourceVersion, backupConfirmed) {
      const database = await openDatabase();
      const productId = hasProductData(workspace) ? (workspace.product?.productId || createId()) : null;
      if (productId) workspace.product.productId = productId;
      const rows = rowsForWorkspace(workspace, productId);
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
      if (productId) {
        transaction.objectStore('appSettings').put({
          id: 'activeProductId',
          data: { productId }
        });
      }
      await completed;
      previousRows = rows;
      return productId;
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

    saveWorkspace(state, productId) {
      const snapshot = structuredClone(state);
      return queueWrite(() => saveSnapshot(snapshot, productId || snapshot.product?.productId));
    },

    async resetWorkspace(state, productId) {
      return queueWrite(async () => {
        const database = await openDatabase();
        const rows = rowsForWorkspace(state, productId);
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
        transaction.objectStore('appSettings').delete('activeProductId');
        await completed;
        previousRows = rows;
      });
    },

    async listProducts() {
      const database = await openDatabase();
      const rows = await readRows(database);
      return rows.products.map(row => ({
        id: row.id,
        ...productFromStorage(row.data),
        competitorCount: rows.researchSources.filter(source =>
          source.productId === row.id
          && (source.data.captureType === 'competitor' || source.data.captureKind === 'competitor'
            || source.data.referenceType === 'competitor')
        ).length,
        activeExperiment: rows.experiments.some(experiment =>
          experiment.productId === row.id
          && ['running', 'planned'].includes(String(experiment.data.status || '').toLowerCase())
        )
      }));
    },

    async getProductWorkspace(productId) {
      const rows = await readRows(await openDatabase());
      if (!rows.products.some(row => row.id === productId)) {
        throw new Error('The selected product no longer exists.');
      }
      return workspaceFromRows(rows, productId);
    },

    async createProduct(product = {}) {
      const database = await openDatabase();
      const id = createId();
      const now = new Date().toISOString();
      const row = {
        id,
        position: 0,
        data: productDataForStorage({ ...product, createdAt: now }, id)
      };
      const transaction = database.transaction(['products', 'economics', 'researchState', 'appSettings'], 'readwrite');
      const completed = transactionResult(transaction);
      transaction.objectStore('products').put(row);
      transaction.objectStore('economics').put({ id, productId: id, position: 0, data: {} });
      transaction.objectStore('researchState').put({
        id, productId: id, position: 0, data: { imageData: '', signals: [], risks: [], draft: null }
      });
      transaction.objectStore('appSettings').put({ id: 'activeProductId', data: { productId: id } });
      await completed;
      return id;
    },

    async setActiveProduct(productId) {
      const database = await openDatabase();
      const transaction = database.transaction(['products', 'appSettings'], 'readwrite');
      const completed = transactionResult(transaction);
      const productRequest = transaction.objectStore('products').get(productId);
      productRequest.onsuccess = () => {
        if (!productRequest.result) {
          transaction.abort();
          return;
        }
        transaction.objectStore('appSettings').put({
          id: 'activeProductId',
          data: { productId }
        });
      };
      await completed;
    },

    async setProductArchived(productId, archived) {
      const database = await openDatabase();
      const transaction = database.transaction('products', 'readwrite');
      const completed = transactionResult(transaction);
      const store = transaction.objectStore('products');
      const request = store.get(productId);
      request.onsuccess = () => {
        if (!request.result) {
          transaction.abort();
          return;
        }
        request.result.data.archived = Boolean(archived);
        request.result.data.updatedAt = new Date().toISOString();
        store.put(request.result);
      };
      await completed;
    },

    async deleteProduct(productId) {
      const database = await openDatabase();
      const transaction = database.transaction([...DATA_STORES, 'appSettings'], 'readwrite');
      const completed = transactionResult(transaction);
      let remaining = DATA_STORES.length;
      const rows = {};
      for (const name of DATA_STORES) {
        const request = transaction.objectStore(name).getAll();
        request.onsuccess = () => {
          rows[name] = request.result;
          remaining -= 1;
          if (remaining) return;
          for (const name of DATA_STORES) {
            const store = transaction.objectStore(name);
            store.clear();
            for (const row of rows[name]) {
              if (row.id !== productId && row.productId !== productId) store.put(row);
            }
          }
          const settings = transaction.objectStore('appSettings');
          const activeRequest = settings.get('activeProductId');
          activeRequest.onsuccess = () => {
            if (activeRequest.result?.data?.productId === productId) settings.delete('activeProductId');
          };
        };
      }
      await completed;
    },

    deleteLegacyCopies() {
      for (const key of LEGACY_KEYS) localStorage.removeItem(key);
    }
  };
})();
