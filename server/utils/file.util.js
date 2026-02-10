const fs = require('fs').promises;
const path = require('path');
const multer = require('multer');
const csv = require('csv-parser');
const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');
const { createReadStream, createWriteStream } = require('fs');

/**
 * Multer storage configuration
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    cb(null, `${nameWithoutExt}-${uniqueSuffix}${ext}`);
  }
});

/**
 * File filter for uploads
 */
function fileFilter(req, file, cb) {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/jpg',
    'application/pdf',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, PDF, CSV, and Excel files are allowed.'));
  }
}

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: fileFilter
});

/**
 * Create upload directory if it doesn't exist
 */
async function createUploadDirectory() {
  const uploadDir = path.join(__dirname, '../../uploads');
  try {
    await fs.access(uploadDir);
  } catch {
    await fs.mkdir(uploadDir, { recursive: true });
    console.log('Upload directory created');
  }
}

/**
 * Delete a file
 * @param {String} filePath 
 */
async function deleteFile(filePath) {
  try {
    await fs.unlink(filePath);
    return { success: true };
  } catch (error) {
    console.error('File deletion error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Read CSV file and return array of data
 */
function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(error));
  });
}

/**
 * Read Excel file and return array of data
 */
function readExcel(filePath) {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    return data;
  } catch (error) {
    console.error('Excel read error:', error);
    throw new Error('Failed to read Excel file');
  }
}

/**
 * Write array data to CSV file
 */
async function writeCSV(filePath, data) {
  try {
    const { stringify } = require('csv-stringify/sync');
    const csvContent = stringify(data, { header: true });
    await fs.writeFile(filePath, csvContent);
    return { success: true, filePath };
  } catch (error) {
    console.error('CSV write error:', error);
    throw new Error('Failed to write CSV file');
  }
}

/**
 * Write array data to Excel file
 */
async function writeExcel(filePath, data, sheetName = 'Sheet1') {
  try {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, filePath);
    return { success: true, filePath };
  } catch (error) {
    console.error('Excel write error:', error);
    throw new Error('Failed to write Excel file');
  }
}

/**
 * Generate PDF attendance report
 */
async function generateAttendancePDF(data, outputPath) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const stream = createWriteStream(outputPath);

      doc.pipe(stream);

      // Header
      doc.fontSize(20).text('Attendance Report', { align: 'center' });
      doc.moveDown();

      // Report details
      doc.fontSize(12);
      doc.text(`Subject: ${data.subject.name} (${data.subject.code})`);
      doc.text(`Period: ${data.dateRange.from} to ${data.dateRange.to}`);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`);
      doc.moveDown();

      // Table header
      doc.fontSize(10);
      const tableTop = doc.y;
      const col1X = 50; // Roll No
      const col2X = 150; // Name
      const col3X = 250; // Total
      const col4X = 350; // Present
      const col5X = 450; // Percentage

      doc.text('Roll No', col1X, tableTop);
      doc.text('Name', col2X, tableTop);
      doc.text('Total', col3X, tableTop);
      doc.text('Present', col4X, tableTop);
      doc.text('Percentage', col5X, tableTop);

      doc.moveTo(col1X, tableTop + 15)
        .lineTo(550, tableTop + 15)
        .stroke();

      let currentY = tableTop + 25;

      data.students.forEach((student) => {
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }
        doc.text(student.rollNumber, col1X, currentY);
        doc.text(student.name.substring(0, 15), col2X, currentY);
        doc.text(student.totalClasses.toString(), col3X, currentY);
        doc.text(student.attendedClasses.toString(), col4X, currentY);
        doc.text(`${student.percentage}%`, col5X, currentY);

        currentY += 20;
      });

      doc.moveDown(2);
      doc.fontSize(12);
      doc.text(`Total Students: ${data.students.length}`);
      doc.text(`Average Attendance: ${data.averageAttendance}%`);

      doc.fontSize(8);
      doc.text('Generated by Attendance Management System', 50, 750, { align: 'center' });

      doc.end();

      stream.on('finish', () => resolve({ success: true, filePath: outputPath }));
      stream.on('error', (error) => reject(error));
    } catch (error) {
      console.error('PDF generation error:', error);
      reject(error);
    }
  });
}

/**
 * Export attendance to CSV
 */
async function exportAttendanceToCSV(attendanceData, outputPath) {
  try {
    const csvData = attendanceData.map(record => ({
      'Roll Number': record.student.rollNumber,
      'Name': record.student.name,
      'Subject': record.subject.name,
      'Date': new Date(record.date).toLocaleDateString(),
      'Status': record.isPresent ? 'Present' : 'Absent',
      'Type': record.type
    }));
    return await writeCSV(outputPath, csvData);
  } catch (error) {
    console.error('Export to CSV error:', error);
    throw new Error('Failed to export attendance to CSV');
  }
}

/**
 * Export attendance to Excel
 */
async function exportAttendanceToExcel(attendanceData, outputPath) {
  try {
    const excelData = attendanceData.map(record => ({
      'Roll Number': record.student.rollNumber,
      'Name': record.student.name,
      'Subject': record.subject.name,
      'Date': new Date(record.date).toLocaleDateString(),
      'Status': record.isPresent ? 'Present' : 'Absent',
      'Type': record.type
    }));
    return await writeExcel(outputPath, excelData, 'Attendance');
  } catch (error) {
    console.error('Export to Excel error:', error);
    throw new Error('Failed to export attendance to Excel');
  }
}

/**
 * Parse bulk upload file (CSV or Excel)
 */
async function parseBulkUploadFile(filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    let data;
    if (ext === '.csv') {
      data = await readCSV(filePath);
    } else if (ext === '.xlsx' || ext === '.xls') {
      data = readExcel(filePath);
    } else {
      throw new Error('Unsupported file format');
    }
    return data;
  } catch (error) {
    console.error('Bulk upload parse error:', error);
    throw new Error('Failed to parse bulk upload file');
  }
}

/**
 * Validate uploaded file (Multer file object)
 */
function validateUploadedFile(file) {
  if (!file) {
    return { valid: false, message: 'No file uploaded' };
  }

  const maxSize = 5 * 1024 * 1024; // 5 MB
  if (file.size > maxSize) {
    return { valid: false, message: 'File size exceeds 5MB limit' };
  }

  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf', '.csv', '.xlsx', '.xls'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return { valid: false, message: 'Invalid file type' };
  }
  return { valid: true };
}

/**
 * Get file extension (lowercase, with leading dot)
 */
function getFileExtension(filename) {
  return path.extname(filename).toLowerCase();
}

/**
 * Get file size in human-readable format
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Clean up old files in a directory
 */
async function cleanupOldFiles(directory, daysOld = 7) {
  try {
    const files = await fs.readdir(directory);
    const now = Date.now();
    const maxAge = daysOld * 24 * 60 * 60 * 1000;
    let deletedCount = 0;

    for (const file of files) {
      const filePath = path.join(directory, file);
      const stats = await fs.stat(filePath);
      if (now - stats.mtimeMs > maxAge) {
        await fs.unlink(filePath);
        deletedCount++;
      }
    }

    console.log(`Cleaned up ${deletedCount} old files`);
    return { success: true, deletedCount };
  } catch (error) {
    console.error('Cleanup error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Generate a unique filename from original
 */
function generateUniqueFilename(originalName) {
  const ext = path.extname(originalName);
  const nameWithoutExt = path.basename(originalName, ext);
  const timestamp = Date.now();
  const random = Math.round(Math.random() * 1e9);
  return `${nameWithoutExt}-${timestamp}-${random}${ext}`;
}

/**
 * Check if a file exists (async)
 */
async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensure directory exists
 */
async function ensureDirectoryExists(dirPath) {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

/**
 * Get file info as object
 */
async function getFileInfo(filePath) {
  try {
    const stats = await fs.stat(filePath);
    return {
      size: stats.size,
      formattedSize: formatFileSize(stats.size),
      created: stats.birthtime,
      modified: stats.mtime,
      extension: path.extname(filePath),
      name: path.basename(filePath)
    };
  } catch (error) {
    console.error('Get file info error:', error);
    throw new Error('Failed to get file information');
  }
}

module.exports = {
  upload,
  createUploadDirectory,
  deleteFile,
  readCSV,
  readExcel,
  writeCSV,
  writeExcel,
  generateAttendancePDF,
  exportAttendanceToCSV,
  exportAttendanceToExcel,
  parseBulkUploadFile,
  validateUploadedFile,
  getFileExtension,
  formatFileSize,
  cleanupOldFiles,
  generateUniqueFilename,
  fileExists,
  ensureDirectoryExists,
  getFileInfo
};