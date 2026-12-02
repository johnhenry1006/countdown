"use strict";
(function (app) {
    const defaultShade = 68;
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const storeName = "appearance";
    const wallpaperKey = "wallpaper";
    let database;

    function openDatabase() {
        return database ??= new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error("IndexedDB unavailable"));
                return;
            }
            const request = indexedDB.open("countdown.wallpaper", 1);
            request.onupgradeneeded = () => request.result.createObjectStore(storeName);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error("Wallpaper storage blocked"));
        });
    }

    async function accessStore(mode, operation) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            const request = operation(transaction.objectStore(storeName));
            transaction.oncomplete = () => resolve(request.result);
            transaction.onabort = transaction.onerror = () => reject(transaction.error);
        });
    }

    app.bindWallpaper = () => {
        const fileInput = app.byId("wallpaperFile");
        const pick = app.byId("wallpaperPick");
        const shadeInput = app.byId("wallpaperShade");
        const shadeValue = app.byId("wallpaperShadeValue");
        const reset = app.byId("wallpaperReset");
        const status = app.byId("wallpaperStatus");
        let image = null, imageUrl = null, shade = defaultShade;
        let imageRevision = 0, saveRevision = 0;

        function applyShade() {
            shadeInput.value = shade;
            shadeValue.textContent = shade + "%";
            document.body.style.setProperty("--wallpaper-shade", String(shade / 100));
        }

        function showImage(nextImage) {
            if (imageUrl) URL.revokeObjectURL(imageUrl);
            image = nextImage;
            imageUrl = image ? URL.createObjectURL(image) : null;
            document.body.classList.toggle("has-wallpaper", !!image);
            if (imageUrl) document.body.style.setProperty("--wallpaper-image", `url("${imageUrl}")`);
            else document.body.style.removeProperty("--wallpaper-image");
            reset.disabled = shadeInput.disabled = !image;
        }

        async function save(successText) {
            const revision = ++saveRevision;
            const record = image ? {image, shade} : null;
            status.textContent = "Đang lưu…";
            try {
                await accessStore("readwrite", store => record
                    ? store.put(record, wallpaperKey) : store.delete(wallpaperKey));
                if (revision === saveRevision) status.textContent = successText;
            } catch {
                if (revision === saveRevision) {
                    status.textContent = record
                        ? "Đang dùng hình nền, nhưng không lưu được sau khi tải lại."
                        : "Đã khôi phục nền mặc định cho lần mở này, nhưng không lưu được lựa chọn.";
                }
            }
        }

        pick.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", async () => {
            const file = fileInput.files[0];
            fileInput.value = "";
            if (!file) return;
            const revision = ++imageRevision;
            ++saveRevision;
            if (!allowedTypes.has(file.type)) {
                status.textContent = "Hãy chọn ảnh JPG, PNG hoặc WebP.";
                return;
            }
            status.textContent = "Đang mở ảnh…";
            const url = URL.createObjectURL(file);
            try {
                const probe = new Image();
                probe.src = url;
                await probe.decode();
                if (revision !== imageRevision) return;
                showImage(file);
                save("Đã lưu hình nền trên trình duyệt này.");
            } catch {
                if (revision === imageRevision) status.textContent = "Không mở được ảnh này. Hãy thử ảnh khác.";
            } finally {
                URL.revokeObjectURL(url);
            }
        });
        shadeInput.addEventListener("input", () => {
            shade = Number(shadeInput.value);
            applyShade();
        });
        shadeInput.addEventListener("change", () => {
            if (image) save("Đã lưu hình nền trên trình duyệt này.");
        });
        reset.addEventListener("click", () => {
            ++imageRevision;
            if (document.activeElement === reset) pick.focus();
            showImage(null);
            shade = defaultShade;
            applyShade();
            save("Đã khôi phục hình nền mặc định.");
        });

        accessStore("readonly", store => store.get(wallpaperKey)).then(record => {
            if (imageRevision !== 0 || !(record?.image instanceof Blob)) return;
            if (Number.isFinite(record.shade)) shade = Math.max(0, Math.min(90, record.shade));
            showImage(record.image);
            applyShade();
            status.textContent = "Đang dùng hình nền đã lưu.";
        }).catch(() => {
            // The current tab can still use a local picture when storage is unavailable.
        });
    };
})(window.Countdown);
