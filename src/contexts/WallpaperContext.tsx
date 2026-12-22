import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    ALLOWED_WALLPAPER_TYPES,
    DEFAULT_WALLPAPER_SHADE,
    loadWallpaper,
    saveWallpaper,
} from "../lib/wallpaper-storage";

export interface WallpaperContextValue {
    hasWallpaper: boolean;
    shade: number;
    status: string;
    pickFile: (file: File) => Promise<void>;
    setShade: (shade: number) => void;
    commitShade: () => void;
    resetWallpaper: () => void;
}

const WallpaperContext = createContext<WallpaperContextValue | null>(null);

export function WallpaperProvider({ children }: { children: ReactNode }) {
    const [hasWallpaper, setHasWallpaper] = useState(false);
    const [shade, setShadeState] = useState(DEFAULT_WALLPAPER_SHADE);
    const [status, setStatus] = useState("");

    const imageRef = useRef<Blob | null>(null);
    const imageUrlRef = useRef<string | null>(null);
    const shadeRef = useRef(DEFAULT_WALLPAPER_SHADE);
    const imageRevisionRef = useRef(0);
    const saveRevisionRef = useRef(0);

    const applyShadeToBody = useCallback((nextShade: number) => {
        document.body.style.setProperty("--wallpaper-shade", String(nextShade / 100));
    }, []);

    const showImage = useCallback((nextImage: Blob | null) => {
        if (imageUrlRef.current) {
            URL.revokeObjectURL(imageUrlRef.current);
            imageUrlRef.current = null;
        }
        imageRef.current = nextImage;
        if (nextImage) {
            const url = URL.createObjectURL(nextImage);
            imageUrlRef.current = url;
            document.body.classList.add("has-wallpaper");
            document.body.style.setProperty("--wallpaper-image", `url("${url}")`);
            setHasWallpaper(true);
        } else {
            document.body.classList.remove("has-wallpaper");
            document.body.style.removeProperty("--wallpaper-image");
            setHasWallpaper(false);
        }
    }, []);

    const persist = useCallback(async (successText: string) => {
        const revision = ++saveRevisionRef.current;
        const record = imageRef.current
            ? { image: imageRef.current, shade: shadeRef.current }
            : null;
        setStatus("Đang lưu…");
        try {
            await saveWallpaper(record);
            if (revision === saveRevisionRef.current) {
                setStatus(successText);
            }
        } catch {
            if (revision === saveRevisionRef.current) {
                setStatus(
                    record
                        ? "Đang dùng hình nền, nhưng không lưu được sau khi tải lại."
                        : "Đã khôi phục nền mặc định cho lần mở này, nhưng không lưu được lựa chọn.",
                );
            }
        }
    }, []);

    const pickFile = useCallback(
        async (file: File) => {
            const revision = ++imageRevisionRef.current;
            ++saveRevisionRef.current;
            if (!ALLOWED_WALLPAPER_TYPES.has(file.type)) {
                setStatus("Hãy chọn ảnh JPG, PNG hoặc WebP.");
                return;
            }
            setStatus("Đang mở ảnh…");
            const url = URL.createObjectURL(file);
            try {
                const probe = new Image();
                probe.src = url;
                await probe.decode();
                if (revision !== imageRevisionRef.current) return;
                showImage(file);
                void persist("Đã lưu hình nền trên trình duyệt này.");
            } catch {
                if (revision === imageRevisionRef.current) {
                    setStatus("Không mở được ảnh này. Hãy thử ảnh khác.");
                }
            } finally {
                URL.revokeObjectURL(url);
            }
        },
        [persist, showImage],
    );

    const setShade = useCallback(
        (nextShade: number) => {
            const clamped = Math.max(0, Math.min(90, nextShade));
            shadeRef.current = clamped;
            setShadeState(clamped);
            applyShadeToBody(clamped);
        },
        [applyShadeToBody],
    );

    const commitShade = useCallback(() => {
        if (imageRef.current) {
            void persist("Đã lưu hình nền trên trình duyệt này.");
        }
    }, [persist]);

    const resetWallpaper = useCallback(() => {
        ++imageRevisionRef.current;
        showImage(null);
        shadeRef.current = DEFAULT_WALLPAPER_SHADE;
        setShadeState(DEFAULT_WALLPAPER_SHADE);
        applyShadeToBody(DEFAULT_WALLPAPER_SHADE);
        void persist("Đã khôi phục hình nền mặc định.");
    }, [applyShadeToBody, persist, showImage]);

    useEffect(() => {
        let cancelled = false;
        loadWallpaper()
            .then((record) => {
                if (cancelled || imageRevisionRef.current !== 0 || !record) return;
                shadeRef.current = record.shade;
                setShadeState(record.shade);
                showImage(record.image);
                applyShadeToBody(record.shade);
                setStatus("Đang dùng hình nền đã lưu.");
            })
            .catch(() => {
                // Local picture can still be used in this tab when storage is unavailable.
            });

        return () => {
            cancelled = true;
            if (imageUrlRef.current) {
                URL.revokeObjectURL(imageUrlRef.current);
                imageUrlRef.current = null;
            }
        };
    }, [applyShadeToBody, showImage]);

    return (
        <WallpaperContext.Provider
            value={{
                hasWallpaper,
                shade,
                status,
                pickFile,
                setShade,
                commitShade,
                resetWallpaper,
            }}
        >
            {children}
        </WallpaperContext.Provider>
    );
}

export function useWallpaper(): WallpaperContextValue {
    const ctx = useContext(WallpaperContext);
    if (!ctx) {
        throw new Error("useWallpaper must be used within WallpaperProvider");
    }
    return ctx;
}
