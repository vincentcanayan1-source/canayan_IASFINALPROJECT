// Add your Supabase Project URL and Publishable key here.
const SUPABASE_URL = "https://nauzeltoasnpcnzxjfwn.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_06hiqibzjeiL56Tp8LRa0Q_Ig-c6VV4";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const MAX_TRIES = 3;
const LOCK_MINUTES = 1;

function showBox(id) {
  document.getElementById("signupBox").classList.add("hidden");
  document.getElementById("loginBox").classList.add("hidden");
  document.getElementById("welcomeBox").classList.add("hidden");
  document.getElementById(id).classList.remove("hidden");
}

// The password is hashed securely inside Supabase, not in the browser.

function checkStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  return score;
}

document.getElementById("signupPass").addEventListener("input", function () {
  const score = checkStrength(this.value);
  const text = document.getElementById("strengthText");

  if (this.value === "") {
    text.textContent = "";
  } else if (score <= 2) {
    text.textContent = "Weak password";
    text.className = "weak";
  } else if (score <= 4) {
    text.textContent = "Medium password";
    text.className = "medium";
  } else {
    text.textContent = "Strong password";
    text.className = "strong";
  }
});

async function signUp() {
  const username = document.getElementById("signupUser").value.trim().toLowerCase();
  const password = document.getElementById("signupPass").value;
  const password2 = document.getElementById("signupPass2").value;
  const msg = document.getElementById("signupMsg");

  if (!/^[a-z0-9]{3,20}$/.test(username)) {
    msg.textContent = "Username must be 3-20 letters or numbers only.";
    return;
  }
  if (checkStrength(password) < 5) {
    msg.textContent = "Password needs 8+ characters, small letter, capital letter, number, and symbol.";
    return;
  }
  if (password !== password2) {
    msg.textContent = "Passwords do not match.";
    return;
  }

  msg.textContent = "Creating account...";

  const { data, error } = await db.rpc("register_user", {
    p_username: username,
    p_password: password
  });

  if (error) {
    msg.textContent = "Could not create account. " + error.message;
    return;
  }
  if (data !== "created") {
    msg.textContent = data === "taken" ? "Username is already taken." : "Registration failed.";
    return;
  }

  document.getElementById("signupUser").value = "";
  document.getElementById("signupPass").value = "";
  document.getElementById("signupPass2").value = "";
  document.getElementById("strengthText").textContent = "";
  msg.textContent = "";
  document.getElementById("loginMsg").textContent = "Account created! You can log in now.";
  showBox("loginBox");
}

let timer = null;
function checkLock() {
  const lockUntil = Number(localStorage.getItem("lockUntil") || 0);
  const secondsLeft = Math.ceil((lockUntil - Date.now()) / 1000);
  const btn = document.getElementById("loginBtn");
  const msg = document.getElementById("loginMsg");

  if (secondsLeft > 0) {
    btn.disabled = true;
    msg.textContent = "Too many tries. Try again in " + secondsLeft + " seconds.";
    if (!timer) timer = setInterval(checkLock, 1000);
    return true;
  }

  msg.textContent = " ";
  btn.disabled = false;
  clearInterval(timer);
  timer = null;
  return false;
}

async function logIn() {
  if (checkLock()) return;

  const username = document.getElementById("loginUser").value.trim().toLowerCase();
  const password = document.getElementById("loginPass").value;
  const msg = document.getElementById("loginMsg");

  msg.textContent = "Checking account...";

  const { data, error } = await db.rpc("check_user_login", {
    p_username: username,
    p_password: password
  });

  if (error) {
    msg.textContent = "Could not connect to database. " + error.message;
    return;
  }

  if (data === true) {
    localStorage.setItem("tries", 0);
    sessionStorage.setItem("loggedInUser", username);
    document.getElementById("loginPass").value = "";
    msg.textContent = "";
    showWelcome();
  } else {
    let tries = Number(localStorage.getItem("tries") || 0) + 1;
    localStorage.setItem("tries", tries);

    if (tries >= MAX_TRIES) {
      localStorage.setItem("lockUntil", Date.now() + LOCK_MINUTES * 60 * 1000);
      localStorage.setItem("tries", 0);
      checkLock();
    } else {
      msg.textContent = "Wrong username or password. Tries left: " + (MAX_TRIES - tries);
    }
  }
}

function showWelcome() {
  const username = sessionStorage.getItem("loggedInUser");
  document.getElementById("welcomeText").textContent = "Welcome, " + username + "!";
  showBox("welcomeBox");
}

function logOut() {
  sessionStorage.removeItem("loggedInUser");
  document.getElementById("loginUser").value = "";
  showBox("loginBox");
}

async function startPage() {
  if (SUPABASE_URL === "YOUR_SUPABASE_PROJECT_URL" ||
      SUPABASE_KEY === "YOUR_SUPABASE_PUBLISHABLE_KEY") {
    document.getElementById("loginMsg").textContent =
      "Add your Supabase Project URL and Publishable key in script.js first.";
    return;
  }

  if (sessionStorage.getItem("loggedInUser")) {
    showWelcome();
  } else {
    checkLock();
  }
}

startPage();
