
const DB_NAME = "knowtable";
const DB_VERSION = 1;
const STORE_NAME = "directoryHandles";
const HANDLE_KEY = "projects-directory";

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;

            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(
            request.error ?? new Error("Failed to open IndexedDB.")
        );
    });
}

async function executeTransaction(mode, operation) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);

        const request = operation(
            transaction.objectStore(STORE_NAME)
        );

        transaction.oncomplete = () => {
            const result = request.result ?? null;
            db.close();
            resolve(result);
        };

        transaction.onerror = () => {
            db.close();
            reject(transaction.error);
        };

        transaction.onabort = () => {
            db.close();
            reject(transaction.error ?? new Error(
                "IndexedDB transaction aborted."
            ));
        };
    });
}

export function saveProjectsDirectoryHandle(handle) {
    return executeTransaction("readwrite", store =>
        store.put(handle, HANDLE_KEY)
    );
}

export function getProjectsDirectoryHandle() {
    return executeTransaction("readonly", store =>
        store.get(HANDLE_KEY)
    );
}

export function removeProjectsDirectoryHandle() {
    return executeTransaction("readwrite", store =>
        store.delete(HANDLE_KEY)
    );
}

export function queryDirectoryPermission(handle) {
    return handle.queryPermission({ mode: "read" });
}

export function requestDirectoryPermission(handle) {
    return handle.requestPermission({ mode: "read" });
}
