import { Router } from 'express';
import {
  createRoom,
  getRoomById,
  getRooms,
  joinRoom,
  leaveRoom,
  removeParticipant,
  updateRoom,
} from '../controllers/roomController.js';
import { getMessages, postMessage } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  createRoomSchema,
  joinRoomSchema,
  sendMessageSchema,
  updateRoomSchema,
} from '../utils/validators.js';

const router = Router();

router.use(protect);

router.post('/', validateBody(createRoomSchema), createRoom);
router.get('/', getRooms);
router.post('/join', validateBody(joinRoomSchema), joinRoom);
router.get('/:roomId', getRoomById);
router.put('/:roomId', validateBody(updateRoomSchema), updateRoom);
router.post('/:roomId/leave', leaveRoom);
router.delete('/:roomId/participants/:userId', removeParticipant);

router.get('/:roomId/messages', getMessages);
router.post('/:roomId/messages', validateBody(sendMessageSchema), postMessage);

export default router;
