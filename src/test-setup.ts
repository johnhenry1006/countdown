import "@testing-library/jest-dom/vitest";

// jsdom does not implement canvas 2D context; return null cleanly so tests stay noise-free.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
