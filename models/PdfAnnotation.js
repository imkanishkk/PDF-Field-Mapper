import mongoose from 'mongoose';

const PdfAnnotationSchema = new mongoose.Schema({
  process: {
    type: Number,
    required: true
  },
  form_id: {
    type: Number,
    required: true
  },
  field_id: {
    type: Number,
    required: true
  },
  field_name: {
    type: String,
    required: true
  },
  field_header: {
    type: String,
    required: true
  },
  bbox: {
    type: [Number],
    required: true,
    validate: {
      validator: function(v) {
        return v.length === 4;
      },
      message: 'BBox must contain exactly 4 coordinates [x1, y1, x2, y2]'
    }
  },
  page: {
    type: Number,
    required: true,
    min: 1
  },
  scale: {
    type: Number,
    required: true,
    default: 1.0
  },
  field_type: {
    type: String,
    required: true,
    enum: ['CharField', 'DateField', 'NumberField', 'EmailField', 'TextAreaField', 'SelectField']
  },
  metadata: {
    required: {
      type: Boolean,
      default: false
    },
    max_length: {
      type: Number,
      default: 0
    },
    placeholder: String,
    field_options: {
      type: String,
      default: '[]'
    },
    validation_code: String,
    required_if: String,
    regex_ptn: String
  },
  table_name: String,
  relation_type: String,
  related_table_name: String,
  related_field: String,
  group: {
    type: Number,
    default: 1
  },
  types: String
}, {
  timestamps: true
});

PdfAnnotationSchema.index({ process: 1, form_id: 1 });
PdfAnnotationSchema.index({ field_id: 1 });

export default mongoose.models.PdfAnnotation || mongoose.model('PdfAnnotation', PdfAnnotationSchema);
