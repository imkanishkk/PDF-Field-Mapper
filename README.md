# PDF Field Mapping & Annotation Management System

A professional Next.js application for mapping form fields on PDF documents with comprehensive REST API endpoints for seamless integration and automation.

## Overview

This system provides a complete solution for PDF form field mapping and annotation management, featuring RESTful APIs that enable developers to integrate PDF processing capabilities into their applications. The system supports field mapping, data validation, and form submission workflows through well-documented API endpoints.

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or cloud instance)
- Postman (for API testing)

### Installation

```bash
# Clone and install
git clone <repository-url>
cd assignment1
npm install

# Environment setup
cp env.example .env.local
# Edit .env.local with your MongoDB URI

# Start development server
npm run dev
```

**Base URL:** `http://localhost:3000`

## API Documentation

### 1. PDF Upload API
**Endpoint:** `POST /api/upload-pdf`

Upload PDF files and receive a unique process ID for field mapping operations.

**Postman Setup:**
- Method: `POST`
- URL: `{{base_url}}/api/upload-pdf`
- Body: `form-data`
- Key: `pdf` (File type)

**Response:**
```json
{
  "success": true,
  "message": "PDF uploaded successfully",
  "data": {
    "process_id": 1735123456789,
    "pdf_filename": "sample_form.pdf",
    "pdf_path": "/uploads/1735123456789_sample_form.pdf",
    "total_pages": 3,
    "form_id": 1
  }
}
```

### 2. Field Mapping API (Bulk Operations)
**Endpoint:** `POST /api/pdf-annotation-mappings/bulk/`

Save multiple field mappings with bounding box coordinates and metadata.

**Headers:** `Content-Type: application/json`

**Request Body:**
```json
[
  {
    "process": 1735123456789,
    "form_id": 1,
    "field_id": 1735123456790,
    "field_name": "first_name",
    "field_header": "First Name",
    "bbox": [100, 150, 300, 180],
    "page": 1,
    "scale": 1.0,
    "field_type": "CharField",
    "required": true,
    "metadata": {
      "required": true,
      "max_length": 50,
      "placeholder": "Enter your first name"
    }
  }
]
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully saved 2 field mappings",
  "saved_count": 2,
  "updated_count": 0
}
```

### 3. Fetch Field Mappings API
**Endpoint:** `POST /app_admin/api/fetch-create-table/`

Retrieve existing field mappings for a specific PDF process.

**Request Body:**
```json
{
  "process_id": 1735123456789,
  "form_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "field_1735123456790",
      "field_name": "first_name",
      "field_header": "First Name",
      "field_type": "CharField",
      "required": true,
      "page": 1,
      "bbox": [100, 150, 300, 180],
      "metadata": {
        "required": true,
        "max_length": 50,
        "placeholder": "Enter your first name"
      }
    }
  ]
}
```

### 4. Form Submission API
**Endpoint:** `POST /api/form-submission`

Submit form data with validation against mapped fields.

**Request Body:**
```json
{
  "process_id": 1735123456789,
  "form_id": 1,
  "form_data": {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890"
  },
  "status": "submitted"
}
```

### 5. Get PDF Process Info
**Endpoint:** `GET /api/get-pdf-process?process_id=1735123456789`

Retrieve PDF process information and metadata.

## Postman Collection Setup

### Environment Variables
Create a Postman environment with these variables:
```
base_url: http://localhost:3000
process_id: {{$timestamp}}
form_id: 1
```

### Pre-request Script (Global)
```javascript
// Auto-generate process_id if not set
if (!pm.environment.get("process_id")) {
    pm.environment.set("process_id", Date.now());
}
```

### Test Script Template
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Response has success field", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('success');
    pm.expect(jsonData.success).to.be.true;
});

// Auto-save process_id from upload response
if (pm.response.json().data && pm.response.json().data.process_id) {
    pm.environment.set("process_id", pm.response.json().data.process_id);
}
```

## Supported Field Types

| Field Type | Description | Validation Options |
|------------|-------------|-------------------|
| `CharField` | Text input | max_length, required, placeholder |
| `EmailField` | Email validation | required, placeholder |
| `DateField` | Date picker | required, format validation |
| `NumberField` | Numeric input | min_value, max_value, required |
| `SelectField` | Dropdown | options array, required |
| `TextAreaField` | Multi-line text | max_length, rows, required |

## API Testing Workflow

1. **Upload PDF** → Get `process_id`
2. **Save Field Mappings** → Use `process_id` from step 1
3. **Fetch Mappings** → Verify mappings were saved correctly
4. **Submit Form Data** → Test form submission with validation
5. **Get Submissions** → Verify data persistence

## Error Handling

### Standard Error Response Format
```json
{
  "success": false,
  "message": "Descriptive error message",
  "error": "Error type or code"
}
```

### Common HTTP Status Codes
- `200` - Success
- `400` - Bad Request (validation errors)
- `404` - Resource not found
- `500` - Internal server error

## Integration Examples

### JavaScript/Node.js
```javascript
const response = await fetch('http://localhost:3000/api/upload-pdf', {
  method: 'POST',
  body: formData
});
const result = await response.json();
```

### Python
```python
import requests

response = requests.post(
    'http://localhost:3000/api/upload-pdf',
    files={'pdf': open('document.pdf', 'rb')}
)
data = response.json()
```

### cURL
```bash
curl -X POST \
  http://localhost:3000/api/upload-pdf \
  -F 'pdf=@/path/to/document.pdf'
```

## Production Deployment

1. Set `MONGODB_URI` for production database
2. Configure environment variables
3. Build: `npm run build`
4. Start: `npm start`
5. Set up SSL/TLS for HTTPS endpoints

## Support

For detailed API examples and advanced usage, refer to the `POSTMAN_API_GUIDE.md` file included in this repository.
