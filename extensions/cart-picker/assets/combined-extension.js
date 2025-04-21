document.addEventListener('DOMContentLoaded', function() {
  if (window.location.pathname.includes('/cart')) {
    initCartPicker();
  }
  
  if (window.location.pathname.includes('/products/')) {
    removeBuyNowButton();
  }
  
  removeSmallCartCheckoutButton();
  
  document.addEventListener('cart:updated', function() {
    removeSmallCartCheckoutButton();
  });
});

function initCartPicker() {
  const pickerContainer = document.querySelector('.app-cart-picker');
  const hiddenInput = document.querySelector('.app-cart-picker input[name="delivery_option"]');
  const errorMessage = document.querySelector('.app-picker-error');
  const deliveryOptions = document.querySelectorAll('.delivery-option');
  const boxLocationsContainer = document.querySelector('.box-locations-container');
  const boxLocationsSearch = document.querySelector('.box-locations-search');
  const boxLocationsList = document.querySelector('.box-locations-list');
  const servicesContainer = document.querySelector('.services-container');
  
  if (!pickerContainer || !hiddenInput || !errorMessage || !deliveryOptions.length) return;
  
  positionPickerInCart(pickerContainer);
  
  fetchPickupPoints(boxLocationsList, boxLocationsContainer, errorMessage);
  fetchShippingServices();
  loadExistingSelection(hiddenInput, deliveryOptions, boxLocationsContainer, servicesContainer);
  
  deliveryOptions.forEach(option => {
    option.addEventListener('click', function() {

      deliveryOptions.forEach(opt => opt.classList.remove('selected'));
      
      this.classList.add('selected');
      
      const selectedValue = this.getAttribute('data-option');
      
      if (selectedValue === 'box') {
        boxLocationsContainer.classList.add('active');
        servicesContainer.classList.remove('active');
        hiddenInput.value = 'box';
        errorMessage.classList.remove('hidden');
        errorMessage.textContent = 'Please select a box location before proceeding to checkout';
      } 
      else if (selectedValue === 'shipping') {
        boxLocationsContainer.classList.remove('active');
        servicesContainer.classList.add('active');
        hiddenInput.value = 'shipping';
        errorMessage.classList.remove('hidden');
        errorMessage.textContent = 'Please select a shipping service before proceeding to checkout';
      }
      else {
        boxLocationsContainer.classList.remove('active');
        servicesContainer.classList.remove('active');
        hiddenInput.value = selectedValue;
        saveSelection(selectedValue);
        errorMessage.classList.add('hidden');
      }
    });
  });
  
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
  
  setupCheckoutInterception(hiddenInput, errorMessage, pickerContainer);
}

function fetchPickupPoints(boxLocationsList, boxLocationsContainer, errorMessage) {
  boxLocationsList.innerHTML = '<li class="box-location-item loading">Loading pickup points...</li>';
  
  const shopDomain = window.Shopify?.shop || window.location.hostname;

  fetch(`/apps/easy-ship/api/pickup-points?shop=${shopDomain}`)
    .then(response => response.json())
    .then(data => {
      boxLocationsList.innerHTML = '';
      
      if (data.error) {
        console.warn('Error fetching pickup points:', data.error);
        boxLocationsList.innerHTML = `<li class="box-location-item error">${data.error}</li>`;
        return;
      }
      
      if (data.pickupPoints.length === 0) {
        boxLocationsList.innerHTML = '<li class="box-location-item empty">No pickup points available. Please contact the store administrator.</li>';
        return;
      }
      
      data.pickupPoints.forEach(point => {
        addLocationItem(boxLocationsList, point.id, point.name, point.address, errorMessage);
      });
    })
    .catch(error => {
      console.error('Error fetching pickup points:', error);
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
  
  locationItem.addEventListener('click', function() {
    document.querySelectorAll('.box-location-item').forEach(loc => loc.classList.remove('selected'));
    
    this.classList.add('selected');
    
    const locationId = this.getAttribute('data-location-id');
    
    const selectedValue = `box:${locationId}`;
    saveSelection(selectedValue);
    errorMessage.classList.add('hidden');
  });
  
  boxLocationsList.appendChild(locationItem);
}

function fetchShippingServices() {
  const servicesContainer = document.querySelector('.services-container');
  if (!servicesContainer) return;
  
  const shopDomain = window.location.hostname;
  
  fetch(`/apps/easy-ship/api/services?shop=${shopDomain}`)
    .then(response => response.json())
    .then(data => {
      if (data.services && data.services.length > 0) {
        servicesContainer.innerHTML = '<h3>Select Shipping Service</h3>';
        
        const serviceList = document.createElement('div');
        serviceList.className = 'service-list';
        servicesContainer.appendChild(serviceList);
        
        data.services.forEach(service => {
          const serviceItem = document.createElement('div');
          serviceItem.className = 'service-item';
          serviceItem.setAttribute('data-service-id', service.samedayId);
          serviceItem.setAttribute('data-product-id', service.productId);
          
          serviceItem.innerHTML = `
            <div class="service-details">
              <div class="service-name">${service.name}</div>
              <div class="service-description">${service.description}</div>
              <div class="service-price">${service.price} RON</div>
            </div>
          `;
          
          serviceItem.addEventListener('click', function() {

            document.querySelectorAll('.service-item').forEach(item => {
              item.classList.remove('selected');
            });
            this.classList.add('selected');
            const selectedValue = `service:${service.samedayId}`;
            saveSelection(selectedValue);
            addServiceToCart(service.productId);
            const errorMessage = document.querySelector('.app-picker-error');
            if (errorMessage) {
              errorMessage.classList.add('hidden');
            }
          });
          
          serviceList.appendChild(serviceItem);
        });
      } else {
        servicesContainer.innerHTML = '<p>No shipping services available</p>';
      }
    })
    .catch(error => {
      console.error('Error fetching shipping services:', error);
      servicesContainer.innerHTML = '<p>Error loading shipping services</p>';
    });
}

// Add service product to cart
function addServiceToCart(productId) {
  // First, remove any existing service products
  removeServiceProductsFromCart().then(() => {
    // Then add the selected service product
    const formData = {
      items: [{
        id: productId,
        quantity: 1,
        properties: {
          '_shipping_service': 'true'
        }
      }]
    };
    
    fetch('/cart/add.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
      console.log('Service added to cart:', data);
      // Refresh the cart display
      fetch('/cart.js')
        .then(response => response.json())
        .then(cart => {
          // You might need to trigger a cart update event for your theme
          document.dispatchEvent(new CustomEvent('cart:refresh', { detail: { cart } }));
        });
    })
    .catch(error => console.error('Error adding service to cart:', error));
  });
}

// Remove any existing service products from cart
function removeServiceProductsFromCart() {
  return fetch('/cart.js')
    .then(response => response.json())
    .then(cart => {
      const updates = {};
      let hasServiceProducts = false;
      
      // Find service products in cart
      cart.items.forEach(item => {
        if (item.properties && item.properties['_shipping_service']) {
          updates[item.id] = 0; // Set quantity to 0 to remove
          hasServiceProducts = true;
        }
      });
      
      // If there are service products, remove them
      if (hasServiceProducts) {
        return fetch('/cart/update.js', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ updates })
        });
      }
      
      return Promise.resolve();
    });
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
      
      // Check if shipping option is selected but no service is chosen
      if (hiddenInput.value === 'shipping') {
        e.preventDefault();
        errorMessage.classList.remove('hidden');
        errorMessage.textContent = 'Please select a shipping service before proceeding to checkout';
        pickerContainer.scrollIntoView({ behavior: 'smooth' });
        
        // Make sure the services container is visible
        const servicesContainer = document.querySelector('.services-container');
        if (servicesContainer) {
          servicesContainer.classList.add('active');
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
function loadExistingSelection(hiddenInput, deliveryOptions, boxLocationsContainer, servicesContainer) {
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
            servicesContainer.classList.add('active');
          }
        } 
        // Handle service selection
        else if (selectedValue.startsWith('service:')) {
          const shippingOption = document.querySelector('.delivery-option[data-option="shipping"]');
          if (shippingOption) {
            shippingOption.classList.add('selected');
            servicesContainer.classList.add('active');
            
            // Find and select the service
            const serviceId = selectedValue.split(':')[1];
            setTimeout(() => {
              const serviceItem = document.querySelector(`.service-item[data-service-id="${serviceId}"]`);
              if (serviceItem) {
                serviceItem.classList.add('selected');
              }
            }, 500); // Give time for services to load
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
      
      // Check if there's already a service product in the cart
      const serviceProduct = cart.items.find(item => item.properties && item.properties['_shipping_service']);
      if (serviceProduct) {
        // Find the corresponding service item and select it
        setTimeout(() => {
          const serviceItems = document.querySelectorAll('.service-item');
          serviceItems.forEach(item => {
            if (item.getAttribute('data-product-id') === serviceProduct.id.toString()) {
              item.classList.add('selected');
            }
          });
        }, 500); // Give time for services to load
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
