import { Router } from 'express';
import * as certificates from '../controllers/certificate.controller.js';
import { certificateUpload } from '../middlewares/certificateUpload.js';
import { certificateBody } from '../validators/certificate.validators.js';
import { paginationQuery, idParam } from '../validators/common.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { profileBody, skillsQuery } from '../validators/profile.validators.js';
import * as controller from '../controllers/profile.controller.js';

const router = Router();
router.post('/certificates', authenticate, authorize('student'), certificateUpload, validate({body:certificateBody}), certificates.create);
router.get('/certificates', authenticate, authorize('student'), validate({query:paginationQuery}), certificates.list);
router.delete('/certificates/:id', authenticate, authorize('student'), validate({params:idParam}), certificates.remove);
router.get('/skills', authenticate, validate({ query: skillsQuery }), controller.skills);
router.get('/profile/me', authenticate, authorize('student'), controller.get);
router.put('/profile/me', authenticate, authorize('student'), validate({ body: profileBody }), controller.update);
export default router;
