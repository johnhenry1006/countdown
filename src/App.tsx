import { useEffect } from "react";
import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
    useLocation,
    useNavigate,
} from "react-router-dom";
import { CelebrationDialog } from "./components/CelebrationDialog";
import { Layout } from "./components/Layout";
import {
    AudioCelebrationProvider,
    useAudioCelebration,
} from "./contexts/AudioCelebrationContext";
import { EventCountdownProvider } from "./contexts/EventCountdownContext";
import { SettingsProvider, useSettings } from "./contexts/SettingsContext";
import { TimerProvider } from "./contexts/TimerContext";
import { WallpaperProvider } from "./contexts/WallpaperContext";
import { useGlobalButtonRipple } from "./hooks/useInteractions";
import { ClockPage } from "./pages/ClockPage";
import { EffectsPreviewPage } from "./pages/EffectsPreviewPage";
import { EventPage } from "./pages/EventPage";
import { HomePage } from "./pages/HomePage";
import { SettingsPage } from "./pages/SettingsPage";
import { TimerPage } from "./pages/TimerPage";

const LEGACY_HASH_ROUTES: Record<string, string> = {
    "#home": "/",
    "#clock": "/clock",
    "#timer": "/timer",
    "#event": "/event",
    "#settings": "/settings",
};

function AppChrome() {
    const location = useLocation();
    const navigate = useNavigate();
    const { settings } = useSettings();
    const {
        alarm,
        celebrationRequest,
        closeCelebration,
        registerCelebrationStopper,
    } = useAudioCelebration();

    const isPreview = location.pathname === "/effects-preview";

    useGlobalButtonRipple(
        isPreview ? ".action, #celebration button" : ".btn, .tabs button, #celebration button",
    );

    useEffect(() => {
        document.body.dataset.appShell = isPreview ? "preview" : "main";
        document.title = isPreview
            ? "CountDown — Xưởng hiệu ứng"
            : "CountDown — Làm chủ thời gian";
    }, [isPreview]);

    useEffect(() => {
        const target = LEGACY_HASH_ROUTES[location.hash];
        if (target && location.pathname === "/") {
            navigate(target, { replace: true });
        }
    }, [location.hash, location.pathname, navigate]);

    return (
        <>
            <Routes>
                <Route element={<Layout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/clock" element={<ClockPage />} />
                    <Route path="/timer" element={<TimerPage />} />
                    <Route path="/event" element={<EventPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Route>
                <Route path="/effects-preview" element={<EffectsPreviewPage />} />
                <Route
                    path="/effects-preview.html"
                    element={<Navigate to="/effects-preview" replace />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            {!isPreview && (
                <CelebrationDialog
                    request={celebrationRequest}
                    onClose={closeCelebration}
                    audioInterface={alarm}
                    audioAllowed={() =>
                        settings.celebrationAudioEnabled &&
                        settings.alarmEnabled &&
                        settings.alarmVolume > 0
                    }
                    volume={() => settings.alarmVolume}
                    showControls={false}
                    registerStopper={registerCelebrationStopper}
                />
            )}
        </>
    );
}

export function AppShell() {
    return (
        <SettingsProvider>
            <WallpaperProvider>
                <AudioCelebrationProvider>
                    <TimerProvider>
                        <EventCountdownProvider>
                            <AppChrome />
                        </EventCountdownProvider>
                    </TimerProvider>
                </AudioCelebrationProvider>
            </WallpaperProvider>
        </SettingsProvider>
    );
}

export function App() {
    return (
        <BrowserRouter>
            <AppShell />
        </BrowserRouter>
    );
}
