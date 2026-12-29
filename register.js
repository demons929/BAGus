document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("RegistrationForm");
    const passwordInput = document.getElementById("password");
    const confirmInput = document.getElementById("confirm_password");
    const dobInput = document.getElementById("dob");
    const messageBox = document.getElementById("message");
    const matchMessage = document.getElementById("matchMessage");
    const errorBanner = document.getElementById("formErrorBanner");

    const rules = {
        capital: document.getElementById("capital"),
        number: document.getElementById("number"),
        length: document.getElementById("length"),
        special: document.getElementById("special"),
        nospace: document.getElementById("nospace")
    };

    // Show inline server error if redirected back with ?error=...
    const params = new URLSearchParams(window.location.search);
    if (params.has("error") && errorBanner) {
        errorBanner.textContent = params.get("error");
        errorBanner.hidden = false;
    }

    // Prevent future dates of birth
    if (dobInput) {
        const today = new Date().toISOString().split("T")[0];
        dobInput.setAttribute("max", today);
    }

    // Show password checklist on focus
    if (passwordInput && messageBox) {
        passwordInput.addEventListener("focus", () => {
            messageBox.style.display = "block";
        });

        passwordInput.addEventListener("input", () => {
            const val = passwordInput.value;

            toggleRule(rules.capital, /[A-Z]/.test(val));
            toggleRule(rules.number, /[0-9]/.test(val));
            toggleRule(rules.length, val.length >= 6 && val.length <= 8);
            toggleRule(rules.special, /[^A-Za-z0-9\s]/.test(val));
            toggleRule(rules.nospace, val.length > 0 && !/\s/.test(val));

            if (confirmInput && confirmInput.value.length > 0) {
                checkPasswordMatch();
            }
        });
    }

    if (confirmInput) {
        confirmInput.addEventListener("input", checkPasswordMatch);
    }

    function toggleRule(element, isValid) {
        if (!element) return;
        element.classList.toggle("valid", isValid);
        element.classList.toggle("invalid", !isValid);
    }

    function checkPasswordMatch() {
        if (!passwordInput || !confirmInput || !matchMessage) return true;

        if (confirmInput.value === "") {
            matchMessage.textContent = "";
            confirmInput.setCustomValidity("");
            return false;
        }

        if (passwordInput.value === confirmInput.value) {
            matchMessage.textContent = "Passwords match";
            matchMessage.style.color = "#2e7d32";
            confirmInput.setCustomValidity("");
            return true;
        } else {
            matchMessage.textContent = "Passwords do not match";
            matchMessage.style.color = "#b3261e";
            confirmInput.setCustomValidity("Passwords do not match.");
            return false;
        }
    }

    if (form) {
        form.addEventListener("submit", (e) => {
            if (!checkPasswordMatch()) {
                e.preventDefault();
                confirmInput.reportValidity();
            }
        });
    }
});