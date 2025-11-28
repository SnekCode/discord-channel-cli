#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "fs";
import { execSync } from "child_process";

const HISTORY_FILE = "coverage-history.json";
const TEMP_FILE = "coverage/.coverage-pending.json";

let loadHistory = () => {
  if (!existsSync(HISTORY_FILE)) return {};
  return JSON.parse(readFileSync(HISTORY_FILE, "utf-8"));
};

let saveHistory = (history) => {
  writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2) + "\n");
};

let getCommitHash = () => {
  return execSync("git rev-parse HEAD", { encoding: "utf-8" }).trim();
};

let run = () => {
  if (!existsSync(TEMP_FILE)) {
    console.log("No pending coverage to record");
    return;
  }

  let pending = JSON.parse(readFileSync(TEMP_FILE, "utf-8"));
  let history = loadHistory();
  let hash = getCommitHash();

  history[hash] = pending;
  saveHistory(history);
  unlinkSync(TEMP_FILE);

  console.log(`Coverage recorded for ${hash.slice(0, 7)}: lines ${pending.lines.toFixed(2)}%, functions ${pending.functions.toFixed(2)}%`);
};

run();
