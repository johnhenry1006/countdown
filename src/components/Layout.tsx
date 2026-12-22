import { Link, NavLink, Outlet, useMatch } from "react-router-dom";

const NAV_ITEMS = [
    { to: "/", label: "Trang chủ", end: true },
    { to: "/clock", label: "Xem giờ", end: false },
    { to: "/timer", label: "Đếm giờ", end: false },
    { to: "/event", label: "Đếm ngược", end: false },
    { to: "/settings", label: "⚙ Cài đặt", end: false },
] as const;

export function Layout() {
    const isClock = Boolean(useMatch("/clock"));
    const isSettings = Boolean(useMatch("/settings"));
    const hideGeneralFeatures = isClock || isSettings;

    return (
        <>
            <header>
                <Link className="brand" id="homeLogo" to="/">
                    <span>◴</span> Count<b>Down</b>
                </Link>
                <nav aria-label="Điều hướng">
                    {NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) => (isActive ? "active" : undefined)}
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>
            </header>
            <main>
                <Outlet />
                <div className="features" id="generalFeatures" hidden={hideGeneralFeatures}>
                    <article>
                        <i>ϟ</i>
                        <div>
                            <strong>Nhanh chóng</strong>
                            <small>Thiết lập chỉ trong vài giây</small>
                        </div>
                    </article>
                    <article>
                        <i>☷</i>
                        <div>
                            <strong>Tùy chỉnh linh hoạt</strong>
                            <small>Thời gian theo cách của bạn</small>
                        </div>
                    </article>
                    <article>
                        <i>☆</i>
                        <div>
                            <strong>Giao diện hiện đại</strong>
                            <small>Đẹp trên mọi thiết bị</small>
                        </div>
                    </article>
                </div>
            </main>
            <footer>© CountDown · Mỗi giây đều đáng giá.</footer>
        </>
    );
}
