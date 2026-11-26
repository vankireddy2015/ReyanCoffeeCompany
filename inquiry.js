// Wholesale / sample inquiry form.
// Submissions are sent by FormSubmit (https://formsubmit.co) to the address in
// the form's data-email attribute. No account is needed, but the very first
// submission makes FormSubmit email that address an activation link; click it
// once and every inquiry after that is delivered.
// If the service can't be reached, the visitor's email app opens instead with
// a pre-filled message.
const form = document.getElementById("inquiry-form");

if (form) {
  const status = form.querySelector(".form-status");
  const button = form.querySelector('button[type="submit"]');
  const labels = {
    name: "Name",
    company: "Company",
    email: "Email",
    phone: "Phone",
    business: "Business type",
    coffee: "Coffee of interest",
    volume: "Estimated volume",
    location: "Delivery state / port",
    message: "Message",
  };

  const openEmailApp = (to, subject, fields) => {
    const body = Object.entries(fields)
      .map(([label, value]) => `${label}: ${value}`)
      .join("\n");
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const firstInvalid = [...form.elements].find((field) => field.willValidate && !field.checkValidity());
    if (firstInvalid) {
      form.classList.add("was-validated");
      status.textContent = "Please fill in your name, company and a valid email.";
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);
    if (data.get("_honey")) return; // spam bot filled the hidden field

    const to = form.dataset.email;
    const subject = `Green coffee inquiry — ${data.get("company")}`;
    const fields = {};
    for (const [key, label] of Object.entries(labels)) {
      fields[label] = (data.get(key) || "").toString().trim() || "—";
    }

    button.disabled = true;
    status.textContent = "Sending your inquiry…";

    try {
      const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...fields,
          _subject: subject,
          _replyto: data.get("email"),
          _template: "table",
          _captcha: "false",
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok && String(result.success) === "true") {
        form.reset();
        form.classList.remove("was-validated");
        status.textContent = "Thank you — your inquiry has been sent. We'll reply by email soon.";
      } else {
        throw new Error(result.message || `HTTP ${response.status}`);
      }
    } catch (error) {
      console.warn("Inquiry could not be sent online:", error);
      status.textContent = `We couldn't send that online, so we're opening your email app. If nothing opens, email us at ${to}.`;
      openEmailApp(to, subject, fields);
    } finally {
      button.disabled = false;
    }
  });
}
