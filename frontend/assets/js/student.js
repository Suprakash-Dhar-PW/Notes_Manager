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
  const loginForm = document.getElementById('login-form');
  const loginSection = document.getElementById('login-section');
  const studentSection = document.getElementById('student-section');
  const usernameDisplay = document.getElementById('username');
  const logoutBtn = document.getElementById('logout-btn');
  const pdfList = document.getElementById('pdf-list');
  const recentPdfsList = document.getElementById('recent-pdfs-list');
  
  // Track recently viewed PDFs (✅ only once now)
  let recentlyViewedPDFs = JSON.parse(localStorage.getItem('recently-viewed-pdfs') || '[]');
  
  // Add search and sort controls to the PDF list section
  const pdfListSection = document.querySelector('.pdf-list-section');
  const searchSortControls = document.createElement('div');
  searchSortControls.className = 'search-sort-controls';
  searchSortControls.innerHTML = `
    <div class="search-container">
      <input type="text" id="pdf-search" placeholder="Search PDFs..." class="search-input">
      <button id="search-btn" class="btn btn-small"><i class="fas fa-search"></i></button>
    </div>
    <div class="sort-container">
      <label for="sort-select">Sort by:</label>
      <select id="sort-select" class="sort-select">
        <option value="name-asc">Name (A-Z)</option>
        <option value="name-desc">Name (Z-A)</option>
        <option value="date-desc">Date (Newest)</option>
        <option value="date-asc">Date (Oldest)</option>
      </select>
    </div>
    <button id="toggle-favorites-btn" class="btn btn-small"><i class="far fa-star"></i> Favorites</button>
  `;
  
  // Insert the controls after the heading but before the PDF list
  pdfListSection.insertBefore(searchSortControls, pdfList);
  
  // QR Scanner Elements
  const qrScannerContainer = document.getElementById('qr-scanner-container');
  const startScannerBtn = document.getElementById('start-scanner-btn');
  const stopScannerBtn = document.getElementById('stop-scanner-btn');
  
  // PDF Merge Elements
  const mergeSelectionList = document.getElementById('merge-selection-list');
  const mergeOutputName = document.getElementById('merge-output-name');
  const mergePdfsBtn = document.getElementById('merge-pdfs-btn');
  const mergeMessage = document.getElementById('merge-message');
  
  // Initialize PDF Manager
  const pdfManager = new PDFManager();
  
  // Initialize QR Scanner after ensuring it's loaded
  let qrScanner;
  function initQRScanner() {
    if (typeof QRScanner !== 'undefined') {
      qrScanner = new QRScanner('qr-scanner-container', handleQRScanSuccess);
    } else {
      console.error('QRScanner is not defined. Make sure qr-scanner.js is loaded correctly.');
    }
  }
  
  // Initialize QR Scanner after a short delay to ensure script is loaded
  setTimeout(initQRScanner, 500);

  // Check if user is already logged in
  checkAuthStatus();

  // Event Listeners
  loginForm.addEventListener('submit', handleLogin);
  logoutBtn.addEventListener('click', handleLogout);
  startScannerBtn.addEventListener('click', startQRScanner);
  stopScannerBtn.addEventListener('click', stopQRScanner);
  mergePdfsBtn.addEventListener('click', handleMergePDFs);
  
  // Search and Sort Event Listeners
  const pdfSearch = document.getElementById('pdf-search');
  const searchBtn = document.getElementById('search-btn');
  const sortSelect = document.getElementById('sort-select');
  const toggleFavoritesBtn = document.getElementById('toggle-favorites-btn');
  
  pdfSearch.addEventListener('input', filterPDFs);
  searchBtn.addEventListener('click', filterPDFs);
  sortSelect.addEventListener('change', sortPDFs);
  toggleFavoritesBtn.addEventListener('click', toggleFavorites);
  
  // Track current state
  let currentPDFs = [];
  let showingFavoritesOnly = false;

  // Filter PDFs based on search input
  function filterPDFs() {
    const searchTerm = pdfSearch.value.trim().toLowerCase();
    if (!currentPDFs.length) return;
    
    if (searchTerm === '') {
      displayPDFs(currentPDFs);
      return;
    }
    
    const filteredPDFs = currentPDFs.filter(pdf => 
      pdf.name.toLowerCase().includes(searchTerm)
    );
    
    displayPDFs(filteredPDFs);
  }
  
  // Sort PDFs based on selected option
  function sortPDFs() {
    const sortOption = sortSelect.value;
    if (!currentPDFs.length) return;
    
    let sortedPDFs = [...currentPDFs];
    
    switch (sortOption) {
      case 'name-asc':
        sortedPDFs.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        sortedPDFs.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'date-desc':
        sortedPDFs.sort((a, b) => new Date(b.date) - new Date(a.date));
        break;
      case 'date-asc':
        sortedPDFs.sort((a, b) => new Date(a.date) - new Date(b.date));
        break;
    }
    
    displayPDFs(sortedPDFs);
  }
  
  // Toggle favorites only view
  function toggleFavorites() {
    toggleFavoritesBtn.classList.toggle('active');
    showingFavoritesOnly = toggleFavoritesBtn.classList.contains('active');
    
    if (showingFavoritesOnly) {
      const favorites = JSON.parse(localStorage.getItem('favorite-pdfs') || '[]');
      const favoritePDFs = currentPDFs.filter(pdf => favorites.includes(pdf.path));
      displayPDFs(favoritePDFs);
    } else {
      displayPDFs(currentPDFs);
    }
  }
  
  // Toggle favorite status for a PDF
  function toggleFavoritePDF(pdfPath, button) {
    const favorites = JSON.parse(localStorage.getItem('favorite-pdfs') || '[]');
    const pdfItem = button.closest('.pdf-item');
    
    if (favorites.includes(pdfPath)) {
      // Remove from favorites
      const index = favorites.indexOf(pdfPath);
      favorites.splice(index, 1);
      button.textContent = '☆';
      pdfItem.classList.remove('favorite');
    } else {
      // Add to favorites
      favorites.push(pdfPath);
      button.textContent = '★';
      pdfItem.classList.add('favorite');
    }
    
    localStorage.setItem('favorite-pdfs', JSON.stringify(favorites));
    
    // If showing favorites only, refresh the display
    if (showingFavoritesOnly) {
      toggleFavorites();
    }
  }
  
  // Update merge button state based on selection count
  function updateMergeButtonState() {
    const count = pdfManager.getSelectedPDFs().length;
    selectedCount.textContent = count;
    mergePdfsBtn.disabled = count < 2;
  }
  
  // Handle PDF merge request
  function handleMergePDFs() {
    const selectedPDFs = pdfManager.getSelectedPDFs();
    if (selectedPDFs.length < 2) {
      mergeMessage.innerHTML = '<div class="alert alert-warning">Please select at least 2 PDFs to merge.</div>';
      return;
    }
    
    const filename = mergeOutputName.value.trim() || 'merged-notes.pdf';
    mergeMessage.innerHTML = '<div class="alert alert-info">Merging PDFs, please wait...</div>';
    
    // Send merge request to server
    fetch('/api/merge-pdfs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        pdfs: selectedPDFs,
        outputFilename: filename
      })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        mergeMessage.innerHTML = `<div class="alert alert-success">PDFs merged successfully!</div>`;
        if (data.filePath) {
          mergeMessage.innerHTML += `<div class="alert alert-info"><a href="${data.filePath}" target="_blank">View PDF</a></div>`;
        }
        // Add to recently viewed PDFs
        addToRecentlyViewed(data.filePath, data.fileName);
        loadPDFs(); // Refresh the PDF list
      } else {
        mergeMessage.innerHTML = `<div class="alert alert-danger">Error: ${data.message}</div>`;
      }
      
      // Clear selection
      pdfManager.clearSelection();
      updateMergeButtonState();
    })
    .catch(error => {
      console.error('Error merging PDFs:', error);
      mergeMessage.innerHTML = '<div class="alert alert-danger">Error merging PDFs. Please try again.</div>';
    });
  }
  
  // Check authentication status
  function checkAuthStatus() {
    fetch('/api/user')
      .then(response => {
        if (response.ok) {
          return response.json();
        }
        throw new Error('Not authenticated');
      })
      .then(data => {
        if (data.user && data.user.role === 'student') {
          showStudentInterface(data.user.username);
          loadPDFs();
          displayRecentPDFs(); // Display recently viewed PDFs
        } else {
          showLoginInterface();
        }
      })
      .catch(() => {
        showLoginInterface();
      });
  }
  
  // Handle login form submission
  function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username-input').value;
    const password = document.getElementById('password-input').value;
    
    fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username,
        password,
        role: 'student'
      })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        showStudentInterface(username);
        loadPDFs();
        displayRecentPDFs();
      } else {
        alert('Login failed. Please check your credentials.');
      }
    })
    .catch(error => {
      console.error('Login error:', error);
      alert('An error occurred during login. Please try again.');
    });
  }
  
  // Handle logout
  function handleLogout() {
    fetch('/api/logout')
      .then(() => {
        showLoginInterface();
      })
      .catch(error => {
        console.error('Logout error:', error);
      });
  }
  
  // Load PDFs from server
  function loadPDFs() {
    fetch('/api/pdfs')
      .then(response => response.json())
      .then(data => {
        currentPDFs = data.pdfs;
        
        // Apply search filter if search input has value
        if (pdfSearch.value.trim() !== '') {
          filterPDFs();
          return;
        }
        
        // Apply sort if sort select has value
        if (sortSelect.value !== 'default') {
          sortPDFs();
          return;
        }
        
        // Apply favorites filter if toggle is active
        if (toggleFavoritesBtn.classList.contains('active')) {
          const favorites = JSON.parse(localStorage.getItem('favorite-pdfs') || '[]');
          displayPDFs(data.pdfs.filter(pdf => favorites.includes(pdf.path)));
          return;
        }
        
        displayPDFs(data.pdfs);
        
        // Add view event listeners to update recently viewed PDFs
        document.querySelectorAll('.pdf-item a[target="_blank"]').forEach(viewLink => {
          viewLink.addEventListener('click', function() {
            const pdfItem = this.closest('.pdf-item');
            const pdfPath = pdfItem.dataset.path;
            const pdfName = pdfItem.querySelector('.pdf-name').textContent;
            addToRecentlyViewed(pdfPath, pdfName);
          });
        });
      })
      .catch(error => {
        console.error('Error loading PDFs:', error);
        pdfList.innerHTML = '<div class="alert alert-danger">Error loading PDFs. Please try again later.</div>';
      });
  }
  
  // Display PDFs in the list
  function displayPDFs(pdfs) {
    // Get favorites from localStorage
    const favorites = JSON.parse(localStorage.getItem('favorite-pdfs') || '[]');
    
    if (pdfs.length === 0) {
      pdfList.innerHTML = '<div class="alert alert-info">No PDF notes available.</div>';
      return;
    }

    pdfList.innerHTML = '';
    
    // If showing favorites only and none exist
    if (toggleFavoritesBtn.classList.contains('active') && favorites.length === 0) {
      pdfList.innerHTML = '<div class="alert alert-info">No favorite PDFs. Click the star icon to add favorites.</div>';
      return;
    }

    pdfs.forEach(pdf => {
      const pdfItem = document.createElement('div');
      pdfItem.className = 'pdf-item';
      pdfItem.dataset.path = pdf.path;
      
      // Add favorite class if in favorites
      if (favorites.includes(pdf.path)) {
        pdfItem.classList.add('favorite');
      }
      
      const date = new Date(pdf.date);
      const formattedDate = date.toLocaleDateString();
      
      pdfItem.innerHTML = `
        <div class="pdf-name">${pdf.name}</div>
        <div class="pdf-date">Added: ${formattedDate}</div>
        <div class="pdf-actions">
          <a href="${pdf.path}" target="_blank" class="btn btn-small">View</a>
          <a href="${pdf.path}" download="${pdf.name}" class="btn btn-small">Download</a>
          <button class="favorite-btn">${favorites.includes(pdf.path) ? '★' : '☆'}</button>
        </div>
        <div class="pdf-merge">
          <input type="checkbox" class="merge-checkbox" data-path="${pdf.path}" data-name="${pdf.name}">
          <label>Select for merge</label>
        </div>
      `;
      
      pdfList.appendChild(pdfItem);
    });
    
    // Add event listeners for merge checkboxes
    document.querySelectorAll('.merge-checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', function() {
        if (this.checked) {
          pdfManager.addPDF(this.dataset.path, this.dataset.name);
        } else {
          pdfManager.removePDF(this.dataset.path);
        }
        updateMergeButtonState();
      });
    });
    
    // Add event listeners for favorite buttons
    document.querySelectorAll('.favorite-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const pdfItem = this.closest('.pdf-item');
        const pdfPath = pdfItem.dataset.path;
        toggleFavoritePDF(pdfPath, this);
      });
    });
    
    // Add event listeners for view links to update recently viewed PDFs
    document.querySelectorAll('.pdf-item a[target="_blank"]').forEach(viewLink => {
      viewLink.addEventListener('click', function() {
        const pdfItem = this.closest('.pdf-item');
        const pdfPath = pdfItem.dataset.path;
        const pdfName = pdfItem.querySelector('.pdf-name').textContent;
        addToRecentlyViewed(pdfPath, pdfName);
      });
    });
  }
  
  // Start QR Scanner
  function startQRScanner() {
    if (qrScanner) {
      qrScanner.start();
      startScannerBtn.classList.add('hidden');
      stopScannerBtn.classList.remove('hidden');
    } else {
      alert('QR Scanner is not initialized. Please refresh the page and try again.');
    }
  }
  
  // Stop QR Scanner
  function stopQRScanner() {
    if (qrScanner) {
      qrScanner.stop();
      startScannerBtn.classList.remove('hidden');
      stopScannerBtn.classList.add('hidden');
    }
  }
  
  // Handle successful QR code scan
  function handleQRScanSuccess(url) {
    console.log('QR code scanned successfully:', url);
    // Extract PDF name from URL
    const pdfName = url.split('/').pop();
    // Add to recently viewed
    addToRecentlyViewed(url, pdfName);
  }
  
  // Add PDF to recently viewed
  function addToRecentlyViewed(pdfPath, pdfName) {
    // Create a PDF object
    const pdf = {
      path: pdfPath,
      name: pdfName,
      viewedAt: new Date().toISOString()
    };
    
    // Remove if already exists
    recentlyViewedPDFs = recentlyViewedPDFs.filter(item => item.path !== pdfPath);
    
    // Add to beginning of array
    recentlyViewedPDFs.unshift(pdf);
    
    // Keep only the most recent 5 PDFs
    if (recentlyViewedPDFs.length > 5) {
      recentlyViewedPDFs = recentlyViewedPDFs.slice(0, 5);
    }
    
    // Save to localStorage
    localStorage.setItem('recently-viewed-pdfs', JSON.stringify(recentlyViewedPDFs));
    
    // Update the display
    displayRecentPDFs();
  }
  
  // Display recently viewed PDFs
  function displayRecentPDFs() {
    if (recentlyViewedPDFs.length === 0) {
      recentPdfsList.innerHTML = '<p>No recently viewed PDFs.</p>';
      return;
    }
    
    recentPdfsList.innerHTML = '';
    
    recentlyViewedPDFs.forEach(pdf => {
      const pdfItem = document.createElement('div');
      pdfItem.className = 'pdf-item recent';
      pdfItem.dataset.path = pdf.path;
      
      const viewDate = new Date(pdf.viewedAt);
      const formattedDate = viewDate.toLocaleDateString() + ' ' + viewDate.toLocaleTimeString();
      
      pdfItem.innerHTML = `
        <div class="pdf-name">${pdf.name}</div>
        <div class="pdf-viewed-at">Viewed: ${formattedDate}</div>
        <div class="pdf-actions">
          <a href="${pdf.path}" target="_blank" class="btn btn-small">View</a>
          <a href="${pdf.path}" download="${pdf.name}" class="btn btn-small">Download</a>
        </div>
      `;
      
      recentPdfsList.appendChild(pdfItem);
    });
  }
  
  // Show login interface
  function showLoginInterface() {
    loginSection.style.display = 'block';
    studentSection.style.display = 'none';
  }
  
  // Show student interface
  function showStudentInterface(username) {
    loginSection.style.display = 'none';
    studentSection.style.display = 'block';
    usernameDisplay.textContent = username;
  }
});
