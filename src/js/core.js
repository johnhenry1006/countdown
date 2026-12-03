"use strict";
window.Countdown = (() => {
    const $ = (id) => document.getElementById(id);
    const pad = (n) => String(n).padStart(2, "0");
    function split(s, days = false) {
        s = Math.max(0, Math.floor(s));
        return days
            ? [
                  Math.floor(s / 86400),
                  Math.floor(s / 3600) % 24,
                  Math.floor(s / 60) % 60,
                  s % 60,
              ]
            : [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
    }
    function digits(id, values, days = false) {
        const el = $(id),
            labels = days
                ? ["Ngày", "Giờ", "Phút", "Giây"]
                : ["Giờ", "Phút", "Giây"];
        if (!el.children.length) {
            values.forEach((v, i) => {
                if (i) {
                    const sep = document.createElement("span");
                    sep.className = "colon";
                    sep.textContent = ":";
                    sep.setAttribute("aria-hidden", "true");
                    el.append(sep);
                }
                const cell = document.createElement("div");
                cell.className = "digit";
                const num = document.createElement("strong");
                const label = document.createElement("small");
                label.textContent = labels[i];
                cell.append(num, label);
                el.append(cell);
            });
        }
        el.querySelectorAll("strong").forEach((n, i) => {
            const value = pad(values[i]);
            if (n.textContent.length !== value.length)
                n.style.setProperty("--digit-count", value.length);
            if (n.textContent !== value) n.textContent = value;
        });
    }
    function route() {
        let id = location.hash.slice(1);
        if (!["home", "clock", "timer", "event", "settings"].includes(id))
            id = "home";
        document.querySelectorAll(".page").forEach((p) => (p.hidden = p.id !== id));
        document.querySelectorAll("nav a").forEach((a) => {
            const yes = a.hash === "#" + id;
            a.classList.toggle("active", yes);
            if (yes) a.setAttribute("aria-current", "page");
            else a.removeAttribute("aria-current");
        });
        $("generalFeatures").hidden = ["clock", "settings"].includes(id);
    }
    function bindNavigation() {
        const logo = $("homeLogo");
        const homeUrl = new URL(location.href);
        homeUrl.hash = "";
        logo.href = homeUrl.href;
        logo.addEventListener("click", event => {
            if (event.defaultPrevented || event.button !== 0 ||
                event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            if (location.href !== homeUrl.href) {
                history.pushState(null, "", homeUrl.href);
                route();
            }
        });
        window.addEventListener("hashchange", route);
        route();
    }
    return {byId: $, splitSeconds: split, renderDigits: digits, bindNavigation};
})();
