const loginForm = document.querySelector("#login-form");
const formMessage = document.querySelector("#form-message");

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "Form submitted. Connect a backend to authenticate users.";
});
