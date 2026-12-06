// Expression-of-interest form. Submissions go to waitlistEmail via FormSubmit AJAX
// (https://formsubmit.co/ajax/<email>) so the static site needs no backend.
(function () {
  const SUBJECT = 'Trampoline Flower Farm – January subscription interest';
  const cfg = window.TFF_CONFIG || {};
  const form = document.getElementById('interest-form');
  if (!form) return;

  const el = (id) => document.getElementById(id);
  const errorEl = el('interest-error');
  const successEl = el('interest-success');
  const button = el('interest-button');
  const emailTo = (cfg.waitlistEmail || '').trim();

  if (!emailTo) {
    form.hidden = true;
    if (successEl) {
      const ig = cfg.instagramUrl || 'https://www.instagram.com/trampoline.flower.farm/';
      successEl.hidden = false;
      successEl.innerHTML = `Please message <a href="${ig}" target="_blank" rel="noopener noreferrer">@trampoline.flower.farm</a> to register your interest.`;
    }
    return;
  }

  function digitsOnly(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function isValidPhone(value) {
    const digits = digitsOnly(value);
    // AU local numbers are typically 10 digits; +61 replaces the leading 0 (11 digits).
    return digits.length >= 8 && digits.length <= 15;
  }

  // Exported for a dry-run shape check — never called against FormSubmit from tests.
  function selectedSize() {
    const checked = form.querySelector('input[name="size"]:checked');
    return checked ? checked.value : '';
  }

  function isValidName(value) {
    const v = String(value || '').trim();
    return v.length >= 1 && v.length <= 80;
  }

  function buildPayload({ firstName, lastName, email, phone, size, honey }) {
    const payload = {
      name: `${firstName} ${lastName}`.trim(),
      'First name': firstName,
      'Last name': lastName,
      email,
      phone,
      'Bunch size': size,
      interest: 'Weekly flower subscription starting January 2027',
      _subject: SUBJECT,
      _captcha: 'false',
      _template: 'table',
      _replyto: email,
      _honey: honey || '',
    };
    // _cc is a documented FormSubmit reserved field (same list as _subject). The
    // docs only exclude _autoresponse from AJAX; _cc is sent in the JSON body.
    const cc = (cfg.waitlistCc || '').trim();
    if (cc) payload._cc = cc;
    return payload;
  }

  window.TFF_INTEREST = {
    subject: SUBJECT,
    endpointFor(email) {
      return `https://formsubmit.co/ajax/${encodeURIComponent(email)}`;
    },
    buildPayload,
    isValidPhone,
    isValidName,
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.textContent = '';
    successEl.hidden = true;

    const firstName = (form.elements.firstName.value || '').trim();
    const lastName = (form.elements.lastName.value || '').trim();
    const email = (form.elements.email.value || '').trim();
    const phone = (form.elements.phone.value || '').trim();
    const size = selectedSize();
    const honey = form.elements._honey ? form.elements._honey.value : '';

    if (!size) {
      errorEl.textContent = 'Please choose a bunch size.';
      const first = form.querySelector('input[name="size"]');
      if (first) first.focus();
      return;
    }
    if (!isValidName(firstName)) {
      errorEl.textContent = 'Please enter your first name.';
      form.elements.firstName.focus();
      return;
    }
    if (!isValidName(lastName)) {
      errorEl.textContent = 'Please enter your last name.';
      form.elements.lastName.focus();
      return;
    }
    if (!email || !form.elements.email.checkValidity()) {
      errorEl.textContent = 'Please enter a valid email address.';
      form.elements.email.focus();
      return;
    }
    if (!phone || !isValidPhone(phone) || (form.elements.phone.pattern && !form.elements.phone.checkValidity())) {
      errorEl.textContent = 'Please enter an Australian phone number.';
      form.elements.phone.focus();
      return;
    }

    button.disabled = true;
    button.textContent = 'Sending…';

    const endpoint = window.TFF_INTEREST.endpointFor(emailTo);
    const body = buildPayload({ firstName, lastName, email, phone, size, honey });

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      const ok = data.success === true || data.success === 'true';
      if (!res.ok || !ok) {
        throw new Error(data.message || (data.error && data.error.message) || 'Something went wrong.');
      }
      form.hidden = true;
      successEl.hidden = false;
      successEl.focus();
    } catch (err) {
      errorEl.textContent = `${err.message || 'Something went wrong.'} Please try again.`;
      button.disabled = false;
      button.textContent = 'Register your interest';
    }
  });
})();
