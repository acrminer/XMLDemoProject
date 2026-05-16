// Fetch books.xml once at load time, parse with DOMParser, and use XPath
// to pull each book's details on demand. This file is the JS-side
// showcase of XML's strengths: structured data + queryable DOM.

let xmlDoc = null;

async function loadLibrary() {
  /* fetch returns a Promise that resolves to a Response object. We
     await its text() to get the raw XML as a string.
     MDN: https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch */
  const response = await fetch('books.xml');
  const xmlText = await response.text();

  // DOMParser turns raw XML text into a queryable Document object.
  // MDN: https://developer.mozilla.org/en-US/docs/Web/API/DOMParser
  const parser = new DOMParser();
  xmlDoc = parser.parseFromString(xmlText, 'application/xml');

  const parseError = xmlDoc.querySelector('parsererror');
  if (parseError) {
    console.error('XML parse error:', parseError.textContent);
    return;
  }

  console.log('Loaded library:', xmlDoc.documentElement.getAttribute('name'));
}

function getBookById(id) {
  /* document.evaluate runs an XPath expression against the XML doc.
     Here: find the <book> whose id attribute matches.
     MDN: https://developer.mozilla.org/en-US/docs/Web/API/Document/evaluate */
  const result = xmlDoc.evaluate(
    `//book[@id='${id}']`,
    xmlDoc,
    null,
    XPathResult.FIRST_ORDERED_NODE_TYPE,
    null
  );
  /* XPathResult exposes the result type constants and accessors used
     above (FIRST_ORDERED_NODE_TYPE, singleNodeValue).
     MDN: https://developer.mozilla.org/en-US/docs/Web/API/XPathResult */
  return result.singleNodeValue;
}

function textOf(parent, selector) {
  /* querySelector accepts a CSS selector and returns the first
     matching descendant element, or null. Works on XML documents too.
     MDN: https://developer.mozilla.org/en-US/docs/Web/API/Element/querySelector */
  const el = parent.querySelector(selector);
  return el ? el.textContent.trim() : '';
}

function renderBook(book) {
  const title    = textOf(book, 'title');
  const author   = book.querySelector('author');
  const pub      = book.querySelector('publication');
  const isbn     = book.querySelector('isbn');
  // Collapse the indentation and newlines that CDATA preserved.
  const summary  = textOf(book, 'summary').replace(/\s+/g, ' ');
  const rating   = book.querySelector('rating');
  const tagNodes = book.querySelectorAll('tags > tag');
  const tags     = Array.from(tagNodes).map(t => t.textContent).join(', ');

  const modal = document.getElementById('book-modal');
  modal.innerHTML = `
    <div class="modal__card">
      <button class="modal__close" aria-label="Close">&times;</button>
      <h2>${title}</h2>
      <p class="modal__meta">
        by <strong>${author.textContent}</strong>
        (b. ${author.getAttribute('birthYear')}, ${author.getAttribute('nationality')})
      </p>
      <p class="modal__meta">
        Published ${pub.getAttribute('year')} by ${pub.getAttribute('publisher')},
        ${pub.getAttribute('pages')} pages
      </p>
      <p class="modal__meta">
        ${isbn.getAttribute('type')}: ${isbn.textContent}
      </p>
      <p class="modal__meta">Tags: ${tags}</p>
      <p class="modal__summary">${summary}</p>
      <p class="modal__rating">
        ${'★'.repeat(Number(rating.getAttribute('stars')))}
        <span>${rating.textContent}</span>
      </p>
    </div>
  `;
  modal.classList.add('modal--open');

  modal.querySelector('.modal__close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

function closeModal() {
  document.getElementById('book-modal').classList.remove('modal--open');
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadLibrary();

  document.querySelectorAll('.book').forEach((bookEl) => {
    bookEl.addEventListener('click', () => {
      const id = bookEl.dataset.id;
      const node = getBookById(id);
      if (node) renderBook(node);
    });
  });
});
