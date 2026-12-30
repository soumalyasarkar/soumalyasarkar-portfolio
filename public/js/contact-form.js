  const form = document.getElementById("contact");
  const status = document.getElementById("status");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.token = data["cf-turnstile-response"];
    const button = form.querySelector("button");
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const response = await fetch("/api/contact", { method: "POST", body: JSON.stringify(data) });
      const result = await response.json();
      status.textContent = result.ok ? "Message sent. Thank you." : result.error;
      if (result.ok) form.reset();
    } catch {
      status.textContent = "Could not send. Please try again.";
    }
    button.disabled = false;
    window.turnstile?.reset();
  });
