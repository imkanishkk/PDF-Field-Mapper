import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import PdfProcess from '@/models/PdfProcess';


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
    const { process_id } = body;
    
    if (!process_id) {
      return NextResponse.json(
        { error: 'process_id is required' },
        { status: 400 }
      );
    }
    
 
    const pdfProcess = await PdfProcess.findOne({ process_id: parseInt(process_id) });
    
    if (!pdfProcess) {
      return NextResponse.json(
        { error: 'PDF process not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: {
        process_id: pdfProcess.process_id,
        pdf_filename: pdfProcess.pdf_filename,
        pdf_path: pdfProcess.pdf_path,
        total_pages: pdfProcess.total_pages,
        status: pdfProcess.status,
        form_id: pdfProcess.form_id,
        created_at: pdfProcess.createdAt,
        updated_at: pdfProcess.updatedAt
      }
    }, { status: 200 });
    
  } catch (error) {
    console.error('Error fetching PDF process:', error);
    return NextResponse.json(
      { error: 'Failed to fetch PDF process', details: error.message },
      { status: 500 }
    );
  }
}
