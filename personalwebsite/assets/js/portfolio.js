(function () {
	'use strict';

	// Sticky header surface shift on scroll
	var header = document.getElementById('site-header');
	function syncHeader() {
		if (!header) return;
		header.classList.toggle('is-scrolled', window.scrollY > 12);
	}
	syncHeader();
	window.addEventListener('scroll', syncHeader, { passive: true });

	// Project Filtering & Sorting
	var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
	var sortSelect = document.getElementById('project-sort');
	var resultCount = document.getElementById('result-count');
	var emptyState = document.getElementById('projects-empty');
	var featuredCard = document.getElementById('featured-project');
	var grid = document.getElementById('projects-grid');

	var gridCards = grid ? Array.prototype.slice.call(grid.querySelectorAll('.project-card')) : [];
	var allCards = featuredCard ? [featuredCard].concat(gridCards) : gridCards.slice();

	var activeFilter = 'All';
	var activeSort = sortSelect ? sortSelect.value : 'featured';
	var visibleOrder = allCards.slice();

	function getCategories(card) {
		var raw = card.getAttribute('data-categories') || '';
		return raw.split(',').map(function (c) { return c.trim(); }).filter(Boolean);
	}

	function matchesFilter(card, filter) {
		if (filter === 'All') return true;
		return getCategories(card).indexOf(filter) !== -1;
	}

	function populateCounts() {
		filterButtons.forEach(function (btn) {
			var filter = btn.getAttribute('data-filter') || 'All';
			var countSpan = btn.querySelector('.filter-count');
			if (!countSpan) return;
			var total = allCards.filter(function (card) {
				return matchesFilter(card, filter);
			}).length;
			countSpan.textContent = total;
		});
	}

	function compareCards(a, b) {
		if (activeSort === 'title-asc') {
			return (a.getAttribute('data-title') || '').localeCompare(b.getAttribute('data-title') || '');
		}
		if (activeSort === 'title-desc') {
			return (b.getAttribute('data-title') || '').localeCompare(a.getAttribute('data-title') || '');
		}
		return Number(a.getAttribute('data-order') || 0) - Number(b.getAttribute('data-order') || 0);
	}

	function applyView() {
		var visibleTotal = 0;
		var showFeatured = false;
		visibleOrder = [];

		if (featuredCard) {
			showFeatured = matchesFilter(featuredCard, activeFilter);
			featuredCard.classList.toggle('is-hidden', !showFeatured);
			if (showFeatured) {
				visibleTotal += 1;
				visibleOrder.push(featuredCard);
			}
		}

		var visibleGrid = [];
		var hiddenGrid = [];
		gridCards.forEach(function (card) {
			if (matchesFilter(card, activeFilter)) {
				card.classList.remove('is-hidden');
				visibleGrid.push(card);
			} else {
				card.classList.add('is-hidden');
				hiddenGrid.push(card);
			}
		});

		visibleGrid.sort(compareCards);
		visibleTotal += visibleGrid.length;
		visibleOrder = visibleOrder.concat(visibleGrid);

		if (grid) {
			visibleGrid.concat(hiddenGrid).forEach(function (card) {
				grid.appendChild(card);
			});
			grid.classList.toggle('is-single', visibleGrid.length === 1);
			grid.hidden = visibleGrid.length === 0;
		}

		if (emptyState) {
			emptyState.hidden = visibleTotal > 0;
		}

		if (resultCount) {
			resultCount.textContent = visibleTotal === 1 ? 'Showing 1 project' : 'Showing ' + visibleTotal + ' projects';
		}

		filterButtons.forEach(function (btn) {
			var isCurrent = btn.getAttribute('data-filter') === activeFilter;
			btn.classList.toggle('is-active', isCurrent);
			btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
		});
	}

	filterButtons.forEach(function (btn) {
		btn.addEventListener('click', function () {
			activeFilter = btn.getAttribute('data-filter') || 'All';
			applyView();
		});
	});

	if (sortSelect) {
		sortSelect.addEventListener('change', function () {
			activeSort = sortSelect.value;
			applyView();
		});
	}

	document.addEventListener('click', function (event) {
		var chip = event.target.closest ? event.target.closest('[data-filter-link]') : null;
		if (chip) {
			var category = chip.getAttribute('data-filter-link');
			if (category) {
				activeFilter = category;
				applyView();
				var projectsSection = document.getElementById('projects');
				if (projectsSection && projectsSection.scrollIntoView) {
					projectsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}
			}
			return;
		}

		var trigger = event.target.closest ? event.target.closest('[data-preview-card]') : null;
		if (trigger) {
			var card = trigger.closest('[data-title]');
			if (card) openLightbox(card);
		}
	});

	// Image fallback handler (Zero-Broken-Image Policy)
	var images = Array.prototype.slice.call(document.querySelectorAll('img[data-fallback-title]'));
	images.forEach(function (img) {
		img.addEventListener('error', function () {
			var title = img.getAttribute('data-fallback-title') || 'Project preview';
			var fallback = document.createElement('div');
			fallback.className = 'media-fallback';
			fallback.textContent = title;
			if (img.parentNode) {
				img.parentNode.replaceChild(fallback, img);
			}
		});
	});

	// Lightbox Modal
	var lightbox = document.getElementById('project-lightbox');
	var lbImg = document.getElementById('lb-image');
	var lbMeta = document.getElementById('lb-meta');
	var lbTitle = document.getElementById('lb-title');
	var lbDesc = document.getElementById('lb-desc');
	var lbLink = document.getElementById('lb-link');
	var lbClose = document.getElementById('lb-close');
	var lbPrev = document.getElementById('lb-prev');
	var lbNext = document.getElementById('lb-next');
	var lbCounter = document.getElementById('lb-counter');

	var currentCard = null;
	var lastFocused = null;

	function renderLightbox(card) {
		currentCard = card;
		var title = card.getAttribute('data-title') || '';
		var desc = card.getAttribute('data-description') || '';
		var categories = getCategories(card).join(' · ');
		var imgSrc = card.getAttribute('data-image') || '';
		var url = card.getAttribute('data-url') || '#';
		var idx = visibleOrder.indexOf(card);

		lbMeta.textContent = categories;
		lbTitle.textContent = title;
		lbDesc.textContent = desc;
		lbImg.src = imgSrc;
		lbImg.alt = title + ' preview';
		lbLink.href = url;

		if (lbCounter) {
			lbCounter.textContent = (idx + 1) + ' / ' + visibleOrder.length;
		}
		if (lbPrev) lbPrev.disabled = visibleOrder.length <= 1;
		if (lbNext) lbNext.disabled = visibleOrder.length <= 1;
	}

	function openLightbox(card) {
		if (!lightbox) return;
		lastFocused = document.activeElement;
		renderLightbox(card);
		lightbox.hidden = false;
		document.body.style.overflow = 'hidden';
		if (lbClose) lbClose.focus();
	}

	function closeLightbox() {
		if (!lightbox || lightbox.hidden) return;
		lightbox.hidden = true;
		document.body.style.overflow = '';
		if (lastFocused && lastFocused.focus) {
			lastFocused.focus();
		}
	}

	function stepLightbox(delta) {
		if (!currentCard || visibleOrder.length <= 1) return;
		var idx = visibleOrder.indexOf(currentCard);
		if (idx === -1) return;
		var nextIdx = (idx + delta + visibleOrder.length) % visibleOrder.length;
		renderLightbox(visibleOrder[nextIdx]);
	}

	if (lbClose) lbClose.addEventListener('click', closeLightbox);
	if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
	if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });

	if (lightbox) {
		lightbox.addEventListener('click', function (event) {
			if (event.target === lightbox) closeLightbox();
		});
	}

	document.addEventListener('keydown', function (event) {
		if (!lightbox || lightbox.hidden) return;
		if (event.key === 'Escape') closeLightbox();
		if (event.key === 'ArrowLeft') stepLightbox(-1);
		if (event.key === 'ArrowRight') stepLightbox(1);
	});

	// Copy email button
	var copyBtn = document.getElementById('copy-email-btn');
	if (copyBtn) {
		copyBtn.addEventListener('click', function () {
			var email = copyBtn.getAttribute('data-copy') || '';
			if (!email) return;
			function showCopied() {
				copyBtn.textContent = 'Copied';
				window.setTimeout(function () {
					copyBtn.textContent = 'Copy';
				}, 1800);
			}
			if (navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard.writeText(email).then(showCopied).catch(function () {
					copyBtn.textContent = 'Select to copy';
				});
			} else {
				copyBtn.textContent = 'Select to copy';
			}
		});
	}

	// Contact form validation & mailto handoff
	var contactForm = document.getElementById('contact-form');
	var formStatus = document.getElementById('form-status');
	if (contactForm && formStatus) {
		contactForm.addEventListener('submit', function (event) {
			event.preventDefault();
			var name = document.getElementById('name').value.trim();
			var email = document.getElementById('email').value.trim();
			var message = document.getElementById('message').value.trim();

			if (!name || !email || !message) {
				formStatus.textContent = 'Please complete your name, email, and message.';
				formStatus.hidden = false;
				return;
			}

			var subject = encodeURIComponent('Portfolio inquiry from ' + name);
			var body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\n' + message);
			var mailtoHref = 'mailto:balajishashank402@gmail.com?subject=' + subject + '&body=' + body;

			formStatus.textContent = '';
			formStatus.appendChild(document.createTextNode('Your message draft is ready. '));
			var link = document.createElement('a');
			link.href = mailtoHref;
			link.textContent = 'Open your email app to send it';
			formStatus.appendChild(link);
			formStatus.appendChild(document.createTextNode('.'));
			formStatus.hidden = false;
		});
	}

	// Init
	populateCounts();
	applyView();
})();
