import {createScorer} from '../../backend/src/services/readinessCore.js';
import models from '../../backend/src/ml/readiness.json';
export const {overallReadiness,companyReadiness,eligibility}=createScorer(models,DEMO_MODEL);