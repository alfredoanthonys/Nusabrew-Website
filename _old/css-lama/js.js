document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registerForm');

  form.addEventListener('submit', function(event) {
    event.preventDefault(); // prevent the form from submitting normally

    alert('Registrasi berhasil!'); // show notification

    window.location.href = 'login.html'; // redirect after alert
  });
});

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');

  form.addEventListener('submit', function(event) {
    event.preventDefault(); // prevent the default form submission

    alert('Login berhasil!'); // show notification

    window.location.href = 'index.html'; // redirect after alert
  });
});

document.addEventListener('DOMContentLoaded', function() {
  const form = document.querySelector('.order-form');

  form.addEventListener('submit', function(event) {
    event.preventDefault(); // prevent default form submission

    alert('Thank you! Your order has been placed.');

    // Redirect after alert
    window.location.href = 'index.html';
  });
});

document.addEventListener('DOMContentLoaded', function() {
  const form = document.querySelector('.review-form');

  form.addEventListener('submit', function(event) {
    event.preventDefault();  // stop default form submission

    alert('Thank you for your review!');

    // Redirect after alert
    window.location.href = 'profile.html';
  });
});

document.addEventListener('DOMContentLoaded', function() {
  const form = document.querySelector('.edit-form');

  form.addEventListener('submit', function(event) {
    event.preventDefault(); // prevent actual form submission

    alert('Your changes have been saved.');

    // Redirect to profile page
    window.location.href = 'profile.html';
  });
});

document.addEventListener('DOMContentLoaded', () => {
  const cartButtons = document.querySelectorAll('.btn-cart');

  cartButtons.forEach(button => {
    button.addEventListener('click', () => {
      const productCard = button.closest('.product-card');
      const productName = productCard.querySelector('h3').textContent;
      
      alert(`"${productName}" has been added to your cart!`);
      
      // Here you can add actual cart logic later
    });
  });
});




