const ctx: any = new Proxy({}, { get: (_t, k) => (k === "canvas" ? {} : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop: () => {} }) : () => {}), set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
(globalThis as any).window = globalThis; (globalThis as any).addEventListener = () => {}; (globalThis as any).removeEventListener = () => {};
export {};
