export const DEFAULT_WALLPAPER_SHADE = 68;
export const ALLOWED_WALLPAPER_TYPES: ReadonlySet<string> = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
]);

const DB_NAME = "countdown.wallpaper";
const STORE_NAME = "appearance";
const WALLPAPER_KEY = "wallpaper";

export interface WallpaperRecord {
    image: Blob;
    shade: number;
}

let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
    if (databasePromise) return databasePromise;
    databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
        if (typeof window === "undefined" || !window.indexedDB) {
            reject(new Error("IndexedDB unavailable"));
            return;
        }
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(STORE_NAME)) {
                request.result.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Wallpaper storage blocked"));
    });
    databasePromise.catch(() => {
        databasePromise = undefined;
    });
    return databasePromise;
}

async function accessStore<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
    const db = await openDatabase();
    return new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);
        const request = operation(transaction.objectStore(STORE_NAME));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = transaction.onerror = () => reject(transaction.error);
    });
}

export async function loadWallpaper(): Promise<WallpaperRecord | null> {
    const record = await accessStore<unknown>("readonly", (store) => store.get(WALLPAPER_KEY));
    if (!record || typeof record !== "object") return null;
    const candidate = record as Partial<WallpaperRecord>;
    if (!(candidate.image instanceof Blob)) return null;
    const shade =
        typeof candidate.shade === "number" && Number.isFinite(candidate.shade)
            ? Math.max(0, Math.min(90, candidate.shade))
            : DEFAULT_WALLPAPER_SHADE;
    return { image: candidate.image, shade };
}

export async function saveWallpaper(record: WallpaperRecord | null): Promise<void> {
    if (record) {
        await accessStore("readwrite", (store) => store.put(record, WALLPAPER_KEY));
    } else {
        await accessStore("readwrite", (store) => store.delete(WALLPAPER_KEY));
    }
}
