const accountStorageKey = "loginAccounts";
const passwordIterations = 120000;

function getAccounts() {
  const savedAccounts = localStorage.getItem(accountStorageKey);
  const accounts = savedAccounts ? JSON.parse(savedAccounts) : [];

  if (!Array.isArray(accounts)) {
    throw new Error("Saved account data is invalid.");
  }

  return accounts;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  return new Uint8Array(hex.match(/.{2}/g).map((byte) => parseInt(byte, 16)));
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: passwordIterations, hash: "SHA-256" },
    key,
    256
  );

  return bytesToHex(new Uint8Array(bits));
}

function showFormMessage(form, message, isError) {
  const formMessage = form.querySelector(".form-message");
  formMessage.textContent = message;
  formMessage.classList.toggle("error-message", isError);
}

const loginForm = document.querySelector("#login-form");

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const email = String(formData.get("email")).trim().toLowerCase();
    const password = String(formData.get("password"));

    try {
      const account = getAccounts().find((savedAccount) => savedAccount.email === email);

      if (!account || await hashPassword(password, hexToBytes(account.salt)) !== account.passwordHash) {
        showFormMessage(loginForm, "Email or password is incorrect.", true);
        return;
      }

      sessionStorage.setItem("loginEmail", account.email);
      window.location.href = "home.html";
    } catch (error) {
      showFormMessage(loginForm, "Could not sign in. Check browser storage and try again.", true);
    }
  });
}

const createAccountForm = document.querySelector("#create-account-form");

if (createAccountForm) {
  createAccountForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(createAccountForm);
    const email = String(formData.get("email")).trim().toLowerCase();
    const password = String(formData.get("password"));
    const confirmPassword = String(formData.get("confirm-password"));

    if (password !== confirmPassword) {
      showFormMessage(createAccountForm, "Passwords do not match.", true);
      return;
    }

    try {
      const accounts = getAccounts();

      if (accounts.some((account) => account.email === email)) {
        showFormMessage(createAccountForm, "An account with this email already exists.", true);
        return;
      }

      const salt = crypto.getRandomValues(new Uint8Array(16));
      accounts.push({
        email,
        salt: bytesToHex(salt),
        passwordHash: await hashPassword(password, salt)
      });
      localStorage.setItem(accountStorageKey, JSON.stringify(accounts));
      sessionStorage.setItem("loginEmail", email);
      window.location.href = "home.html";
    } catch (error) {
      showFormMessage(
        createAccountForm,
        "Could not create the account. Open this site through localhost and check browser storage.",
        true
      );
    }
  });
}

const homeMessage = document.querySelector("#home-message");

if (homeMessage) {
  const email = sessionStorage.getItem("loginEmail");

  if (!email) {
    window.location.replace("index.html");
  } else {
    homeMessage.textContent = `You are signed in as ${email}.`;
  }
}

const logoutLink = document.querySelector("#logout-link");

if (logoutLink) {
  logoutLink.addEventListener("click", (event) => {
    event.preventDefault();
    sessionStorage.removeItem("loginEmail");
    window.location.href = "index.html";
  });
}
