import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import { paginationQuery, idParam } from '../validators/common.js';
import * as company from '../controllers/company.controller.js';
const router = Router();
router.get('/', authenticate, validate({query:paginationQuery}), company.list);
router.get('/:id', authenticate, validate({params:idParam}), company.get);
export default router;
