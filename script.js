
// User Management Class (OOP)
class User {
  constructor(name, email, company = '') {
    this.name = name;
    this.email = email;
    this.company = company;
    this.registrationDate = new Date();
    this.preferences = new Map();
    this.interactions = [];
  }

  addPreference(key, value) {
    this.preferences.set(key, value);
  }

  getPreference(key) {
    return this.preferences.get(key);
  }

  addInteraction(type, data) {
    this.interactions.push({
      type: type,
      data: data,
      timestamp: new Date()
    });
  }

  getInteractionHistory() {
    return [...this.interactions];
  }
}

// User Data Storage (Arrays and Objects)
let registeredUsers = [];
let currentUser = null;
let feedbackData = [];
let serviceRatings = new Map();

// Utility Functions with Parameters and Return Values
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
}

function generateUserId() {
  return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function findUserByEmail(email) {
  return registeredUsers.find(user => user.email === email);
}

function calculateAverageRating(service) {
  const ratings = serviceRatings.get(service) || [];
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((acc, rating) => acc + rating, 0);
  return (sum / ratings.length).toFixed(1);
}

// Error Handling Functions
function safeParseJSON(jsonString) {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('JSON parsing error:', error);
    return null;
  }
}

function safeLocalStorageOperation(operation, key, value = null) {
  try {
    switch (operation) {
      case 'get':
        return localStorage.getItem(key);
      case 'set':
        localStorage.setItem(key, value);
        return true;
      case 'remove':
        localStorage.removeItem(key);
        return true;
      default:
        throw new Error('Invalid operation');
    }
  } catch (error) {
    console.error('LocalStorage operation failed:', error);
    return operation === 'get' ? null : false;
  }
}

// Data Management Functions
function saveUserData() {
  try {
    const userData = {
      users: registeredUsers,
      feedback: feedbackData,
      ratings: Array.from(serviceRatings.entries())
    };
    safeLocalStorageOperation('set', 'websiteData', JSON.stringify(userData));
  } catch (error) {
    console.error('Failed to save user data:', error);
  }
}

function loadUserData() {
  try {
    const savedData = safeLocalStorageOperation('get', 'websiteData');
    if (savedData) {
      const parsedData = safeParseJSON(savedData);
      if (parsedData) {
        registeredUsers = parsedData.users || [];
        feedbackData = parsedData.feedback || [];
        serviceRatings = new Map(parsedData.ratings || []);
      }
    }
  } catch (error) {
    console.error('Failed to load user data:', error);
  }
}

// Form Processing Functions
function processSignupForm(formData) {
  try {
    const email = formData.get('email');
    const firstName = formData.get('firstName');
    const lastName = formData.get('lastName');
    const company = formData.get('company');

    if (!validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    if (findUserByEmail(email)) {
      throw new Error('User already exists with this email');
    }

    const newUser = new User(`${firstName} ${lastName}`, email, company);
    newUser.addPreference('businessType', formData.get('businessType'));
    newUser.addPreference('interests', formData.get('interests'));
    newUser.addPreference('newsletter', formData.get('newsletter') === 'yes');

    registeredUsers.push(newUser);
    currentUser = newUser;
    saveUserData();

    return { success: true, user: newUser };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function processRatingForm(formData) {
  try {
    const service = formData.get('serviceUsed');
    const rating = parseInt(formData.get('rating'));
    const feedback = formData.get('feedback');
    const clientName = formData.get('clientName');

    if (!service || !rating) {
      throw new Error('Service and rating are required');
    }

    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    // Store rating
    if (!serviceRatings.has(service)) {
      serviceRatings.set(service, []);
    }
    serviceRatings.get(service).push(rating);

    // Store feedback
    const feedbackEntry = {
      id: generateUserId(),
      service: service,
      rating: rating,
      feedback: feedback,
      clientName: clientName,
      date: new Date()
    };
    feedbackData.push(feedbackEntry);

    if (currentUser) {
      currentUser.addInteraction('rating', feedbackEntry);
    }

    saveUserData();
    return { success: true, data: feedbackEntry };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Display Functions
function displayUserStats() {
  const statsContainer = document.createElement('div');
  statsContainer.className = 'user-stats';
  statsContainer.innerHTML = `
    <h3>Website Statistics</h3>
    <p>Total Users: ${registeredUsers.length}</p>
    <p>Total Feedback: ${feedbackData.length}</p>
    <p>Average Ratings:</p>
    <ul>
      ${Array.from(serviceRatings.entries()).map(([service, ratings]) => 
        `<li>${service}: ${calculateAverageRating(service)} stars</li>`
      ).join('')}
    </ul>
  `;
  
  // Add to page if not already present
  if (!document.querySelector('.user-stats')) {
    document.body.appendChild(statsContainer);
  }
}

// Welcome Popup Functionality
document.addEventListener('DOMContentLoaded', function() {
  // Load existing data
  loadUserData();

  const popup = document.getElementById('welcomePopup');
  const userNameInput = document.getElementById('userName');
  const submitBtn = document.getElementById('submitName');
  const skipBtn = document.getElementById('skipName');
  const welcomeHeading = document.querySelector('h1');
  
  // Show popup on page load
  setTimeout(() => {
    if (popup) popup.style.display = 'flex';
  }, 500);
  
  // Submit name function
  function submitName() {
    try {
      const name = userNameInput.value.trim();
      if (name) {
        welcomeHeading.textContent = `Welcome ${name}!`;
        safeLocalStorageOperation('set', 'userName', name);
        
        // Check if user exists or create temporary user
        let user = findUserByEmail('temp@example.com');
        if (!user) {
          user = new User(name, 'temp@example.com');
          registeredUsers.push(user);
        }
        currentUser = user;
        user.addInteraction('welcome', { name: name });
      }
      closePopup();
    } catch (error) {
      console.error('Error submitting name:', error);
      closePopup();
    }
  }
  
  // Close popup function
  function closePopup() {
    if (popup) {
      popup.classList.add('hidden');
      setTimeout(() => {
        popup.style.display = 'none';
      }, 300);
    }
  }
  
  // Event listeners
  if (submitBtn) submitBtn.addEventListener('click', submitName);
  if (skipBtn) skipBtn.addEventListener('click', closePopup);
  
  // Allow Enter key to submit
  if (userNameInput) {
    userNameInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        submitName();
      }
    });
  }
  
  // Check if user already visited
  const savedName = safeLocalStorageOperation('get', 'userName');
  if (savedName && welcomeHeading) {
    welcomeHeading.textContent = `Welcome back, ${savedName}!`;
    if (popup) popup.style.display = 'none';
  }

  // Handle signup form if present
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', function(e) {
      e.preventDefault();
      try {
        const formData = new FormData(this);
        const result = processSignupForm(formData);
        
        if (result.success) {
          alert(`Thank you for signing up, ${result.user.name}! Welcome to our community!`);
          this.reset();
          displayUserStats();
        } else {
          alert(`Error: ${result.error}`);
        }
      } catch (error) {
        console.error('Signup form error:', error);
        alert('An error occurred during signup. Please try again.');
      }
    });
  }

  // Handle rating form if present
  const ratingForm = document.getElementById('ratingForm');
  if (ratingForm) {
    ratingForm.addEventListener('submit', function(e) {
      e.preventDefault();
      try {
        const formData = new FormData(this);
        const result = processRatingForm(formData);
        
        if (result.success) {
          alert('Thank you for your feedback! Your rating helps me improve my services.');
          this.reset();
          displayUserStats();
        } else {
          alert(`Error: ${result.error}`);
        }
      } catch (error) {
        console.error('Rating form error:', error);
        alert('An error occurred while submitting your rating. Please try again.');
      }
    });
  }
});

// Testimonials Slider Functionality
let slideIndex = 1;
showSlide(slideIndex);

// Auto-slide every 4 seconds
setInterval(function() {
  slideIndex++;
  const slides = document.querySelectorAll('.testimonial');
  if (slideIndex > slides.length) {
    slideIndex = 1;
  }
  showSlide(slideIndex);
}, 4000);

function currentSlide(n) {
  showSlide(slideIndex = n);
}

function showSlide(n) {
  try {
    let slides = document.querySelectorAll('.testimonial');
    let dots = document.querySelectorAll('.dot');
    
    if (n > slides.length) { slideIndex = 1; }
    if (n < 1) { slideIndex = slides.length; }
    
    // Hide all slides
    slides.forEach(slide => {
      slide.classList.remove('active');
    });
    
    // Remove active class from all dots
    dots.forEach(dot => {
      dot.classList.remove('active');
    });
    
    // Show current slide and highlight current dot
    if (slides[slideIndex - 1]) {
      slides[slideIndex - 1].classList.add('active');
    }
    if (dots[slideIndex - 1]) {
      dots[slideIndex - 1].classList.add('active');
    }
  } catch (error) {
    console.error('Slider error:', error);
  }
}
