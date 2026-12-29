  
(function initProfilePage() {
    const form = document.getElementById('profileForm');
    const statusEl = document.getElementById('profileStatus');
    const saveBtn = document.getElementById('saveProfileBtn');
    const dobInput = document.getElementById('dob');
    let savedUser = null;

    // Disallow future dates in the date picker using local date
    if (dobInput) {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        dobInput.max = `${yyyy}-${mm}-${dd}`;
    }

    // Strip non-digits and auto-format phone number as XXX-XXXXXXX (up to 8 trailing digits)
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', () => {
            const digits = phoneInput.value.replace(/\D/g, '').slice(0, 11);
            phoneInput.value = digits.length > 3
                ? `${digits.slice(0, 3)}-${digits.slice(3)}`
                : digits;
        });
    }

    function setStatus(message, type) {
        statusEl.textContent = message;
        statusEl.className = `profile-status ${type}`;
    }

    function clearStatus() {
        statusEl.textContent = '';
        statusEl.className = 'profile-status';
    }

    function setGenderValue(selectEl, rawValue) {
        if (!rawValue) {
            selectEl.value = '';
            return;
        }
        const normalized = rawValue.trim().toLowerCase();
        for (const opt of selectEl.options) {
            if (opt.value.toLowerCase() === normalized) {
                selectEl.value = opt.value;
                return;
            }
        }
        // Match single-letter gender codes if stored that way
        if (normalized === 'f') { selectEl.value = 'Female'; return; }
        if (normalized === 'm') { selectEl.value = 'Male'; return; }
        selectEl.value = '';
    }

    function applyUserToUI(user) {
        const first = user.Member_FName || '';
        const last = user.Member_LName || '';
        const fullName = [first, last].filter(Boolean).join(' ') || user.Username || 'Member';

        document.getElementById('firstName').value = first;
        document.getElementById('lastName').value = last;
        document.getElementById('username').value = user.Username || '';
        document.getElementById('phone').value = user.Phone_No || '';
        document.getElementById('email').value = user.Email || '';
        setGenderValue(document.getElementById('gender'), user.Gender || '');
        document.getElementById('dob').value = user.DOB || '';
        document.getElementById('address').value = user.Address || '';

        document.getElementById('profileDisplayName').textContent = fullName;
        document.getElementById('profileDisplayMeta').textContent =
            [user.Email, user.Phone_No].filter(Boolean).join(' • ') || 'Member Account';

        const initials = [first[0], last[0]].filter(Boolean).join('').toUpperCase();
        if (initials) {
            document.getElementById('profileAvatar').textContent = initials;
        }

        // Sync profile drawer text with latest data
        const drawerName = document.getElementById('drawerUserName');
        const drawerEmail = document.getElementById('drawerUserEmail');
        const drawerPhone = document.getElementById('drawerUserPhone');
        if (drawerName) drawerName.textContent = fullName;
        if (drawerEmail) drawerEmail.textContent = user.Email || '';
        if (drawerPhone) drawerPhone.textContent = user.Phone_No || 'No phone number';
    }

    async function loadProfileData() {
        try {
            const res = await fetch('../php/profile.php');
            if (!res.ok) {
                document.getElementById('profileDisplayMeta').textContent = 'Sign in to load account details';
                return;
            }
            const user = await res.json();
            if (!user) return;
            savedUser = user;
            applyUserToUI(user);
        } catch (err) {
            console.error('Could not load profile:', err);
            document.getElementById('profileDisplayMeta').textContent = 'Unable to load account details';
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearStatus();

        const payload = {
            first_name: document.getElementById('firstName').value.trim(),
            last_name: document.getElementById('lastName').value.trim(),
            username: document.getElementById('username').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            email: document.getElementById('email').value.trim(),
            gender: document.getElementById('gender').value,
            dob: document.getElementById('dob').value,
            address: document.getElementById('address').value.trim()
        };

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
            const res = await fetch('../php/update_profile.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await res.json();

            if (!res.ok || !result.success) {
                setStatus(result.message || 'Failed to save changes.', 'error');
                return;
            }

            savedUser = result.user;
            applyUserToUI(result.user);
            setStatus('Profile changes saved.', 'success');
        } catch (err) {
            console.error('Save error:', err);
            setStatus('Network error while saving profile.', 'error');
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Changes';
        }
    });

    loadProfileData();
})();