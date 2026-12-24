#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const run = (command, args) => {
  console.log(`\n$ ${command} ${args.join(" ")}`);
  execFileSync(command, args, { cwd: root, stdio: "inherit" });
};
run(process.execPath, ["scripts/verify-product-catalog.mjs"]);
run(process.execPath, ["scripts/performance-budget.mjs"]);
run(process.execPath, ["scripts/verify-pulse.mjs"]);
run(process.execPath, ["scripts/build-zh-home.mjs", "--check"]);
run(process.execPath, ["scripts/build-landing-pages.mjs", "--check"]);
run(process.execPath, ["scripts/build-content.mjs", "--check"]);
run(process.execPath, ["scripts/build-media.mjs", "--check"]);
run(process.execPath, ["scripts/build-factchecks.mjs", "--check"]);
run(process.execPath, ["--test", "scripts/factcheck-pages.test.mjs"]);
run(process.execPath, ["--test", "scripts/media.test.mjs"]);
run(process.execPath, ["--check", "scripts/build-pulse.mjs"]);
run(process.execPath, ["--test", "scripts/build-news-html.test.mjs", "scripts/deploy-news.test.mjs"]);
run(process.execPath, ["--check", "assets/home/home.js"]);
run(process.execPath, ["--check", "assets/home/landing.js"]);
run(process.execPath, ["--check", "assets/store-links.js"]);
run(process.execPath, ["--test", "scripts/web-ownership.test.cjs", "assets/demo/demo.test.cjs", "assets/home/home.test.cjs", "scripts/home-html.test.mjs", "scripts/landing-pages.test.mjs", "scripts/dappgo-dev-client.test.mjs", "scripts/content-pages.test.mjs", "scripts/indexnow-ping.test.mjs", "scripts/teaching-rsi.test.mjs", "scripts/learn-links.test.mjs"]);
run(process.execPath, ["--check", "assets/demo/demo.js"]);
run(process.execPath, ["--check", "news/assets/news.js"]);
run(process.execPath, ["news/tests/contract.mjs"]);
run(process.execPath, ["news/tests/analysis.mjs"]);
run(process.execPath, ["--test", "news/tests/interactions.mjs"]);
run(process.execPath, ["--test", "news/tests/engagement.mjs"]);
run(process.execPath, ["--test", "news/tests/proxy.mjs"]);
run(process.execPath, ["--test", "news/tests/go.mjs"]);
run(process.env.PYTHON || "python3", ["-m", "unittest", "-v", "tests/test_ai_readiness.py"]);
console.log("\nQuality gate passed. GitHub Actions is paused by Owner instruction and was not run.");
