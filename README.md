# Windwright
An original open world game for the browser. The wind has left the Isle of Tarrow; cross it on foot, by sail-cart and by kite-cape, wake five giant wind instruments, then ring the Great Carillon.

Play: `node serve.ts`, then open http://localhost:8080. Everything is static, offline and synthesised in code; three.js (MIT) is vendored under `game/vendor`.
Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts`. Tests and screenshots: `node tools/browser.mjs play` and `node tools/browser.mjs shots` (needs Playwright and Chromium).
