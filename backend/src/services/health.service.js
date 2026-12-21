import { enabled } from '../ai/freeGemini.js';
import { env } from '../config/env.js';
import { version } from './overallReadiness.js';

/**
 * The embedded readiness networks are loaded when the backend starts.
 */
export async function getHealth() {
  return {
    status: 'ok',
    environment: env.NODE_ENV,
    ml_reachable: Boolean(version),
    model_version: version,
    student_archive:env.STUDENT_ARCHIVE==='true',
    assessments: {available:true,gemini_configured:Boolean(enabled(env)),
      interview_audio:enabled(env)&&env.STUDENT_ARCHIVE==='true'},
    timestamp: new Date().toISOString(),
  };
}
