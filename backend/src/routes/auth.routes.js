import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import { confirmationBody, loginBody, refreshBody, registerBody } from '../validators/auth.validators.js';

const router = Router();

// Public
router.post('/register', validate({ body: registerBody }), controller.register);
router.post('/login', validate({ body: loginBody }), controller.login);
router.post('/resend-confirmation', validate({ body: confirmationBody }), controller.resendConfirmation);
router.post('/refresh', validate({ body: refreshBody }), controller.refresh);

// Any signed-in user
router.post('/logout', authenticate, controller.logout);
router.get('/me', authenticate, controller.me);

export default router;
