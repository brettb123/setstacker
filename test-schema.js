import { parseRoutine } from './src/schema.js';
import * as fs from 'fs';

const routine = JSON.parse(fs.readFileSync('./routines/push-day.json', 'utf-8'));
const parsed = parseRoutine(routine);

console.log(`Routine: ${parsed.name}`);
console.log(`Total steps: ${parsed.steps.length}\n`);

parsed.steps.forEach((step, i) => {
  console.log(`${i + 1}. [${step.type.toUpperCase()}] ${step.name}${step.set ? ` (Set ${step.set})` : ''}`);
  if (step.fields.length > 0) {
    console.log(`   Fields: ${step.fields.join(', ')}`);
  }
  if (step.timer) {
    console.log(`   Timer: ${step.timer.mode}${step.timer.seconds ? ` (${step.timer.seconds}s)` : ''}`);
  }
  if (step.rest_seconds) {
    console.log(`   Rest: ${step.rest_seconds}s`);
  }
});
