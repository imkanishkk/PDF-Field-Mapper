import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import PdfAnnotation from '@/models/PdfAnnotation';


async function connectDB() {
  if (mongoose.connections[0].readyState) {
    return;
  }
  
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pdf-annotation-system');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

export async function POST(request) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { process_id, form_id } = body;
    

    let query = {};
    if (process_id) {
      query.process = parseInt(process_id);
    }
    if (form_id) {
      query.form_id = parseInt(form_id);
    }
    

    const annotations = await PdfAnnotation.find(query).sort({ page: 1, field_id: 1 });
    

    const transformedData = annotations.map(annotation => ({
      id: annotation.field_id,
      annotation: {
        bbox: {
          x1: annotation.bbox[0],
          y1: annotation.bbox[1],
          x2: annotation.bbox[2],
          y2: annotation.bbox[3]
        },
        page: annotation.page,
        field_id: annotation.field_id,
        field_name: annotation.field_name,
        field_header: annotation.field_header,
        field_type: annotation.field_type,
        process: annotation.process,
        form_id: annotation.form_id,
        scale: annotation.scale,
        required: annotation.metadata?.required || false,
        metadata: annotation.metadata,
        created_at: annotation.createdAt
      },
      table_name: annotation.table_name || `table_${annotation.process}_qc`,
      field_name: annotation.field_name,
      field_type: annotation.field_type,
      max_length: annotation.metadata?.max_length || 0,
      relation_type: annotation.relation_type || "",
      related_table_name: annotation.related_table_name || "",
      related_field: annotation.related_field || "",
      group: annotation.group || 1,
      field_header: annotation.field_header,
      placeholder: annotation.metadata?.placeholder || annotation.field_name,
      required: annotation.metadata?.required || false,
      field_options: annotation.metadata?.field_options || "[]",
      types: annotation.types || annotation.field_type.toLowerCase().replace('field', ''),
      validation_code: annotation.metadata?.validation_code || null,
      required_if: annotation.metadata?.required_if || null,
      regex_ptn: annotation.metadata?.regex_ptn || null,
      form_id: annotation.form_id,
      process_id: annotation.process.toString()
    }));
    
    return NextResponse.json(transformedData, { status: 200 });
    
  } catch (error) {
    console.error('Error fetching PDF annotations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch PDF annotations', details: error.message },
      { status: 500 }
    );
  }
}
