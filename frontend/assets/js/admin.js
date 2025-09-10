document.addEventListener('DOMContentLoaded', function() {
  // Theme Toggle
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = themeToggle.querySelector('i');
  
  // Check for saved theme preference
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    themeIcon.classList.remove('fa-moon');
    themeIcon.classList.add('fa-sun');
  }
  
  // Theme toggle event listener
  themeToggle.addEventListener('click', function() {
    document.body.classList.toggle('dark-mode');
    
    if (document.body.classList.contains('dark-mode')) {
      localStorage.setItem('theme', 'dark');
      themeIcon.classList.remove('fa-moon');
      themeIcon.classList.add('fa-sun');
    } else {
      localStorage.setItem('theme', 'light');
      themeIcon.classList.remove('fa-sun');
      themeIcon.classList.add('fa-moon');
    }
  });
  
  // DOM Elements
  const loginSection = document.getElementById('login-section');
  const uploadSection = document.getElementById('upload-section');
  const qrScannerSection = document.getElementById('qr-scanner-section');
  const pdfMergeSection = document.getElementById('pdf-merge-section');
  const pdfListSection = document.getElementById('pdf-list-section');
  
  const loginForm = document.getElementById('login-form');
  const uploadForm = document.getElementById('upload-form');
  const uploadMessage = document.getElementById('upload-message');
  const pdfList = document.getElementById('pdf-list');
  const mergeSelectionList = document.getElementById('merge-selection-list');
  const mergeOutputName = document.getElementById('merge-output-name');
  const mergePdfsBtn = document.getElementById('merge-pdfs-btn');
  const mergeMessage = document.getElementById('merge-message');
  const startScannerBtn = document.getElementById('start-scanner-btn');
  const stopScannerBtn = document.getElementById('stop-scanner-btn');
  const qrScannerContainer = document.getElementById('qr-scanner-container');
  
  const usernameDisplay = document.getElementById('username');
  const userInfo = document.getElementById('user-info');
  const logoutBtn = document.getElementById('logout-btn');
  
  // Initialize QR Scanner and PDF Manager
  let qrScanner = null;
  if (typeof QRScanner !== 'undefined') {
    try {
      qrScanner = new QRScanner('qr-scanner-container', handleQRScanSuccess);
    } catch (err) {
      console.error('Failed to construct QRScanner:', err);
      const container = document.getElementById('qr-scanner-container');
      if (container) container.innerHTML = '<p class="error">QR Scanner initialization failed. Check console.</p>';
    }
  } else {
    console.warn('QRScanner is not defined. Ensure init-classes.js and qr-scanner.js are loaded before admin.js');
    const container = document.getElementById('qr-scanner-container');
    if (container) container.innerHTML = '<p class="error">QR Scanner unavailable: missing script.</p>';
  }
  const pdfManager = new PDFManager();

  // Check if user is already logged in
  checkAuthStatus();

  // Event Listeners
  loginForm.addEventListener('submit', handleLogin);
  uploadForm.addEventListener('submit', handleUpload);
  logoutBtn.addEventListener('click', handleLogout);
  startScannerBtn.addEventListener('click', startQRScanner);
  stopScannerBtn.addEventListener('click', stopQRScanner);
  mergePdfsBtn.addEventListener('click', handleMergePDFs);

  // Functions
  function checkAuthStatus() {
    fetch('/api/user', { credentials: 'include' })
      .then(response => {
        if (response.ok) {
          return response.json();
        }
        throw new Error('Not authenticated');
      })
      .then(data => {
        if (data.user && data.user.role === 'admin') {
          showAdminInterface(data.user.username);
          loadPDFs();
        } else {
          showLoginInterface();
        }
      })
      .catch(() => {
        showLoginInterface();
      });
  }
  
  function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(loginForm);
    let role = formData.get('role');
    // If role is not provided in the form, default to 'admin'
    if (!role) role = 'admin';
    const loginData = {
      username: formData.get('username'),
      password: formData.get('password'),
      role: role
    };

    // Debug: log what will be sent
    console.log('Submitting login:', loginData);
    
    fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(loginData)
    })
    .then(async response => {
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch (err) { data = { success: false, message: 'Invalid JSON response', raw: text }; }
      console.log('Login response status:', response.status, 'body:', data);
      if (response.ok && data.success) {
        showAdminInterface(loginData.username);
        loadPDFs();
      } else {
        alert('Login failed: ' + (data.message || JSON.stringify(data)));
      }
    })
    .catch(error => {
      console.error('Error:', error);
      alert('Login failed. Please try again.');
    });
  }

  function handleLogout() {
    fetch('/api/logout', { credentials: 'include' })
      .then(() => {
        showLoginInterface();
      })
      .catch(error => {
        console.error('Error:', error);
      });
  }

  function handleUpload(e) {
    e.preventDefault();
    
    const formData = new FormData(uploadForm);
    
    uploadMessage.innerHTML = '<p>Uploading...</p>';
    
    fetch('/api/upload', {
      method: 'POST',
      credentials: 'include',
      body: formData
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        uploadMessage.innerHTML = '<p class="success">File uploaded successfully!</p>';
        uploadForm.reset();
        loadPDFs(); // Refresh the PDF list
      } else {
        uploadMessage.innerHTML = `<p class="error">Upload failed: ${data.message}</p>`;
      }
    })
    .catch(error => {
      console.error('Error:', error);
      uploadMessage.innerHTML = '<p class="error">Upload failed. Please try again.</p>';
    });
  }

  function loadPDFs() {
    fetch('/api/pdfs', { credentials: 'include' })
      .then(response => response.json())
      .then(data => {
        displayPDFs(data.pdfs);
      })
      .catch(error => {
        console.error('Error:', error);
        pdfList.innerHTML = '<p class="error">Failed to load PDFs.</p>';
      });
  }

  function displayPDFs(pdfs) {
    if (pdfs.length === 0) {
      pdfList.innerHTML = '<p>No PDFs available.</p>';
      mergeSelectionList.innerHTML = '<p>No PDFs available for merging.</p>';
      return;
    }
    
    let pdfListHtml = '';
    let mergeListHtml = '';
    
    pdfs.forEach(pdf => {
      pdfListHtml += `
        <div class="pdf-item">
          <div class="pdf-info">
            <h3>${pdf.name}</h3>
            <div class="pdf-actions">
              <a href="${pdf.path}" target="_blank" class="btn btn-primary">View</a>
              <button class="btn btn-danger delete-pdf" data-filename="${pdf.name}">Delete</button>
            </div>
          </div>
        </div>
      `;
      
      mergeListHtml += `
        <div class="pdf-merge-item">
          <input type="checkbox" id="merge-${pdf.name}" class="merge-checkbox" data-path="${pdf.path}" data-name="${pdf.name}">
          <label for="merge-${pdf.name}">${pdf.name}</label>
        </div>
      `;
    });
    
    pdfList.innerHTML = pdfListHtml;
    mergeSelectionList.innerHTML = mergeListHtml;
    
    // Add event listeners to delete buttons
    document.querySelectorAll('.delete-pdf').forEach(button => {
      button.addEventListener('click', function() {
        const fileName = this.getAttribute('data-filename');
        deletePDF(fileName);
      });
    });
    
    // Add event listeners to merge checkboxes
    document.querySelectorAll('.merge-checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', updateMergeButtonState);
    });
  }

  function deletePDF(fileName) {
    if (confirm(`Are you sure you want to delete ${fileName}?`)) {
      fetch(`/api/pdfs/${fileName}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          alert('File deleted successfully!');
          loadPDFs(); // Refresh the PDF list
        } else {
          alert('Delete failed: ' + data.message);
        }
      })
      .catch(error => {
        console.error('Error:', error);
        alert('Delete failed. Please try again.');
      });
    }
  }

  // QR Scanner Functions
  function startQRScanner() {
    // Basic pre-checks
    const container = document.getElementById('qr-scanner-container');
    if (!qrScanner) {
      if (container) container.innerHTML = '<p class="error">QR Scanner not available.</p>';
      console.error('startQRScanner called but qrScanner is null');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (container) container.innerHTML = '<p class="error">Camera access not supported in this browser or insecure context. Use HTTPS or localhost.</p>';
      console.error('Camera APIs not available');
      return;
    }

    try {
      const initResult = qrScanner.init();

      // Handle both promise and synchronous return values from init()
      if (initResult && typeof initResult.then === 'function') {
        initResult.then(ok => {
          if (ok) {
            try {
              qrScanner.startScanner();
              startScannerBtn.classList.add('hidden');
              stopScannerBtn.classList.remove('hidden');
            } catch (err) {
              console.error('Error starting scanner after async init:', err);
              if (container) container.innerHTML = '<p class="error">Failed to start scanner. See console.</p>';
            }
          } else {
            if (container) container.innerHTML = '<p class="error">Scanner initialization failed (async).</p>';
            console.error('qrScanner.init() resolved to falsy');
          }
        }).catch(err => {
          console.error('qrScanner.init() rejected:', err);
          if (container) container.innerHTML = '<p class="error">Scanner initialization error. Check camera permissions and console.</p>';
        });
      } else {
        // sync path
        if (initResult) {
          qrScanner.startScanner();
          startScannerBtn.classList.add('hidden');
          stopScannerBtn.classList.remove('hidden');
        } else {
          if (container) container.innerHTML = '<p class="error">Scanner initialization failed (sync).</p>';
          console.error('qrScanner.init() returned falsy');
        }
      }
    } catch (err) {
      console.error('Exception during qrScanner.init/start:', err);
      if (container) container.innerHTML = '<p class="error">Scanner error. See console for details.</p>';
    }
  }

  function stopQRScanner() {
    if (!qrScanner) {
      console.warn('stopQRScanner called but qrScanner is null');
      return;
    }
    try {
      qrScanner.stopScanner();
    } catch (err) {
      console.error('Error stopping scanner:', err);
    }
    stopScannerBtn.classList.add('hidden');
    startScannerBtn.classList.remove('hidden');
  }

  function handleQRScanSuccess(pdfUrl) {
    console.log('QR scan success, url:', pdfUrl);
    // Stop the scanner after successful scan
    stopQRScanner();

    // Show loading message
    const resultsElement = document.getElementById('qr-reader-results');
    if (resultsElement) {
      resultsElement.innerHTML += `<div class="alert alert-info">Fetching PDF from ${pdfUrl}...</div>`;
    }
    
    // Fetch the PDF from the URL
    pdfManager.handlePDFFromURL(pdfUrl)
      .then(data => {
        if (data.success) {
          if (resultsElement) {
            resultsElement.innerHTML += `<div class="alert alert-success">PDF successfully downloaded: ${data.fileName}</div>`;
          }
          loadPDFs(); // Refresh the PDF list
        } else {
          if (resultsElement) {
            resultsElement.innerHTML += `<div class="alert alert-danger">Failed to fetch PDF: ${data.message}</div>`;
          }
        }
      })
      .catch(error => {
        console.error('Error fetching PDF:', error);
        if (resultsElement) {
          resultsElement.innerHTML += `<div class="alert alert-danger">Error: ${error.message}</div>`;
        }
      });
  }
  
  // PDF Merge Functions
  function updateMergeButtonState() {
    const selectedCheckboxes = document.querySelectorAll('.merge-checkbox:checked');
    mergePdfsBtn.disabled = selectedCheckboxes.length < 2;
  }
  
  function handleMergePDFs() {
    const selectedCheckboxes = document.querySelectorAll('.merge-checkbox:checked');
    if (selectedCheckboxes.length < 2) {
      mergeMessage.innerHTML = '<p class="error">Please select at least two PDFs to merge.</p>';
      return;
    }
    
    // Clear previous selection and add selected PDFs
    pdfManager.clearSelection();
    selectedCheckboxes.forEach(checkbox => {
      pdfManager.addPDFToSelection(checkbox.dataset.path, checkbox.dataset.name);
    });
    
    // Get output filename or use default
    const outputFileName = mergeOutputName.value.trim() || `merged_${Date.now()}.pdf`;
    
    // Show loading message
    mergeMessage.innerHTML = '<p>Merging PDFs...</p>';
    
    // Request merge
    pdfManager.mergePDFs(outputFileName)
      .then(data => {
        if (data.success) {
          mergeMessage.innerHTML = `<p class="success">PDFs merged successfully! <a href="${data.filePath}" target="_blank">View Merged PDF</a></p>`;
          // Uncheck all checkboxes
          document.querySelectorAll('.merge-checkbox:checked').forEach(checkbox => {
            checkbox.checked = false;
          });
          updateMergeButtonState();
          loadPDFs(); // Refresh the PDF list
        } else {
          mergeMessage.innerHTML = `<p class="error">Merge failed: ${data.message}</p>`;
        }
      })
      .catch(error => {
        console.error('Error merging PDFs:', error);
        mergeMessage.innerHTML = `<p class="error">Error: ${error.message}</p>`;
      });
  }
  
  function showLoginInterface() {
    loginSection.classList.remove('hidden');
    uploadSection.classList.add('hidden');
    qrScannerSection.classList.add('hidden');
    pdfMergeSection.classList.add('hidden');
    pdfListSection.classList.add('hidden');
    userInfo.classList.add('hidden');
  }

  function showAdminInterface(username) {
    loginSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    qrScannerSection.classList.remove('hidden');
    pdfMergeSection.classList.remove('hidden');
    pdfListSection.classList.remove('hidden');
    userInfo.classList.remove('hidden');
    usernameDisplay.textContent = username;
  }
});