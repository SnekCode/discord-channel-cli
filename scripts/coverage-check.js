#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "fs";

const HISTORY_FILE = "coverage-history.json";
const TEMP_FILE = "coverage/.coverage-pending.json";
const COVERAGE_FILE = "coverage/coverage-summary.json";

const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

let loadHistory = () => {
  if (!existsSync(HISTORY_FILE)) return {};
  return JSON.parse(readFileSync(HISTORY_FILE, "utf-8"));
};

let getLatestCoverage = (history) => {
  let entries = Object.entries(history);
  if (entries.length === 0) return null;

  let sorted = entries.sort((a, b) =>
    new Date(b[1].timestamp) - new Date(a[1].timestamp)
  );
  return sorted[0][1];
};

let loadCurrentCoverage = () => {
  if (!existsSync(COVERAGE_FILE)) {
    console.error(`${RED}Coverage file not found. Run tests with coverage first.${RESET}`);
    process.exit(1);
  }
  let summary = JSON.parse(readFileSync(COVERAGE_FILE, "utf-8"));
  return {
    lines: summary.total.lines.pct,
    functions: summary.total.functions.pct,
  };
};

let savePending = (coverage) => {
  writeFileSync(TEMP_FILE, JSON.stringify({
    lines: coverage.lines,
    functions: coverage.functions,
    timestamp: new Date().toISOString(),
  }));
};

let formatPct = (pct) => pct.toFixed(2) + "%";

let formatChange = (current, previous) => {
  let diff = current - previous;
  let color = diff >= 0 ? GREEN : RED;
  let arrow = diff >= 0 ? "↑" : "↓";
  let sign = diff >= 0 ? "+" : "";
  return `${color}${sign}${diff.toFixed(2)}% ${arrow}${RESET}`;
};

let formatCurrent = (current, previous) => {
  let diff = current - previous;
  let color = diff >= 0 ? GREEN : RED;
  return `${color}${formatPct(current)}${RESET}`;
};

let run = () => {
  let current = loadCurrentCoverage();
  let history = loadHistory();
  let previous = getLatestCoverage(history);

  savePending(current);

  console.log("");
  console.log("==========================================");
  console.log(`${BOLD}COVERAGE REPORT${RESET}`);
  console.log("==========================================");

  if (previous === null) {
    console.log(`Lines:     ${YELLOW}${formatPct(current.lines)}${RESET}`);
    console.log(`Functions: ${YELLOW}${formatPct(current.functions)}${RESET}`);
    console.log("");
    console.log(`${YELLOW}No previous coverage recorded${RESET}`);
  } else {
    let prevLines = previous.lines ?? previous;
    let prevFuncs = previous.functions ?? 0;

    console.log("           Previous → Current    Change");
    console.log(`Lines:     ${formatPct(prevLines).padEnd(8)} → ${formatCurrent(current.lines, prevLines).padEnd(18)} ${formatChange(current.lines, prevLines)}`);
    console.log(`Functions: ${formatPct(prevFuncs).padEnd(8)} → ${formatCurrent(current.functions, prevFuncs).padEnd(18)} ${formatChange(current.functions, prevFuncs)}`);
  }

  console.log("==========================================");
  console.log("");
};

run();
