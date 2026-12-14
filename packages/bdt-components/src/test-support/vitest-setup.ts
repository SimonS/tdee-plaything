/// <reference types="vitest/globals" />
import "@testing-library/jest-dom/vitest";
import ResizeObserver from "resize-observer-polyfill";

globalThis.ResizeObserver = ResizeObserver;
