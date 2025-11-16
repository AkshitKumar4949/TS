import express from 'express';
import { saveMessage, getMessages, getChatPartners } from '../controllers/chatController.js';

const router = express.Router();

router.post('/message', saveMessage);
router.get('/messages', getMessages);
router.get('/partners', getChatPartners);

export default router;
