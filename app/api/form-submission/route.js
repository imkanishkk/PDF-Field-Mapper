import { NextResponse } from 'next/server';
import connectDB from '../../../lib/mongodb';
import mongoose from 'mongoose';


const FormSubmissionSchema = new mongoose.Schema({
  process_id: { type: Number, required: true },
  form_id: { type: Number, required: true },
  form_data: { type: Object, required: true },
  submitted_at: { type: Date, default: Date.now },
  status: { type: String, default: 'submitted' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});


const FormSubmission = mongoose.models.FormSubmission || mongoose.model('FormSubmission', FormSubmissionSchema);

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const { process_id, form_id, form_data, submitted_at, status } = body;


    if (!process_id || !form_id || !form_data) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Missing required fields: process_id, form_id, and form_data are required' 
        },
        { status: 400 }
      );
    }


    if (typeof form_data !== 'object' || Array.isArray(form_data)) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'form_data must be a valid object' 
        },
        { status: 400 }
      );
    }


    const existingSubmission = await FormSubmission.findOne({ 
      process_id: process_id,
      form_id: form_id 
    });

    let submission;
    
    if (existingSubmission) {

      existingSubmission.form_data = form_data;
      existingSubmission.submitted_at = submitted_at || new Date();
      existingSubmission.status = status || 'submitted';
      existingSubmission.updated_at = new Date();
      
      submission = await existingSubmission.save();
    } else {

      submission = new FormSubmission({
        process_id,
        form_id,
        form_data,
        submitted_at: submitted_at || new Date(),
        status: status || 'submitted'
      });
      
      submission = await submission.save();
    }

    return NextResponse.json({
      success: true,
      message: 'Form submitted successfully',
      data: {
        id: submission._id,
        process_id: submission.process_id,
        form_id: submission.form_id,
        status: submission.status,
        submitted_at: submission.submitted_at
      }
    });

  } catch (error) {
    console.error('Form submission error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Internal server error',
        error: error.message 
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const process_id = searchParams.get('process_id');
    const form_id = searchParams.get('form_id');

    if (!process_id) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'process_id parameter is required' 
        },
        { status: 400 }
      );
    }

    const query = { process_id: parseInt(process_id) };
    if (form_id) {
      query.form_id = parseInt(form_id);
    }

    const submissions = await FormSubmission.find(query).sort({ submitted_at: -1 });

    return NextResponse.json({
      success: true,
      data: submissions
    });

  } catch (error) {
    console.error('Form submission fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Internal server error',
        error: error.message 
      },
      { status: 500 }
    );
  }
}
