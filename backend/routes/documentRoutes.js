import { Router } from 'express';
import {
  deleteDocument,
  getDocumentById,
  getDocuments,
  uploadDocumentController,
} from '../controllers/documentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router.post('/upload', uploadDocument.single('file'), uploadDocumentController);
router.get('/', getDocuments);
router.get('/:id', getDocumentById);
router.delete('/:id', deleteDocument);

export default router;
