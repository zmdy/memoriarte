document.addEventListener('DOMContentLoaded', function() {
	// Select the canonical link element
	var canonicalLink = document.querySelector('link[rel="canonical"]');
	
	// Check if the canonical link exists
	if (canonicalLink) {
		// Update its href attribute to the current URL
		canonicalLink.setAttribute('href', window.location.href);
	}
});