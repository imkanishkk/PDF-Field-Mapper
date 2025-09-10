import mongoose from 'mongoose';

const PdfProcessSchema = new mongoose.Schema({
  process_id: {
    type: Number,
    required: true,
    unique: true
  },
  pdf_filename: {
    type: String,
    required: true
  },
  pdf_path: {
    type: String,
    required: true
  },
  total_pages: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['uploaded', 'processing', 'mapped', 'completed'],
    default: 'uploaded'
  },
  form_id: {
    type: Number,
    required: true
  }
}, {
  timestamps: true
});

export default mongoose.models.PdfProcess || mongoose.model('PdfProcess', PdfProcessSchema);
