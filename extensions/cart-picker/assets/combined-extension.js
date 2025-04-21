document.addEventListener('DOMContentLoaded', function() {
  // Handle cart picker functionality
  if (window.location.pathname.includes('/cart')) {
    initCartPicker();
  }
  
  // Handle "Buy it now" button removal
  if (window.location.pathname.includes('/products/')) {
    removeBuyNowButton();
  }
  
  // Remove checkout button from small cart popup
  removeSmallCartCheckoutButton();
  
  // Also listen for cart updates to handle dynamic cart popups
  document.addEventListener('cart:updated', function() {
    removeSmallCartCheckoutButton();
  });
});

// Cart Picker functionality
function initCartPicker() {
  // Find cart picker instance
  const pickerContainer = document.querySelector('.app-cart-picker');
  const hiddenInput = document.querySelector('.app-cart-picker input[name="delivery_option"]');
  const errorMessage = document.querySelector('.app-picker-error');
  const deliveryOptions = document.querySelectorAll('.delivery-option');
  const boxLocationsContainer = document.querySelector('.box-locations-container');
  const boxLocationsSearch = document.querySelector('.box-locations-search');
  const boxLocationsList = document.querySelector('.box-locations-list');
  
  if (!pickerContainer || !hiddenInput || !errorMessage || !deliveryOptions.length) return;
  
  // Position the picker between cart items and checkout button
  positionPickerInCart(pickerContainer);
  
  // Fetch pickup points from API
  fetchPickupPoints(boxLocationsList, boxLocationsContainer, errorMessage);
  
  // Load existing selection from cart attributes
  loadExistingSelection(hiddenInput, deliveryOptions, boxLocationsContainer);
  
  // Handle delivery option selection
  deliveryOptions.forEach(option => {
    option.addEventListener('click', function() {
      // Remove selected class from all options
      deliveryOptions.forEach(opt => opt.classList.remove('selected'));
      
      // Add selected class to clicked option
      this.classList.add('selected');
      
      const selectedValue = this.getAttribute('data-option');
      
      // Handle box option selection
      if (selectedValue === 'box') {
        boxLocationsContainer.classList.add('active');
        // Set the hidden input value to just 'box' without a location
        hiddenInput.value = 'box';
        // If no box location is selected yet, show error
        errorMessage.classList.remove('hidden');
        errorMessage.textContent = 'Please select a box location before proceeding to checkout';
      } else {
        boxLocationsContainer.classList.remove('active');
        // For shipping, just save the selection
        hiddenInput.value = selectedValue;
        saveSelection(selectedValue);
        errorMessage.classList.add('hidden');
      }
    });
  });
  
  // Handle box locations search
  if (boxLocationsSearch) {
    boxLocationsSearch.addEventListener('input', function() {
      const searchTerm = this.value.toLowerCase();
      const boxLocationItems = document.querySelectorAll('.box-location-item');
      
      boxLocationItems.forEach(item => {
        const locationName = item.querySelector('.box-location-name').textContent.toLowerCase();
        const locationAddress = item.querySelector('.box-location-address')?.textContent.toLowerCase() || '';
        
        if (locationName.includes(searchTerm) || locationAddress.includes(searchTerm)) {
          item.style.display = '';
        } else {
          item.style.display = 'none';
        }
      });
    });
  }
  
  // Intercept checkout button clicks
  setupCheckoutInterception(hiddenInput, errorMessage, pickerContainer);
}

// Fetch pickup points from API
function fetchPickupPoints(boxLocationsList, boxLocationsContainer, errorMessage) {
  // TODO: Replace with the actual Shopify App URL
  const shopifyAppUrl = 'https://estimation-explicitly-tile-educated.trycloudflare.com';

  // Show loading state
  boxLocationsList.innerHTML = '<li class="box-location-item loading">Loading pickup points...</li>';
  
  // Get the current shop domain
  const shopDomain = window.Shopify?.shop || window.location.hostname;
  
  // Fetch pickup points from public API endpoint with shop parameter
  fetch(`${shopifyAppUrl}/public/pickup-points?shop=${shopDomain}`)
    .then(response => response.json())
    .then(data => {
      // Clear loading state
      boxLocationsList.innerHTML = '';
      
      if (data.error) {
        // Show error message
        console.warn('Error fetching pickup points:', data.error);
        boxLocationsList.innerHTML = `<li class="box-location-item error">${data.error}</li>`;
        return;
      }
      
      if (data.pickupPoints.length === 0) {
        // Show no pickup points message
        boxLocationsList.innerHTML = '<li class="box-location-item empty">No pickup points available. Please contact the store administrator.</li>';
        return;
      }
      
      // Add pickup points to list
      data.pickupPoints.forEach(point => {
        addLocationItem(boxLocationsList, point.id, point.name, point.address, errorMessage);
      });
    })
    .catch(error => {
      console.error('Error fetching pickup points:', error);
      // Show error message
      boxLocationsList.innerHTML = '<li class="box-location-item error">Unable to load pickup points. Please try again later or contact the store administrator.</li>';
    });
}

// Helper function to add a location item to the list
function addLocationItem(boxLocationsList, id, name, address, errorMessage) {
  const locationItem = document.createElement('li');
  locationItem.className = 'box-location-item';
  locationItem.setAttribute('data-location-id', id);
  
  const locationName = document.createElement('div');
  locationName.className = 'box-location-name';
  locationName.textContent = name;
  
  const locationAddress = document.createElement('div');
  locationAddress.className = 'box-location-address';
  locationAddress.textContent = address;
  
  locationItem.appendChild(locationName);
  locationItem.appendChild(locationAddress);
  
  // Add click event listener
  locationItem.addEventListener('click', function() {
    // Remove selected class from all items
    document.querySelectorAll('.box-location-item').forEach(loc => loc.classList.remove('selected'));
    
    // Add selected class to clicked item
    this.classList.add('selected');
    
    const locationId = this.getAttribute('data-location-id');
    
    // Save the selection with box prefix
    const selectedValue = `box:${locationId}`;
    saveSelection(selectedValue);
    errorMessage.classList.add('hidden');
  });
  
  boxLocationsList.appendChild(locationItem);
}

// Position the picker between cart items and checkout button
function positionPickerInCart(pickerContainer) {
  // Look for the cart CTAs section
  const cartCtas = document.querySelector('.cart__ctas, .cart-ctas');
  
  if (cartCtas) {
    // Insert the picker before the cart CTAs section
    cartCtas.parentNode.insertBefore(pickerContainer, cartCtas);
  } else {
    // Fallback to the previous positioning logic if cart CTAs not found - after cart items
    const cartFooter = document.querySelector('.cart__footer, .cart-footer, .cart-bottom, .cart-subtotal-container');
    const cartItems = document.querySelector('.cart-items, .cart__items, .cart-table');
    
    if (cartFooter && cartItems) {
      // Try to place after cart items but before footer
      if (cartItems.nextElementSibling) {
        cartItems.parentNode.insertBefore(pickerContainer, cartItems.nextElementSibling);
      } else if (cartFooter.parentNode) {
        cartFooter.parentNode.insertBefore(pickerContainer, cartFooter);
      }
    }
  }
}

// Setup checkout button interception
function setupCheckoutInterception(hiddenInput, errorMessage, pickerContainer) {
  const checkoutButtons = document.querySelectorAll('.cart__footer [name="checkout"], .cart-footer [name="checkout"], .cart__footer [href="/checkout"], .cart-footer [href="/checkout"]');
  
  checkoutButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      // Check if no delivery method is selected
      if (!hiddenInput.value) {
        e.preventDefault();
        errorMessage.classList.remove('hidden');
        errorMessage.textContent = 'Please select a delivery method before proceeding to checkout';
        pickerContainer.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      
      // Check if box option is selected but no specific location is chosen
      if (hiddenInput.value === 'box') {
        e.preventDefault();
        errorMessage.classList.remove('hidden');
        errorMessage.textContent = 'Please select a box location before proceeding to checkout';
        pickerContainer.scrollIntoView({ behavior: 'smooth' });
        
        // Make sure the box locations container is visible
        const boxLocationsContainer = document.querySelector('.box-locations-container');
        if (boxLocationsContainer) {
          boxLocationsContainer.classList.add('active');
        }
      }
    });
  });
}

// Save selection to cart attributes
function saveSelection(selectedValue) {
  // Update the hidden input value
  const hiddenInput = document.querySelector('.app-cart-picker input[name="delivery_option"]');
  if (hiddenInput) {
    hiddenInput.value = selectedValue;
  }
  
  fetch('/cart/update.js', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      attributes: {
        'Delivery Method': selectedValue
      }
    })
  })
  .then(response => response.json())
  .catch(error => console.error('Error saving selection:', error));
}

// Load existing selection from cart attributes
function loadExistingSelection(hiddenInput, deliveryOptions, boxLocationsContainer) {
  fetch('/cart.js')
    .then(response => response.json())
    .then(cart => {
      if (cart.attributes && cart.attributes['Delivery Method']) {
        const selectedValue = cart.attributes['Delivery Method'];
        hiddenInput.value = selectedValue;
        
        // Handle shipping option
        if (selectedValue === 'shipping') {
          const shippingOption = document.querySelector('.delivery-option[data-option="shipping"]');
          if (shippingOption) {
            shippingOption.classList.add('selected');
          }
        } 
        // Handle box option
        else if (selectedValue.startsWith('box:')) {
          const boxOption = document.querySelector('.delivery-option[data-option="box"]');
          if (boxOption) {
            boxOption.classList.add('selected');
            boxLocationsContainer.classList.add('active');
            
            // Find and select the box location
            const locationId = selectedValue.split(':')[1];
            const locationItem = document.querySelector(`.box-location-item[data-location-id="${locationId}"]`);
            if (locationItem) {
              locationItem.classList.add('selected');
            }
          }
        }
      }
    })
    .catch(error => console.error('Error loading cart:', error));
}

// Remove "Buy it now" button functionality
function removeBuyNowButton() {
  // Target common selectors for "Buy it now" buttons across different themes
  const buyNowSelectors = [
    '.shopify-payment-button',
    '.product-form__buttons .shopify-payment-button',
    '.product__buy-now',
    '[data-shopify="payment-button"]',
    '.product-form--payment-button .shopify-payment-button',
    '.product-form__payment-container .shopify-payment-button',
    'button[data-testid="Checkout-button"]',
    '.buy-now-button',
    '.product-form__button--buy-now'
  ];
  
  buyNowSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      // Completely remove the element from the DOM
      if (element && element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
  });
}

// Remove checkout button from small cart popup
function removeSmallCartCheckoutButton() {
  // Common selectors for small cart popups across different themes
  const smallCartSelectors = [
    '.cart-drawer',
    '.mini-cart',
    '.cart-popup',
    '.cart-sidebar',
    '.cart-modal',
    '.cart-overlay',
    '.cart-slideout',
    '.cart-dropdown',
    '.cart-notification'
  ];
  
  smallCartSelectors.forEach(selector => {
    const smallCart = document.querySelector(selector);
    if (smallCart) {
      // Find checkout buttons within the small cart
      const checkoutButtons = smallCart.querySelectorAll('a[href="/checkout"], button[name="checkout"], .checkout-button, .cart-checkout, [data-cart-checkout]');
      
      checkoutButtons.forEach(button => {
        if (button && button.parentNode) {
          button.parentNode.removeChild(button);
        }
      });
    }
  });
}
