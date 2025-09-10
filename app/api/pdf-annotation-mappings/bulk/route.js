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
    

    const mappings = Array.isArray(body) ? body : [body];
    

    for (const mapping of mappings) {
      const requiredFields = ['process', 'form_id', 'field_id', 'field_name', 'field_header', 'bbox', 'page', 'field_type'];
      for (const field of requiredFields) {
        if (!mapping[field]) {
          return NextResponse.json(
            { error: `Missing required field: ${field}` },
            { status: 400 }
          );
        }
      }
      

      if (!Array.isArray(mapping.bbox) || mapping.bbox.length !== 4) {
        return NextResponse.json(
          { error: 'BBox must be an array of 4 coordinates [x1, y1, x2, y2]' },
          { status: 400 }
        );
      }
    }
    

    const savedMappings = [];
    
    for (const mapping of mappings) {

      const existingMapping = await PdfAnnotation.findOne({
        process: mapping.process,
        form_id: mapping.form_id,
        field_id: mapping.field_id
      });
      
      if (existingMapping) {

        Object.assign(existingMapping, mapping);
        const updated = await existingMapping.save();
        savedMappings.push(updated);
      } else {

        const newMapping = new PdfAnnotation(mapping);
        const saved = await newMapping.save();
        savedMappings.push(saved);
      }
    }
    
    return NextResponse.json({
      success: true,
      message: `Successfully saved ${savedMappings.length} mapping(s)`,
      data: savedMappings
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error saving PDF annotations:', error);
    return NextResponse.json(
      { error: 'Failed to save PDF annotations', details: error.message },
      { status: 500 }
    );
  }
}
