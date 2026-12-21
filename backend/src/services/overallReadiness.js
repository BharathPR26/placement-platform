import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const bytes = readFileSync(new URL('../ml/readiness.json', import.meta.url));
const models = JSON.parse(bytes);
export const version = 'dnn-3.0-p2-' + createHash('sha256').update(bytes).digest('hex').slice(0,10);
import {createScorer} from './readinessCore.js';
export const {overallReadiness,companyReadiness,eligibility}=createScorer(models,version);
