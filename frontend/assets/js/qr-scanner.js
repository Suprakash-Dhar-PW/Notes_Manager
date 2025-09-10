/**
 * QR Code Scanner and PDF Merger Functionality
 * This file provides QR code scanning and PDF merging capabilities
 * for both admin and student interfaces.
 */

class QRScanner {
  constructor(containerId, onScanSuccess) {
    this.containerId = containerId;
    this.onScanSuccess = onScanSuccess;
    this.html5QrCode = null;
    this.isScanning = false;
  }

  // Initialize the QR scanner
  init() {
    const container = document.getElementById(this.containerId);
    if (!container) {
      console.error(`Container with ID ${this.containerId} not found`);
      return false;
    }

    // Create scanner UI elements
    container.innerHTML = `
      <div class="qr-scanner-container">
        <div id="qr-reader" style="width: 100%;"></div>
        <div id="qr-reader-results" class="mt-3"></div>
      </div>
    `;

    this.html5QrCode = new Html5Qrcode("qr-reader");
    return true;
  }

  // Start scanning for QR codes
  startScanner() {
    if (!this.html5QrCode) {
      console.error('QR Scanner not initialized');
      return false;
    }

    const qrCodeSuccessCallback = (decodedText, decodedResult) => {
      this.handleScanSuccess(decodedText, decodedResult);
    };

    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    // Start scanning using the device camera
    this.html5QrCode.start(
      { facingMode: "environment" },
      config,
      qrCodeSuccessCallback
    ).then(() => {
      this.isScanning = true;
      console.log('QR scanning started');
    }).catch(err => {
      console.error('Error starting QR scanner:', err);
    });

    return true;
  }

  // Stop the QR scanner
  stopScanner() {
    if (this.html5QrCode && this.isScanning) {
      this.html5QrCode.stop().then(() => {
        this.isScanning = false;
        console.log('QR scanning stopped');
      }).catch(err => {
        console.error('Error stopping QR scanner:', err);
      });
    }
  }

  // Handle successful QR code scan
  handleScanSuccess(decodedText, decodedResult) {
    // Display the result
    const resultsElement = document.getElementById('qr-reader-results');
    if (resultsElement) {
      resultsElement.innerHTML = `<div class="alert alert-success">QR Code detected: ${decodedText}</div>`;
    }

    // Check if the decoded text is a URL
    if (this.isValidURL(decodedText)) {
      // Check if it's a PDF URL
      if (decodedText.toLowerCase().endsWith('.pdf')) {
        // Call the provided callback with the URL
        if (typeof this.onScanSuccess === 'function') {
          this.onScanSuccess(decodedText);

          // Directly open the PDF in a new tab
          window.open(decodedText, '_blank');
        }
      } else {
        // Try to fetch the URL and check if it's a PDF or contains PDF links
        this.checkURLForPDF(decodedText, resultsElement);
      }
    } else {
      if (resultsElement) {
        resultsElement.innerHTML += `<div class="alert alert-warning">The scanned QR code is not a valid URL.</div>`;
      }
    }
  }

  // Check if a URL points to a PDF or contains PDF links
  checkURLForPDF(url, resultsElement) {
    if (resultsElement) {
      resultsElement.innerHTML += `<div class="alert alert-info">Checking URL for PDF content...</div>`;
    }

    // Call the server to check the URL
    fetch('/api/check-url-for-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url })
    })
      .then(response => response.json())
      .then(data => {
        if (data.success && data.isPDF) {
          if (resultsElement) {
            resultsElement.innerHTML += `<div class="alert alert-success">PDF content found at URL.</div>`;
          }

          // Call the provided callback with the URL
          if (typeof this.onScanSuccess === 'function') {
            this.onScanSuccess(url);

            // If the server returned a direct PDF URL, open it
            if (data.pdfUrl) {
              window.open(data.pdfUrl, '_blank');
            }
          }
        } else {
          if (resultsElement) {
            resultsElement.innerHTML += `<div class="alert alert-warning">The URL does not point to a PDF file.</div>`;
          }
        }
      })
      .catch(error => {
        console.error('Error checking URL for PDF:', error);
        if (resultsElement) {
          resultsElement.innerHTML += `<div class="alert alert-danger">Error checking URL: ${error.message}</div>`;
        }
      });
  }

  // ✅ Correctly inside the class now
  isValidURL(str) {
    try {
      new URL(str);
      return true;
    } catch (e) {
      return false;
    }
  }
}

class PDFManager {
  constructor() {
    this.selectedPDFs = [];
  }

  // Add a PDF to the selection for merging
  addPDFToSelection(pdfPath, pdfName) {
    // Check if the PDF is already in the selection
    const existingIndex = this.selectedPDFs.findIndex(pdf => pdf.path === pdfPath);
    if (existingIndex === -1) {
      this.selectedPDFs.push({ path: pdfPath, name: pdfName });
      return true;
    }
    return false;
  }

  // Remove a PDF from the selection
  removePDFFromSelection(pdfPath) {
    const initialLength = this.selectedPDFs.length;
    this.selectedPDFs = this.selectedPDFs.filter(pdf => pdf.path !== pdfPath);
    return initialLength !== this.selectedPDFs.length;
  }

  // Clear the PDF selection
  clearSelection() {
    this.selectedPDFs = [];
  }

  // Get the current selection
  getSelection() {
    return [...this.selectedPDFs];
  }

  // Request PDF merge from the server
  mergePDFs(outputFileName) {
    if (this.selectedPDFs.length < 2) {
      return Promise.reject(new Error('At least two PDFs must be selected for merging'));
    }

    const pdfPaths = this.selectedPDFs.map(pdf => pdf.path);

    return fetch('/api/merge-pdfs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        pdfPaths,
        outputFileName: outputFileName || `merged_${Date.now()}.pdf`
      })
    })
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to merge PDFs');
        }
        return response.json();
      });
  }

  // Handle a PDF URL from QR code
  handlePDFFromURL(pdfUrl) {
    return fetch('/api/fetch-pdf-from-url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url: pdfUrl })
    })
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to fetch PDF from URL');
        }
        return response.json();
      });
  }
}

// Export the classes for use in other files
window.QRScanner = QRScanner;
window.PDFManager = PDFManager;
