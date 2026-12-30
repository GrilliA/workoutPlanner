#!/usr/bin/env node
// Riassume i giri di review dei task in local-notes/tasks, raggruppati per
// configurazione del developer. Legge la riga «Misure:» del file del task;
// per i file che non ce l'hanno stima giri e finding dal testo (gruppo «stimato»).
//
// Uso: node task_metrics.mjs [directory dei task]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const tasksDir = process.argv[2] ?? 'local-notes/tasks';

const maxMatch = (text, pattern) =>
  Math.max(0, ...[...text.matchAll(pattern)].map((match) => Number(match[1])));

const parseMeasures = (line) =>
  Object.fromEntries(
    line
      .replace(/^Misure:\s*/, '')
      .split('·')
      .map((pair) => pair.trim().split('='))
      .filter((pair) => pair.length === 2),
  );

const readTask = (file) => {
  const text = readFileSync(join(tasksDir, file), 'utf8');
  const line = text.split('\n').find((row) => row.startsWith('Misure:'));
  if (line) {
    const measures = parseMeasures(line);
    return {
      group: `${measures.orchestratore ?? 'non indicato'} → ${measures.developer ?? 'non indicato'}`,
      rounds: Number(measures['giri-review'] ?? 0),
      findings: Number(measures.finding ?? 0),
      checklist: (measures.checklist ?? '').split(',').filter(Boolean),
    };
  }
  const rounds = Math.max(
    maxMatch(text, /fe-reviewer-(\d+)/g),
    maxMatch(text, /be-reviewer-(\d+)/g),
    maxMatch(text, /Review (\d+)/g),
    maxMatch(text, /(\d+)° giro/g),
  );
  if (rounds === 0) return null;
  return { group: 'stimato', rounds, findings: maxMatch(text, /\bR(\d+)\b/g), checklist: [] };
};

const tasks = readdirSync(tasksDir)
  .filter((file) => file.endsWith('.md'))
  .map(readTask)
  .filter(Boolean);

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const groups = Map.groupBy(tasks, (task) => task.group);

console.log('orchestratore → developer | task | giri review (mediana) | finding (mediana) | task chiusi al primo giro');
for (const [group, items] of groups) {
  const firstRound = items.filter((task) => task.rounds <= 1).length;
  console.log(
    `${group} | ${items.length} | ${median(items.map((task) => task.rounds))} | ${median(
      items.map((task) => task.findings),
    )} | ${firstRound}`,
  );
}

const checklistCounts = Map.groupBy(
  tasks.flatMap((task) => task.checklist),
  (entry) => entry,
);
if (checklistCounts.size > 0) {
  console.log('\nvoce di checklist | task in cui compare');
  [...checklistCounts]
    .sort((a, b) => b[1].length - a[1].length)
    .forEach(([entry, hits]) => console.log(`${entry} | ${hits.length}`));
}
