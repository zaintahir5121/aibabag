/* Loads the 3D figure when the page is ready and the device can carry it. The drawing stays if anything is missing. */
const guru = document.getElementById('guru'), net = navigator.connection;
const ok = guru && !matchMedia('(prefers-reduced-motion:reduce)').matches && !net?.saveData && !/(^|-)2g/.test(net?.effectiveType || '') && (navigator.deviceMemory ?? 8) >= 3 && (navigator.hardwareConcurrency ?? 8) >= 4;
if (ok) { const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => import('./guru3d.js').then(m => m.mount(guru)).catch(e => console.warn('3D is not available', e))); if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); }
