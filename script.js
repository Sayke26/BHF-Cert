const page = document.body.dataset.page || "home";

const ACCOUNT_STORE_KEY = "bhf_accounts";
const AUTH_STATE_KEY = "bhf_auth";
const CONTENT_STORE_KEY = "bhf_admin_content";

const getContentOverrides = () => {
  const stored = localStorage.getItem(CONTENT_STORE_KEY);
  try {
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

const ADMIN_TEXT_TAGS = ["P", "SPAN", "H1", "H2", "H3", "H4", "H5", "H6", "DIV", "A", "LI", "STRONG", "EM"];
const ADMIN_IMAGE_TAGS = ["IMG"];
const BLOCKED_ADMIN_TAGS = ["HTML", "HEAD", "BODY", "SCRIPT", "STYLE", "NAV", "HEADER", "FOOTER", "FORM", "INPUT", "TEXTAREA", "SELECT", "OPTION", "BUTTON", "LABEL"];

const saveContentOverride = (pageKey, selector, content, type = "text") => {
  const overrides = getContentOverrides();
  overrides[pageKey] = overrides[pageKey] || {};
  overrides[pageKey][selector] = { type, value: content };
  localStorage.setItem(CONTENT_STORE_KEY, JSON.stringify(overrides));
};

const clearContentOverride = (pageKey, selector) => {
  const overrides = getContentOverrides();
  if (!overrides[pageKey]) return;
  delete overrides[pageKey][selector];
  if (Object.keys(overrides[pageKey]).length === 0) {
    delete overrides[pageKey];
  }
  localStorage.setItem(CONTENT_STORE_KEY, JSON.stringify(overrides));
};

const applyContentOverrides = (pageKey) => {
  const overrides = getContentOverrides();
  const pageOverrides = overrides[pageKey] || {};
  Object.entries(pageOverrides).forEach(([selector, entry]) => {
    const elements = document.querySelectorAll(selector);
    elements.forEach((element) => {
      if (!element) return;
      if (entry && typeof entry === "object") {
        if (entry.type === "image" && element.tagName === "IMG") {
          element.src = entry.value;
        } else if (entry.type === "text" && ADMIN_TEXT_TAGS.includes(element.tagName)) {
          element.textContent = entry.value;
        }
      }
    });
  });
};

const isValidImageUrl = (url) => {
  try {
    const parsed = new URL(url, window.location.href);
    return ["http:", "https:", "data:"].includes(parsed.protocol);
  } catch {
    return false;
  }
};

const isSafeAdminElement = (element) => {
  if (!element) return false;
  const tag = element.tagName;
  if (BLOCKED_ADMIN_TAGS.includes(tag)) return false;
  return ADMIN_TEXT_TAGS.includes(tag) || ADMIN_IMAGE_TAGS.includes(tag);
};


const isAdmin = () => {
  const auth = getAuth();
  return auth && auth.role === "admin";
};

const ensureAdminLink = () => {
  const nav = document.querySelector(".nav-links");
  if (!nav) return;
  let adminLink = document.getElementById("nav-admin-link");
  if (isAdmin()) {
    if (!adminLink) {
      adminLink = document.createElement("a");
      adminLink.id = "nav-admin-link";
      adminLink.className = "admin-link";
      adminLink.href = "admin.html";
      adminLink.textContent = "Admin";
      const contactLink = nav.querySelector('a[href="#contact"], a[href="index.html#contact"]');
      nav.insertBefore(adminLink, contactLink || null);
    }
  } else if (adminLink) {
    adminLink.remove();
  }
};

window.handleLogin = (event) => {
  event.preventDefault();
  const note = document.getElementById("login-note");
  const email = document.getElementById("email")?.value.trim().toLowerCase() || "";
  const password = document.getElementById("password")?.value || "";

  if (!email.includes("@") || password.length < 6) {
    setFormNote(note, "Please enter a valid email and a password with at least 6 characters.");
    return false;
  }

  const account = getAccounts().find(
    (item) => item.email.toLowerCase() === email && item.password === password
  );

  if (!account) {
    setFormNote(note, "No account matches those credentials. Please use a valid BHF account.");
    return false;
  }

  const authUser = { email: account.email, name: account.name };
  if (account.role === "admin") {
    authUser.role = "admin";
  }

  setAuth(authUser);
  updateHeaderAuthLink();
  setFormNote(note, "Login successful. Redirecting to your dashboard...", "success");

  window.setTimeout(() => {
    window.location.href = account.role === "admin" ? "admin.html" : "dashboard.html";
  }, 800);

  return false;
};

const defaultAccounts = [
  { email: "admin@bhf.com", password: "123456", name: "Admin", role: "admin" },
  { email: "alice@bhf.com", password: "leadership123", name: "Alice Santos" },
  { email: "marco@bhf.com", password: "opssecure42", name: "Marco dela Cruz" },
  { email: "jane@bhf.com", password: "service2026", name: "Jane Reyes" }
];

const initAccounts = () => {
  const stored = localStorage.getItem(ACCOUNT_STORE_KEY);
  if (!stored) {
    localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(defaultAccounts));
    return;
  }

  try {
    const existing = JSON.parse(stored) || [];
    const adminExists = existing.some((item) => item.email.toLowerCase() === "admin@bhf.com");
    if (!adminExists) {
      existing.unshift(defaultAccounts[0]);
      localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(existing));
    }
  } catch {
    localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(defaultAccounts));
  }
};

const getAccounts = () => {
  const stored = localStorage.getItem(ACCOUNT_STORE_KEY);
  try {
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const getAuth = () => {
  const stored = localStorage.getItem(AUTH_STATE_KEY);
  try {
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

const setAuth = (user) => {
  localStorage.setItem(AUTH_STATE_KEY, JSON.stringify(user));
};

const setFormNote = (noteElement, message, type = "error") => {
  if (!noteElement) return;
  noteElement.textContent = message;
  noteElement.className = `form-note ${type === "success" ? "success" : "error"}`;
  noteElement.style.color = type === "success" ? "#2f7a4b" : "#b33a3a";
};

const clearAuth = () => {
  localStorage.removeItem(AUTH_STATE_KEY);
};

const isAuthenticated = () => {
  return Boolean(getAuth());
};

window.handleLogout = () => {
  clearAuth();
  window.location.href = "login.html";
};

const updateHeaderAuthLink = () => {
  const auth = getAuth();
  const authLink = document.getElementById("nav-auth-link");
  const loginLinks = Array.from(document.querySelectorAll('a.login-link:not(#logout-button)'));
  const userLabel = auth && auth.name ? auth.name.split(" ")[0] : "Login";
  const redirectPage = auth?.role === "admin" ? "admin.html" : "dashboard.html";

  if (!auth || !auth.name) {
    if (authLink) {
      authLink.href = "login.html";
      authLink.textContent = "Login";
    }
    loginLinks.forEach((link) => {
      link.href = "login.html";
      link.textContent = "Login";
    });
    ensureAdminLink();
    return;
  }

  if (authLink) {
    authLink.href = redirectPage;
    authLink.textContent = userLabel;
  }

  loginLinks.forEach((link) => {
    link.href = redirectPage;
    link.textContent = userLabel;
  });

  ensureAdminLink();
};

window.handleSignup = (event) => {
  event.preventDefault();
  const note = document.getElementById("signup-note");
  const name = document.getElementById("signup-name")?.value.trim() || "";
  const email = document.getElementById("signup-email")?.value.trim().toLowerCase() || "";
  const password = document.getElementById("signup-password")?.value || "";
  const confirm = document.getElementById("signup-confirm")?.value || "";

  if (!name || !email.includes("@") || password.length < 6 || password !== confirm) {
    setFormNote(note, "Please complete all fields and ensure passwords match.");
    return false;
  }

  const accounts = getAccounts();
  const exists = accounts.some((item) => item.email.toLowerCase() === email);
  if (exists) {
    setFormNote(note, "An account with this email already exists. Please log in instead.");
    return false;
  }

  accounts.push({ email, password, name });
  localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(accounts));
  setAuth({ email, name });
  updateHeaderAuthLink();
  setFormNote(note, "Account created successfully. Redirecting to your dashboard...", "success");
  window.setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 800);
  return false;
};

initAccounts();
applyContentOverrides(page);
updateHeaderAuthLink();
window.addEventListener("DOMContentLoaded", () => {
  applyContentOverrides(page);
  updateHeaderAuthLink();
});
window.addEventListener("load", updateHeaderAuthLink);
window.addEventListener("pageshow", updateHeaderAuthLink);

if (page === "home") {
  const auth = getAuth();
  const heroTitle = document.querySelector('.hero-copy h1');
  const welcomeCard = document.querySelector('.hero-copy .hero-welcome');
  const portalButton = document.querySelector('.hero-actions a[href="login.html"]');

  if (auth) {
    const targetPage = auth.role === "admin" ? "admin.html" : "dashboard.html";
    if (heroTitle) {
      heroTitle.textContent = `Welcome back, ${auth.name.split(' ')[0]} — advance your career with trusted BHF learning programs.`;
    }
    if (welcomeCard) {
      welcomeCard.textContent = `You are signed in. Explore courses, manage your certifications, and review exam schedules.`;
    }
    if (portalButton) {
      portalButton.href = targetPage;
      portalButton.textContent = auth.role === "admin" ? "Admin Panel" : "My Dashboard";
    }
  }

  const form = document.getElementById("verify-form");
  const result = document.getElementById("verify-result");

  if (form && result) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const code = document.getElementById("certificate-code").value.trim().toUpperCase();

      if (code.length !== 16) {
        result.textContent = "Please enter a valid 16-character certificate code.";
        result.style.color = "#b33a3a";
        return;
      }

      const validCodes = ["BHF-2024-LEAD-01", "BHF-2025-OPS-42", "BHF-2026-SVC-88"];
      const accepted = validCodes.some((entry) => entry === code);

      if (accepted) {
        result.textContent = "Certificate verified successfully. This credential is active.";
        result.style.color = "#2f7a4b";
      } else {
        result.textContent = "No matching certificate was found. Please contact the academy office.";
        result.style.color = "#b33a3a";
      }
    });
  }
}

if (page === "signup") {
  const form = document.getElementById("signup-form");

  if (isAuthenticated()) {
    window.location.href = "dashboard.html";
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    return handleSignup(event);
  });

  const submitButton = document.querySelector('#signup-form button[type="submit"]');
  submitButton?.addEventListener("click", (event) => handleSignup(event));
}

if (page === "programs") {
  const courses = [
    {
      title: "Hospitality Leadership",
      description: "Lead service teams with confidence and improve guest satisfaction.",
      level: "Intermediate",
      duration: "6 Weeks",
      category: "Leadership"
    },
    {
      title: "Customer Experience Essentials",
      description: "Strengthen communication, retention, and service recovery skills.",
      level: "Beginner",
      duration: "4 Weeks",
      category: "Service"
    },
    {
      title: "Operations and Workflow Mastery",
      description: "Learn efficient processes for daily operations and team coordination.",
      level: "Advanced",
      duration: "8 Weeks",
      category: "Operations"
    },
    {
      title: "Business Growth Strategy",
      description: "Build a practical roadmap for scaling service-based businesses.",
      level: "Intermediate",
      duration: "5 Weeks",
      category: "Business"
    },
    {
      title: "Digital Hospitality Tools",
      description: "Use modern systems to organize bookings, clients, and communication.",
      level: "Beginner",
      duration: "3 Weeks",
      category: "Technology"
    },
    {
      title: "Team Development and Coaching",
      description: "Coach your team to deliver consistent, high-quality experiences.",
      level: "Advanced",
      duration: "7 Weeks",
      category: "Leadership"
    }
  ];

  const grid = document.getElementById("courses-grid");
  const search = document.getElementById("course-search");
  const filter = document.getElementById("course-filter");

  const renderCourses = () => {
    if (!grid) return;

    const query = (search?.value || "").toLowerCase();
    const selected = filter?.value || "All";
    const auth = getAuth();

    const filtered = courses.filter((course) => {
      const matchesQuery = [course.title, course.description, course.category].some((value) =>
        value.toLowerCase().includes(query)
      );
      const matchesFilter = selected === "All" || course.category === selected;
      return matchesQuery && matchesFilter;
    });

    grid.innerHTML = filtered.length
      ? filtered
          .map(
            (course) => `
              <article class="course-card">
                <h3>${course.title}</h3>
                <p>${course.description}</p>
                <div class="course-meta">
                  <span class="pill">${course.category}</span>
                  <span class="pill">${course.level}</span>
                  <span class="pill">${course.duration}</span>
                </div>
                <a class="btn btn-primary" href="${auth ? "dashboard.html" : "login.html"}">
                  ${auth ? "Go to Dashboard" : "Enroll Now"}
                </a>
              </article>
            `
          )
          .join("")
      : '<p class="form-note">No courses match your search yet.</p>';
  };

  search?.addEventListener("input", renderCourses);
  filter?.addEventListener("change", renderCourses);
  renderCourses();

  const schedule = document.getElementById("exam-schedule");
  if (schedule) {
    schedule.textContent = isAuthenticated()
      ? "No exams are scheduled yet. Please check back soon for certification dates."
      : "Sign in to view upcoming certification exam dates.";
  }
}

if (page === "login") {
  const form = document.getElementById("login-form");
  const note = document.getElementById("login-note");

  if (isAuthenticated()) {
    const auth = getAuth();
    window.location.href = auth.role === "admin" ? "admin.html" : "dashboard.html";
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    return handleLogin(event);
  });

  const submitButton = document.querySelector('button[type="button"]');
  submitButton?.addEventListener("click", (event) => handleLogin(event));

  if (isAdmin() && form) {
    const adminHint = document.createElement('p');
    adminHint.className = 'form-note success';
    adminHint.textContent = 'Admin users can edit content from the admin panel after login.';
    form.parentNode?.insertBefore(adminHint, form.nextSibling);
  }
}

if (page === "dashboard") {
  const auth = getAuth();
  const welcome = document.getElementById("dashboard-welcome");
  const logoutButton = document.getElementById("logout-button");
  const examSchedule = document.getElementById("dashboard-schedule");
  const adminPanelAction = document.getElementById("admin-panel-action");

  if (!auth) {
    window.location.href = "login.html";
    return;
  }

  if (welcome) {
    welcome.textContent = `Welcome back, ${auth.name.split(" ")[0]}!`;
  }

  if (examSchedule) {
    examSchedule.textContent = "No scheduled exams yet. Your certification dates will appear here once they are available.";
  }

  if (isAdmin() && adminPanelAction) {
    adminPanelAction.classList.remove("hidden");
    adminPanelAction.innerHTML = '<a class="btn btn-primary" href="admin.html">Go to Admin Editor</a>';
  }

  logoutButton?.addEventListener("click", () => {
    clearAuth();
    window.location.href = "login.html";
  });
}

if (page === "admin") {
  const auth = getAuth();
  if (!auth) {
    window.location.href = "login.html";
    return;
  }

  if (!isAdmin()) {
    window.location.href = "dashboard.html";
    return;
  }

  const adminForm = document.getElementById("admin-form");
  const pageSelect = document.getElementById("admin-page");
  const selectorInput = document.getElementById("admin-selector");
  const contentTypeSelect = document.getElementById("admin-content-type");
  const contentInput = document.getElementById("admin-content");
  const saveButton = document.getElementById("admin-save");
  const removeButton = document.getElementById("admin-remove");
  const clearButton = document.getElementById("admin-clear");
  const overridesList = document.getElementById("admin-overrides");
  const adminNote = document.getElementById("admin-note");

  const renderOverrides = () => {
    const overrides = getContentOverrides();
    const selectedPage = pageSelect?.value || "home";
    const pageOverrides = overrides[selectedPage] || {};

    if (!overridesList) return;
    overridesList.innerHTML = Object.keys(pageOverrides).length
      ? Object.entries(pageOverrides)
          .map(([selector, entry]) => {
            const displayValue = entry?.type === "image"
              ? `Image URL: ${entry.value}`
              : `${entry?.value}`;
            return `
              <div class="override-item">
                <strong>${selector}</strong>
                <p>${displayValue.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
                <button type="button" data-selector="${selector}">Edit</button>
                <button type="button" data-remove-selector="${selector}">Remove</button>
              </div>
            `;
          })
          .join("")
      : '<p class="form-note">No saved overrides for this page yet.</p>';
  };

  const showAdminNote = (message, type = "success") => {
    if (!adminNote) return;
    adminNote.textContent = message;
    adminNote.className = `form-note ${type}`;
  };

  pageSelect?.addEventListener("change", renderOverrides);

  saveButton?.addEventListener("click", (event) => {
    event.preventDefault();
    const targetPage = pageSelect?.value || "home";
    const selector = selectorInput?.value.trim();
    const contentType = contentTypeSelect?.value || "text";
    const content = contentInput?.value.trim() || "";

    if (!selector || !content) {
      showAdminNote("Enter a page and selector plus new content before saving.", "error");
      return;
    }

    const elements = Array.from(document.querySelectorAll(selector));
    if (!elements.length) {
      showAdminNote("No matching page elements were found for that selector.", "error");
      return;
    }

    if (contentType === "image") {
      const invalidImage = elements.some((element) => element.tagName !== "IMG");
      if (invalidImage) {
        showAdminNote("Photo URL updates only apply to <img> elements.", "error");
        return;
      }
      if (!isValidImageUrl(content)) {
        showAdminNote("Enter a valid image URL to update photos.", "error");
        return;
      }
    } else {
      const invalidText = elements.some((element) => !ADMIN_TEXT_TAGS.includes(element.tagName));
      if (invalidText) {
        showAdminNote("Text updates only apply to visible text elements such as headings, paragraphs, and buttons.", "error");
        return;
      }
    }

    saveContentOverride(targetPage, selector, content, contentType);
    showAdminNote("Content override saved.", "success");
    renderOverrides();
  });

  removeButton?.addEventListener("click", (event) => {
    event.preventDefault();
    const targetPage = pageSelect?.value || "home";
    const selector = selectorInput?.value.trim();

    if (!selector) {
      showAdminNote("Enter the selector to remove.", "error");
      return;
    }

    clearContentOverride(targetPage, selector);
    showAdminNote("Content override removed.", "success");
    renderOverrides();
  });

  clearButton?.addEventListener("click", (event) => {
    event.preventDefault();
    const targetPage = pageSelect?.value || "home";
    const overrides = getContentOverrides();
    if (overrides[targetPage]) {
      delete overrides[targetPage];
      localStorage.setItem(CONTENT_STORE_KEY, JSON.stringify(overrides));
      showAdminNote("All overrides removed for this page.", "success");
      renderOverrides();
    }
  });

  overridesList?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const editSelector = target.dataset.selector;
    const removeSelector = target.dataset.removeSelector;
    const currentPage = pageSelect?.value || "home";
    const overrides = getContentOverrides()[currentPage] || {};

    if (editSelector) {
      selectorInput.value = editSelector;
      contentInput.value = overrides[editSelector] || "";
      showAdminNote("Loaded override for editing.", "success");
    }

    if (removeSelector) {
      clearContentOverride(currentPage, removeSelector);
      showAdminNote("Override removed.", "success");
      renderOverrides();
    }
  });

  renderOverrides();
}
