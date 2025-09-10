import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import PdfProcess from '@/models/PdfProcess';
import { PDFDocument } from 'pdf-lib';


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
    
    const formData = await request.formData();
    const file = formData.get('pdf');
    const form_id = formData.get('form_id') || 20; 
    
    if (!file) {
      return NextResponse.json(
        { error: 'No PDF file provided' },
        { status: 400 }
      );
    }
    

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'File must be a PDF' },
        { status: 400 }
      );
    }
    

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }
    

    const timestamp = Date.now();
    const filename = `${timestamp}_${file.name}`;
    const filepath = path.join(uploadsDir, filename);
    

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);
    

    let totalPages = 1;
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      totalPages = pdfDoc.getPageCount();
    } catch (error) {
      console.warn('Could not read PDF page count:', error.message);
    }
    

    const process_id = Math.floor(Math.random() * 10000) + 1;
    

    const pdfProcess = new PdfProcess({
      process_id,
      pdf_filename: file.name,
      pdf_path: `/uploads/${filename}`,
      total_pages: totalPages,
      form_id: parseInt(form_id),
      status: 'uploaded'
    });
    
    await pdfProcess.save();
    
    return NextResponse.json({
      success: true,
      message: 'PDF uploaded successfully',
      data: {
        process_id,
        filename: file.name,
        path: `/uploads/${filename}`,
        total_pages: totalPages,
        form_id: parseInt(form_id)
      }
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error uploading PDF:', error);
    return NextResponse.json(
      { error: 'Failed to upload PDF', details: error.message },
      { status: 500 }
    );
  }
}
