// Supabase Configuration
const SUPABASE_URL = 'https://edsvkvirkmdhwthypwhj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVkc3Zrdmlya21kaHd0aHlwd2hqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1MzE0MTYsImV4cCI6MjA4MTEwNzQxNn0.sAVKr7ucUGXnSN_zXo3SRvmmeR8Y0a5xWWHVhAWrkm0';

// Initialize Supabase client
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Current user data
let currentUser = null;
let currentProfile = null;
let currentClan = null;
let clanMembers = [];
let memberCounter = 0;

// Data definitions
const tests = [
    { id: 'freefire', name: 'Free Fire Skill Test', questions: 20 }
];
const videos = [
    { title: 'BGMI Pro Tips', game: 'BGMI' },
    { title: 'Valorant Aim Training', game: 'Valorant' }
];


function handleAuthNavClick() {
    if (currentUser) {
        showPage('dashboard');
    } else {
        showPage('login');
    }
}

function updateNavButton() {
    const authBtn = document.getElementById('authNavBtn');
    if (currentUser) {
        authBtn.textContent = 'Dashboard';
        authBtn.onclick = () => showPage('dashboard');
    } else {
        authBtn.textContent = 'Login';
        authBtn.onclick = () => showPage('login');
    }
}

function updateHomePage() {
    const loginLinks = document.getElementById('homeLoginLinks');
    const dashboardActions = document.getElementById('homeDashboardActions');
    const createAccountBtn = document.getElementById('createAccountBtn');
    const loginBtn = document.getElementById('loginBtn');

    if (currentUser) {
        // User is logged in
        if (loginLinks) loginLinks.style.display = 'none';
        if (dashboardActions) dashboardActions.style.display = 'flex';
        if (createAccountBtn) createAccountBtn.style.display = 'none';
        if (loginBtn) loginBtn.style.display = 'none';
    } else {
        // User is not logged in
        if (loginLinks) loginLinks.style.display = 'flex';
        if (dashboardActions) dashboardActions.style.display = 'none';
        if (createAccountBtn) createAccountBtn.style.display = 'inline-block';
        if (loginBtn) loginBtn.style.display = 'inline-block';
    }
}

// Alert Management
function showAlert(elementId, message, type = 'error') {
    const alertElement = document.getElementById(elementId);
    alertElement.textContent = message;
    alertElement.className = `alert alert-${type}`;
    alertElement.style.display = 'block';

    setTimeout(() => {
        alertElement.style.display = 'none';
    }, 5000);
}

function showLoading(elementId, show = true) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = show ? 'block' : 'none';
    }
}

// Password Strength Checker
function checkPasswordStrength(password) {
    let strength = 0;
    const rules = {
        length: password.length >= 8,
        lower: /[a-z]/.test(password),
        upper: /[A-Z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[!@#$%^&*]/.test(password)
    };

    // Calculate strength
    if (rules.length) strength++;
    if (rules.lower) strength++;
    if (rules.upper) strength++;
    if (rules.number) strength++;
    if (rules.special) strength++;

    return { strength, rules };
}

function updatePasswordStrength(password, isNew = false) {
    const { strength, rules } = checkPasswordStrength(password);

    const strengthBar = document.getElementById(isNew ? 'newPasswordStrength' : 'passwordStrength');
    const rulesContainer = document.getElementById(isNew ? 'newPasswordRules' : 'passwordRules');

    if (strengthBar) {
        strengthBar.className = `password-strength strength-${strength}`;
    }

    if (rulesContainer) {
        const ruleIds = ['Length', 'Lower', 'Upper', 'Number', 'Special'];
        ruleIds.forEach(rule => {
            const ruleElement = document.getElementById(isNew ? `newRule${rule}` : `rule${rule}`);
            if (ruleElement) {
                const ruleKey = rule.toLowerCase();
                ruleElement.className = rules[ruleKey] ? 'rule-met' : 'rule-not-met';
            }
        });
    }

    return strength;
}

// Authentication Functions
async function checkAuth() {
    try {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) {
            currentUser = session.user;
            await loadUserProfile();
            await loadUserClan();
            updateNavButton();
            updateHomePage();
            return true;
        }
    } catch (error) {
        console.error('Auth check error:', error);
    }
    return false;
}

async function loadUserProfile() {
    try {
        if (!currentUser) return;

        let { data: profile, error } = await supabaseClient
            .from('user_profiles')
            .select('*')
            .eq('id', currentUser.id)
            .single();

        // If profile not found (old account), create it
        if (error && (error.code === 'PGRST116' || error.message.includes('0 rows'))) {
            console.log('Profile missing (old account?), creating one...');
            const { data: newProfile, error: createError } = await supabaseClient
                .from('user_profiles')
                .insert([{
                    id: currentUser.id,
                    username: currentUser.user_metadata.full_name || currentUser.email.split('@')[0],
                    email: currentUser.email,
                    total_score: 0
                }])
                .select()
                .single();

            if (createError) {
                console.error('Failed to auto-create profile:', createError);
                return;
            }
            profile = newProfile;
            error = null;
        }

        if (error) {
            console.error('Profile load error:', error);
            return;
        }

        currentProfile = profile;
        console.log('Profile loaded:', currentProfile);
    } catch (error) {
        console.error('Profile load error:', error);
    }
}


// Load and display dashboard data
function loadDashboard() {
    if (!currentUser || !currentProfile) {
        console.log('No user or profile loaded for dashboard');
        return;
    }

    // Update welcome message with username
    const welcomeMsg = document.getElementById('welcomeMessage');
    if (welcomeMsg) {
        const displayName = currentProfile.username || currentUser.email.split('@')[0];
        welcomeMsg.textContent = `Welcome, ${displayName}!`;
    }

    // Update stats
    document.getElementById('videosWatchedStat').textContent = currentProfile.videos_watched || 0;
    document.getElementById('testsCompletedStat').textContent = currentProfile.tests_completed || 0;
    document.getElementById('certificatesEarnedStat').textContent = currentProfile.certificates_earned || 0;
    document.getElementById('totalScoreStat').textContent = currentProfile.total_score || 0;

    console.log('Dashboard loaded for:', displayName);
}


// Create user profile after email verification
async function createUserProfileAfterVerification() {
    try {
        if (!currentUser) return;

        const username = currentUser.email.split('@')[0];
        const fullName = currentUser.user_metadata?.full_name || username;

        // Check if profile already exists
        const { data: existingProfile } = await supabaseClient
            .from('user_profiles')
            .select('*')
            .eq('email', currentUser.email)
            .single();

        if (existingProfile) {
            currentProfile = existingProfile;
            return;
        }

        // Create profile using RPC function
        const { data, error } = await supabaseClient.rpc('create_user_profile', {
            p_user_id: currentUser.id,
            p_username: username,
            p_email: currentUser.email,
            p_full_name: fullName
        });

        if (error) {
            console.error('RPC error:', error);

            // Fallback: Try direct insert
            const { data: newProfile, error: insertError } = await supabaseClient
                .from('user_profiles')
                .insert([{
                    id: currentUser.id,
                    // ggu_id is handled by database trigger
                    username: username,
                    full_name: fullName,
                    email: currentUser.email,
                    rank: 'Bronze',
                    total_score: 0,
                    videos_watched: 0,
                    tests_completed: 0,
                    certificates_earned: 0
                }])
                .select()
                .single();

            if (insertError) {
                console.error('Fallback insert error:', insertError);
                return;
            }

            currentProfile = newProfile;
        } else {
            // Load the created profile
            await loadUserProfile();
        }
    } catch (error) {
        console.error('Create profile error:', error);
    }
}

// Profile Edit Functions
function openProfileEdit() {
    if (!currentUser || !currentProfile) {
        alert('Please login to edit your profile!');
        return;
    }

    // Fill form with current data
    document.getElementById('editUsername').value = currentProfile.username || '';
    document.getElementById('editEmail').value = currentProfile.email || currentUser.email;
    document.getElementById('editFullName').value = currentProfile.full_name || '';

    // Clear password fields
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmNewPassword').value = '';

    // Reset password strength
    document.getElementById('newPasswordStrength').className = 'password-strength strength-0';

    // Reset password rules
    const ruleIds = ['Length', 'Lower', 'Upper', 'Number', 'Special'];
    ruleIds.forEach(rule => {
        const ruleElement = document.getElementById(`newRule${rule}`);
        if (ruleElement) {
            ruleElement.className = 'rule-not-met';
        }
    });

    // Show modal
    document.getElementById('profileModal').style.display = 'flex';
}

function closeProfileModal() {
    document.getElementById('profileModal').style.display = 'none';
    document.getElementById('profileAlert').style.display = 'none';
}

// Forgot Password Functions
function forgotPassword() {
    document.getElementById('forgotPasswordModal').style.display = 'flex';
    document.getElementById('forgotPasswordIdentifier').value = '';
    document.getElementById('forgotPasswordAlert').style.display = 'none';
}

function closeForgotPasswordModal() {
    document.getElementById('forgotPasswordModal').style.display = 'none';
}

// Profile Edit Handler
document.getElementById('profileForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const username = document.getElementById('editUsername').value;
    const fullName = document.getElementById('editFullName').value;
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;

    // Validate username
    if (!username || username.length < 3 || username.length > 20) {
        showAlert('profileAlert', 'Username must be 3-20 characters', 'error');
        return;
    }

    // Check if username is being changed
    if (username !== currentProfile.username) {
        // Check if user has changed username before and if cooldown period has passed
        if (currentProfile.last_username_change) {
            const lastChange = new Date(currentProfile.last_username_change);
            const now = new Date();
            const daysSinceLastChange = Math.floor((now - lastChange) / (1000 * 60 * 60 * 24));
            const daysUntilNextChange = 30 - daysSinceLastChange;

            if (daysSinceLastChange < 30) {
                showAlert('profileAlert',
                    `You can only change your username once per month. Please wait ${daysUntilNextChange} more day(s).`,
                    'error');
                return;
            }
        }

        // Check if username is already taken
        try {
            const { data: existingUser } = await supabaseClient
                .from('user_profiles')
                .select('username')
                .eq('username', username)
                .neq('id', currentUser.id)
                .single();

            if (existingUser) {
                showAlert('profileAlert', 'Username already taken', 'error');
                return;
            }
        } catch (error) {
            console.error('Check username error:', error);
        }
    }

    // Handle password change if provided
    if (newPassword || confirmNewPassword || currentPassword) {
        // All password fields must be filled for password change
        if (!currentPassword || !newPassword || !confirmNewPassword) {
            showAlert('profileAlert', 'Please fill all password fields to change password', 'error');
            return;
        }

        // Validate new password
        const passwordStrength = updatePasswordStrength(newPassword, true);
        if (passwordStrength < 3) {
            showAlert('profileAlert', 'Password is too weak. Please use a stronger password.', 'error');
            return;
        }

        if (newPassword !== confirmNewPassword) {
            showAlert('profileAlert', 'New passwords do not match', 'error');
            return;
        }

        // Re-authenticate user before password change
        try {
            const { error: reauthError } = await supabaseClient.auth.signInWithPassword({
                email: currentUser.email,
                password: currentPassword
            });

            if (reauthError) {
                showAlert('profileAlert', 'Current password is incorrect', 'error');
                return;
            }
        } catch (error) {
            showAlert('profileAlert', 'Error verifying current password', 'error');
            return;
        }
    }

    showLoading('profileLoading', true);

    try {
        // Update profile in database
        const updates = {
            username: username,
            full_name: fullName || null
        };

        // If username is being changed, update the last_username_change timestamp
        if (username !== currentProfile.username) {
            updates.last_username_change = new Date().toISOString();
        }

        const { data: updatedProfile, error: profileError } = await supabaseClient
            .from('user_profiles')
            .update(updates)
            .eq('id', currentUser.id)
            .select()
            .single();

        if (profileError) throw profileError;

        currentProfile = updatedProfile;

        // Update password if provided
        if (newPassword) {
            const { error: passwordError } = await supabaseClient.auth.updateUser({
                password: newPassword
            });

            if (passwordError) throw passwordError;

            // Send email notification about password change
            await supabaseClient.auth.resetPasswordForEmail(currentUser.email, {
                redirectTo: window.location.origin,
            });

            showAlert('profileAlert', 'Password changed successfully! A notification has been sent to your email.', 'success');
        } else {
            showAlert('profileAlert', 'Profile updated successfully!', 'success');
        }

        // Close modal after delay and redirect to dashboard
        setTimeout(() => {
            closeProfileModal();
            showPage('dashboard');
        }, 1500);

    } catch (error) {
        console.error('Update profile error:', error);
        showAlert('profileAlert', 'Error updating profile: ' + error.message, 'error');
    } finally {
        showLoading('profileLoading', false);
    }
});

// Forgot Password Handler
document.getElementById('forgotPasswordForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const identifier = document.getElementById('forgotPasswordIdentifier').value;

    if (!identifier) {
        showAlert('forgotPasswordAlert', 'Please enter your GGU ID or email', 'error');
        return;
    }

    showLoading('forgotPasswordLoading', true);

    try {
        let email = identifier;

        // Check if identifier is a GGU ID (starts with 'ggu')
        if (identifier.toLowerCase().startsWith('ggu')) {
            // Look up email by GGU ID
            const { data: profile, error: profileError } = await supabaseClient
                .from('user_profiles')
                .select('email')
                .eq('ggu_id', identifier.toLowerCase())
                .single();

            if (profileError || !profile) {
                showAlert('forgotPasswordAlert', 'No account found with this GGU ID', 'error');
                showLoading('forgotPasswordLoading', false);
                return;
            }

            email = profile.email;
        }

        // Send password reset email
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '?action=reset-password',
        });

        if (error) throw error;

        // Show success
        showAlert('forgotPasswordAlert', 'Password reset link sent! Check your email to reset your password.', 'success');

        // Clear form
        document.getElementById('forgotPasswordIdentifier').value = '';

        // Close modal after delay
        setTimeout(() => {
            closeForgotPasswordModal();
            showPage('login');
        }, 3000);

    } catch (error) {
        console.error('Forgot password error:', error);
        showAlert('forgotPasswordAlert', 'Error sending reset link: ' + error.message, 'error');
    } finally {
        showLoading('forgotPasswordLoading', false);
    }
});

// Social Login Functions
async function signInWithGoogle() {
    try {
        showLoading('loginLoading', true);

        const { data, error } = await supabaseClient.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin
            }
        });

        if (error) {
            console.error('Google OAuth error:', error);
            showAlert('loginAlert', 'Failed to sign in with Google: ' + error.message, 'error');
        }

    } catch (error) {
        console.error('Google sign in error:', error);
        showAlert('loginAlert', 'An error occurred during Google sign in', 'error');
    } finally {
        showLoading('loginLoading', false);
    }
}

async function signInWithFacebook() {
    try {
        showLoading('loginLoading', true);

        const { data, error } = await supabaseClient.auth.signInWithOAuth({
            provider: 'facebook',
            options: {
                redirectTo: window.location.origin,
                scopes: 'email,public_profile'
            }
        });

        if (error) {
            console.error('Facebook OAuth error:', error);
            showAlert('loginAlert', 'Failed to sign in with Facebook: ' + error.message, 'error');
        }

    } catch (error) {
        console.error('Facebook sign in error:', error);
        showAlert('loginAlert', 'An error occurred during Facebook sign in', 'error');
    } finally {
        showLoading('loginLoading', false);
    }
}

// Login Handler - Now accepts GGU ID or Email
document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const identifier = document.getElementById('loginIdentifier').value;
    const password = document.getElementById('loginPassword').value;

    if (!identifier || !password) {
        showAlert('loginAlert', 'Please enter both GGU ID/email and password', 'error');
        return;
    }

    showLoading('loginLoading', true);

    try {
        let email = identifier;

        // Check if identifier is a GGU ID (starts with 'ggu')
        if (identifier.toLowerCase().startsWith('ggu')) {
            // Look up email by GGU ID
            const { data: profile, error: profileError } = await supabaseClient
                .from('user_profiles')
                .select('email')
                .eq('ggu_id', identifier.toLowerCase())
                .single();

            if (profileError || !profile) {
                showAlert('loginAlert', 'Invalid GGU ID or password', 'error');
                showLoading('loginLoading', false);
                return;
            }

            email = profile.email;
        }

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            if (error.message.includes('Invalid login credentials')) {
                showAlert('loginAlert', 'Invalid GGU ID/email or password', 'error');
            } else if (error.message.includes('Email not confirmed')) {
                // Auto-resend verification email and inform the user
                await supabaseClient.auth.resend({ type: 'signup', email: email });
                showAlert('loginAlert', 'Email not confirmed. A verification link has been sent to your inbox.', 'warning');
            } else {
                showAlert('loginAlert', error.message, 'error');
            }
            showLoading('loginLoading', false);
            return;
        }

        currentUser = data.user;
        await loadUserProfile();
        await loadUserClan();

        // Clear form fields
        document.getElementById('loginIdentifier').value = '';
        document.getElementById('loginPassword').value = '';

        showAlert('loginAlert', 'Login successful! Welcome to GGU', 'success');
        setTimeout(() => { showPage('dashboard'); }, 1000);
    } catch (error) {
        console.error('Login error:', error);
        showAlert('loginAlert', 'Login failed. Please try again.', 'error');
    } finally {
        showLoading('loginLoading', false);
    }
});

// Register Handler with Password Strength Validation
document.getElementById('registerForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;

    // Validation
    if (!username || !email || !password || !confirmPassword) {
        showAlert('registerAlert', 'Please fill in all fields', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showAlert('registerAlert', 'Passwords do not match', 'error');
        return;
    }

    // Check password strength
    const passwordStrength = updatePasswordStrength(password);
    if (passwordStrength < 3) {
        showAlert('registerAlert', 'Password is too weak. Please use a stronger password.', 'error');
        return;
    }

    if (username.length < 3 || username.length > 20) {
        showAlert('registerAlert', 'Username must be 3-20 characters', 'error');
        return;
    }

    showLoading('registerLoading', true);

    try {
        // Check if username already exists
        const { data: existingUsername } = await supabaseClient
            .from('user_profiles')
            .select('username')
            .eq('username', username)
            .single();

        if (existingUsername) {
            showAlert('registerAlert', 'Username already taken', 'error');
            showLoading('registerLoading', false);
            return;
        }

        // Sign up user
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: username,
                    username: username
                }
            }
        });

        if (error) {
            showAlert('registerAlert', error.message, 'error');
            showLoading('registerLoading', false);
            return;
        }

        // Show verification message
        showPage('verifyEmail');

    } catch (error) {
        console.error('Register error:', error);
        showAlert('registerAlert', 'Registration failed. Please try again.', 'error');
    } finally {
        showLoading('registerLoading', false);
    }
});


// Placeholder functions for truncated content
function loadVideos() {
    const videosGrid = document.getElementById('videosGrid');
    videosGrid.innerHTML = `
        <div class="video-card">
            <div class="video-thumbnail">
                <i class="fas fa-play play-icon"></i>
            </div>
            <div class="video-content">
                <h4>BGMI Pro Tips: Rotation Guide</h4>
                <div class="video-meta">
                    <span>10 mins</span>
                    <span class="game-tag">BGMI</span>
                </div>
            </div>
        </div>
        <div class="video-card">
            <div class="video-thumbnail">
                <i class="fas fa-play play-icon"></i>
            </div>
            <div class="video-content">
                <h4>Valorant Aim Training</h4>
                <div class="video-meta">
                    <span>15 mins</span>
                    <span class="game-tag">Valorant</span>
                </div>
            </div>
        </div>
    `;
}

const freeFireQuestions = [
    {
        id: 1,
        question: "Which character combination is best for aggressive rush gameplay?",
        options: ["Maxim + Kapella", "Alok + Jota", "K + Miguel", "Ford + Olivia"],
        answer: 1
    },
    {
        id: 2,
        question: "Which shotgun requires the most precise timing due to its two-bullet capacity?",
        options: ["M1014", "SPAS12", "MAG-7", "M1887"],
        answer: 3
    },
    {
        id: 3,
        question: "What is the main weakness of the AK rifle?",
        options: ["Low damage", "High recoil", "Low magazine size", "Slow reload speed"],
        answer: 1
    },
    {
        id: 4,
        question: "Which character ability increases damage when HP is low?",
        options: ["Hayato", "Jota", "K", "Andrew"],
        answer: 0
    },
    {
        id: 5,
        question: "Which attachment reduces vertical recoil the most?",
        options: ["Magazine", "Scope", "Foregrip", "Muzzle"],
        answer: 2
    },
    {
        id: 6,
        question: "Which pet marks enemies after being shot?",
        options: ["Falco", "Dreki", "Ottero", "Rockie"],
        answer: 1
    },
    {
        id: 7,
        question: "In Clash Squad Ranked, how many rounds are needed to win the match?",
        options: ["5", "6", "7", "8"],
        answer: 2
    },
    {
        id: 8,
        question: "Which sniper rifle has the fastest reload speed?",
        options: ["AWM", "Kar98k", "M82B", "VSS"],
        answer: 3
    },
    {
        id: 9,
        question: "What happens if you shoot an enemy through a Gloo Wall?",
        options: ["Full damage", "Half damage", "No damage", "Random damage"],
        answer: 2
    },
    {
        id: 10,
        question: "Which map has the most open terrain and long-range fights?",
        options: ["Bermuda", "Alpine", "Kalahari", "Purgatory"],
        answer: 2
    },
    {
        id: 11,
        question: "Which character reduces damage taken from armor break?",
        options: ["Andrew", "Ford", "Leon", "Wukong"],
        answer: 0
    },
    {
        id: 12,
        question: "What is the maximum level of helmet available in Free Fire?",
        options: ["Level 2", "Level 3", "Level 4", "Level 5"],
        answer: 1
    },
    {
        id: 13,
        question: "Which weapon can destroy Gloo Walls faster?",
        options: ["SMGs", "Shotguns", "Pistols", "Melee weapons"],
        answer: 1
    },
    {
        id: 14,
        question: "Which character can detect enemies hiding in bushes or prone?",
        options: ["Moco", "Shirou", "Rafael", "Laura"],
        answer: 0
    },
    {
        id: 15,
        question: "Which gun uses special sniper ammo and can penetrate vehicles?",
        options: ["AWM", "Kar98k", "M82B", "SKS"],
        answer: 2
    },
    {
        id: 16,
        question: "Which pet ability reduces skill cooldown time?",
        options: ["Dreki", "Rockie", "Falco", "Ottero"],
        answer: 1
    },
    {
        id: 17,
        question: "What is the maximum number of Gloo Walls a player can carry?",
        options: ["2", "3", "4", "5"],
        answer: 2
    },
    {
        id: 18,
        question: "Which character heals HP after killing enemies?",
        options: ["Kapella", "Jota", "Miguel", "Leon"],
        answer: 1
    },
    {
        id: 19,
        question: "Which SMG is best for close-range headshots?",
        options: ["MP5", "Vector", "Thompson", "UMP"],
        answer: 1
    },
    {
        id: 20,
        question: "Which factor affects bullet spread the MOST while firing?",
        options: ["Character skin", "Movement speed", "Weapon level", "Backpack size"],
        answer: 1
    }
];

let currentTest = null;
let userAnswers = {};
window.showCertificateModal = async function (certData = null) {
    if (!currentUser) return;

    const cert = certData || window.currentCertificate;
    if (!cert) {
        alert('No certificate data available. Please complete a test first.');
        return;
    }

    // Update template values
    const certStudentName = document.getElementById('certStudentName');
    const certPlayerId = document.getElementById('certPlayerId');
    const certTestName = document.getElementById('certTestName');
    const certScore = document.getElementById('certScore');
    const certDate = document.getElementById('certDate');
    const certId = document.getElementById('certId');
    const certVerifyLink = document.getElementById('certVerifyLink');

    const issueDate = new Date(cert.issue_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    if (certStudentName) certStudentName.innerText = cert.player_name;
    if (certPlayerId) certPlayerId.innerText = cert.ff_player_id || 'N/A';
    if (certTestName) certTestName.innerText = cert.test_name;

    // Format score as "20/20 – 100%"
    const scoreText = `${cert.score}/${cert.total_questions} – ${cert.percentage}%`;
    if (certScore) certScore.innerText = scoreText;

    if (certDate) certDate.innerText = issueDate;
    if (certId) certId.innerText = cert.cert_id;

    // Update verification link
    if (certVerifyLink) {
        const verifyUrl = `https://gguofficial.com/verify?certId=${cert.cert_id}`;
        certVerifyLink.innerText = verifyUrl;
        certVerifyLink.href = verifyUrl;
    }

    // Show modal
    const modal = document.getElementById('certificateModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function loadTests() {
    const testsGrid = document.getElementById('testsGrid');
    testsGrid.innerHTML = `
        <div class="test-card">
            <div class="test-content">
                <h4>Free Fire Skill Test</h4>
                <div class="test-meta">
                    <span class="status-badge status-pending">Mastery</span>
                </div>
                <p class="text-secondary mb-3">Test your knowledge of characters, weapons, and mechanics in Free Fire.</p>
                <button class="btn btn-primary" onclick="openTest('freefire')">Start Test</button>
            </div>
        </div>
        <div class="test-card">
            <div class="test-content">
                <h4>Aim Precision Test</h4>
                 <div class="test-meta">
                    <span class="status-badge status-completed">Completed</span>
                </div>
                <button class="btn btn-secondary" onclick="alert('You already completed this test!')" disabled>View Results</button>
            </div>
        </div>
    `;
}

// Test Functions
const protectedPages = ['videos', 'tests', 'clan', 'certificates'];

function showPage(pageId) {
    console.log('Navigating to:', pageId, 'User:', currentUser); // Debug Log

    // Access Control
    if (protectedPages.includes(pageId) && !currentUser) {
        console.log('Access denied for:', pageId); // Debug Log
        showAlert('loginAlert', 'Please login to access ' + pageId.replace('-', ' '), 'warning');
        showPage('login');
        return;
    }

    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show selected page
    const pageElement = document.getElementById(pageId);
    if (pageElement) {
        pageElement.classList.add('active');
    } else {
        console.error(`Page element with ID '${pageId}' not found`);
        return;
    }

    // Update Nav
    document.querySelectorAll('.nav-links li').forEach(li => {
        li.classList.remove('active');
    });

    // Find active link safely
    const activeLink = document.querySelector(`.nav-links a[onclick="showPage('${pageId}')"]`);
    if (activeLink) {
        activeLink.parentElement.classList.add('active');
    }

    // Load page specific data
    if (pageId === 'videos') loadVideos();
    if (pageId === 'tests') loadTests(); // This will regenerate the buttons
    if (pageId === 'clan') loadClanData();
    if (pageId === 'certificates') loadCertificates();
    if (pageId === 'leaderboard') loadLeaderboard();
    if (pageId === 'adminDashboard') loadAdminStats();

    // Smooth scroll to top
    window.scrollTo(0, 0);
}

// Fixed Open Test Function
// Removed legacy test modal logic (using activeTestPage instead)

function renderQuestions() {
    const container = document.getElementById('testBody');
    if (!currentTest) return;

    let html = '';
    currentTest.forEach((q, index) => {
        html += `
            <div class="question-box">
                <p class="question-text">${index + 1}. ${q.question}</p>
                <div class="options-grid">
        `;

        q.options.forEach((opt, optIndex) => {
            const isChecked = userAnswers[q.id] === optIndex ? 'checked' : '';
            html += `
                <label class="option-label">
                    <input type="radio" name="question_${q.id}" class="option-input" 
                           onchange="selectOption(${q.id}, ${optIndex})" ${isChecked}>
                    <span class="option-text">${opt}</span>
                </label>
            `;
        });

        html += `
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function selectOption(questionId, optionIndex) {
    userAnswers[questionId] = optionIndex;
}

async function submitTest() {
    if (!currentTest) return;

    // Calculate score
    let score = 0;
    let total = currentTest.length;

    // Check if all answered
    if (Object.keys(userAnswers).length < total) {
        alert(`Please answer all ${total} questions before submitting.`);
        return;
    }

    currentTest.forEach(q => {
        if (userAnswers[q.id] === q.answer) {
            score++;
        }
    });

    const percentage = Math.round((score / total) * 100);

    // Store score for certificate check
    window.lastTestScore = percentage;
    window.lastTestDetails = {
        score: score,
        total: total,
        percentage: percentage,
        testName: 'Free Fire Hard Level Test'
    };

    // Show results
    showPage('tests');

    document.getElementById('scorePercentage').innerText = `${percentage}%`;
    document.getElementById('scoreText').innerText = `You scored ${score}/${total}`;

    const messageEl = document.getElementById('scoreMessage');
    const claimBtn = document.getElementById('claimCertificateBtn');

    // 60% pass threshold for hard level (12/20 questions)
    if (percentage >= 60) {
        messageEl.innerText = "Outstanding! You passed the Hard Level test and earned a GGU Certificate!";
        messageEl.style.color = "#00d9ff";
        if (claimBtn) claimBtn.style.display = 'inline-block';

        // Auto-generate and save certificate
        await generateCertificate(score, total, percentage);
    } else {
        messageEl.innerText = `You need 60% to pass (${Math.ceil(total * 0.6)}/${total} correct). Keep practicing!`;
        messageEl.style.color = "#f44336";
        if (claimBtn) claimBtn.style.display = 'none';
    }

    document.getElementById('testResultModal').style.display = 'flex';
}

// Generate unique certificate ID
function generateCertificateId() {
    const year = new Date().getFullYear();
    const random = Math.floor(1000 + Math.random() * 9000);
    return `GGU-CERT-${year}-${random}`;
}

// Generate and save certificate to Supabase
async function generateCertificate(score, total, percentage) {
    if (!currentUser || !currentProfile) {
        console.error('User not logged in');
        return;
    }

    try {
        const certId = generateCertificateId();
        const verificationUrl = `${window.location.origin}/verify.html?id=${certId}`;

        // Get FF Player ID from profile or prompt
        const ffPlayerId = currentProfile.ff_player_id || prompt('Enter your Free Fire Player ID:') || 'N/A';

        // Save certificate to Supabase
        const { data, error } = await supabaseClient
            .from('certificates')
            .insert([{
                cert_id: certId,
                user_id: currentUser.id,
                player_name: currentProfile.username || currentUser.email.split('@')[0],
                ff_player_id: ffPlayerId,
                test_name: 'Free Fire Hard Level Test',
                score: score,
                total_questions: total,
                percentage: percentage,
                verification_url: verificationUrl,
                is_valid: true
            }])
            .select()
            .single();

        if (error) {
            console.error('Certificate save error:', error);
            return;
        }

        // Store certificate data for modal
        window.currentCertificate = data;
        console.log('Certificate generated:', certId);

    } catch (err) {
        console.error('Certificate generation error:', err);
    }
}

// Certificate Logic


window.downloadCertificate = function () {
    window.print();
}

function closeResultModal() {
    document.getElementById('testResultModal').style.display = 'none';
}

// ----------------------
// Clan System Logic
// ----------------------

let userClan = null;

async function loadUserClan() {
    if (!currentUser) return;

    // Check if user is in a clan
    const { data, error } = await supabaseClient
        .from('clan_members')
        .select(`
            *,
            clans:clan_id (*)
        `)
        .eq('user_id', currentUser.id)
        .single();

    if (data) {
        userClan = data.clans;
        // Also Load Role
        userClan.myRole = data.role;
        updateClanUI(true);
    } else {
        userClan = null;
        updateClanUI(false);
    }
}

function updateClanUI(hasClan) {
    const noClanView = document.getElementById('noClanView');
    const myClanView = document.getElementById('myClanView');

    // Safety check - these elements only exist on the clan page
    if (!noClanView || !myClanView) {
        return; // Not on clan page, skip UI update
    }

    if (hasClan && userClan) {
        noClanView.style.display = 'none';
        myClanView.style.display = 'block';

        document.getElementById('clanNameDisplay').innerText = userClan.name;
        document.getElementById('clanTagDisplay').innerText = `[${userClan.tag}]`;
        document.getElementById('clanDescDisplay').innerText = userClan.description || 'No description.';
        document.getElementById('clanScoreDisplay').innerText = userClan.total_score || 0;

        loadClanMembers(userClan.id);
    } else {
        noClanView.style.display = 'block';
        myClanView.style.display = 'none';
    }
}

async function loadClanMembers(clanId) {
    const { data: members, error } = await supabaseClient
        .from('clan_members')
        .select(`
            role,
            user_profiles:user_id (username, total_score)
        `)
        .eq('clan_id', clanId);

    if (members) {
        const tbody = document.getElementById('clanMembersTable');
        tbody.innerHTML = '';
        members.forEach(m => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${m.user_profiles.username}</td>
                <td style="text-transform: capitalize;">${m.role}</td>
                <td>${m.user_profiles.total_score}</td>
            `;
            tbody.appendChild(tr);
        });
    }
}

// Modal Functions
window.showCreateClanModal = () => document.getElementById('createClanModal').style.display = 'block';
window.showJoinClanModal = () => {
    document.getElementById('joinClanModal').style.display = 'block';
    searchClans(); // Load initial list
};

window.handleCreateClan = async function (e) {
    e.preventDefault();
    const name = document.getElementById('newClanName').value;
    const tag = document.getElementById('newClanTag').value.toUpperCase();
    const desc = document.getElementById('newClanDesc').value;

    try {
        // 1. Create Clan
        const { data: clan, error: clanError } = await supabaseClient
            .from('clans')
            .insert([{
                name,
                tag,
                description: desc,
                leader_id: currentUser.id
            }])
            .select()
            .single();

        if (clanError) throw clanError;

        // 2. Add Leader as Member
        const { error: memberError } = await supabaseClient
            .from('clan_members')
            .insert([{
                clan_id: clan.id,
                user_id: currentUser.id,
                role: 'leader'
            }]);

        if (memberError) throw memberError;

        closeModal('createClanModal');
        alert('Clan Created Successfully!');
        await loadUserClan();

    } catch (err) {
        alert('Error creating clan: ' + err.message);
    }
}

window.searchClans = async function () {
    const query = document.getElementById('searchClanInput').value;

    let dbQuery = supabaseClient.from('clans').select('*').limit(10);

    if (query) {
        dbQuery = dbQuery.ilike('name', `%${query}%`);
    }

    const { data: clans, error } = await dbQuery;

    const container = document.getElementById('clanSearchResults');
    container.innerHTML = '';

    if (clans) {
        clans.forEach(c => {
            const div = document.createElement('div');
            div.className = 'clan-list-item';
            div.innerHTML = `
                <div style="flex:1;">
                    <strong>[${c.tag}] ${c.name}</strong>
                    <p class="text-small text-muted">${c.description || ''}</p>
                </div>
                <button class="btn btn-sm btn-outline-primary" onclick="joinClan('${c.id}')">Join</button>
            `;
            container.appendChild(div);
        });
    }
}

window.joinClan = async function (clanId) {
    if (!confirm('Join this clan?')) return;

    try {
        const { error } = await supabaseClient
            .from('clan_members')
            .insert([{
                clan_id: clanId,
                user_id: currentUser.id
            }]);

        if (error) throw error;

        closeModal('joinClanModal');
        alert('Joined Clan!');
        await loadUserClan();

    } catch (err) {
        alert('Error joining: ' + err.message);
    }
}

window.leaveClan = async function () {
    if (!confirm('Are you sure you want to leave your clan?')) return;

    try {
        const { error } = await supabaseClient
            .from('clan_members')
            .delete()
            .eq('user_id', currentUser.id);

        if (error) throw error;

        userClan = null;
        updateClanUI(false);

    } catch (err) {
        alert('Error leaving: ' + err.message);
    }
}

async function loadClanData() {
    await loadUserClan();
}

// Fixed Open Test Function
window.openTest = function (testId) {
    if (!currentUser) {
        showAlert('loginAlert', 'Please login to take skill tests', 'warning');
        showPage('login');
        return;
    }

    if (testId === 'freefire') {
        currentTest = freeFireQuestions;
        document.getElementById('testTitle').innerText = "Free Fire Skill Test";
    } else {
        return;
    }

    userAnswers = {};
    renderQuestions();
    showPage('activeTestPage'); // Navigate to full page instead of modal
}

function closeTestPage() {
    if (confirm('Are you sure you want to exit? Your progress will be lost.')) {
        showPage('tests');
    }
}

// ... renderQuestions ...

async function loadCertificates() {
    const certGrid = document.getElementById('certificatesGrid');

    if (!currentUser) {
        certGrid.innerHTML = '<p class="text-secondary text-center">Please login to view your certificates.</p>';
        return;
    }

    certGrid.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>Loading your certificates...</p></div>';

    try {
        const { data: certs, error } = await supabaseClient
            .from('certificates')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        certGrid.innerHTML = '';

        if (certs && certs.length > 0) {
            certs.forEach(cert => {
                const card = document.createElement('div');
                card.className = 'video-card';
                card.innerHTML = `
                   <div class="video-thumbnail" style="background: linear-gradient(45deg, #FFD700, #DAA520); display:flex; align-items:center; justify-content:center;">
                       <i class="fas fa-award fa-4x text-white"></i>
                   </div>
                   <div class="video-info">
                       <h3>${cert.test_name}</h3>
                       <p class="text-secondary">Passed: ${cert.percentage}%</p>
                       <p class="text-small text-muted">Issued: ${new Date(cert.issue_date).toLocaleDateString()}</p>
                       <button class="btn btn-primary btn-sm mt-2 view-cert-btn">View Certificate</button>
                   </div>
                `;

                // Add event listener
                const btn = card.querySelector('.view-cert-btn');
                if (btn) btn.onclick = () => showCertificateModal(cert);

                certGrid.appendChild(card);
            });
        } else {
            certGrid.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px; width: 100%;">
                    <i class="fas fa-certificate fa-3x text-secondary mb-3"></i>
                    <h3>No Certificates Yet</h3>
                    <p class="text-secondary">Complete the Free Fire Skill Test with 60% or higher to earn one!</p>
                    <button class="btn btn-primary mt-3" onclick="showPage('tests')">Go to Tests</button>
                </div>
            `;
        }

    } catch (err) {
        console.error('Load certificates error:', err);
        certGrid.innerHTML = '<p class="text-danger text-center">Failed to load certificates. Please try again later.</p>';
    }
}

async function loadLeaderboard() {
    const tbody = document.getElementById('leaderboardBody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">Loading rankings...</td></tr>';

    try {
        const { data: players, error } = await supabaseClient
            .from('user_profiles')
            .select('*')
            .order('total_score', { ascending: false })
            .limit(50);

        if (error) throw error;

        tbody.innerHTML = '';

        if (!players || players.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">No ranked players yet. Be the first!</td></tr>';
            return;
        }

        players.forEach((player, index) => {
            const rank = index + 1;
            let rankBadge = rank;
            let rowClass = '';

            if (rank === 1) {
                rankBadge = '<span class="rank-badge rank-1"><i class="fas fa-crown"></i> 1</span>';
                rowClass = 'rank-1-row';
            } else if (rank === 2) {
                rankBadge = '<span class="rank-badge rank-2"><i class="fas fa-medal"></i> 2</span>';
            } else if (rank === 3) {
                rankBadge = '<span class="rank-badge rank-3"><i class="fas fa-medal"></i> 3</span>';
            }

            const tr = document.createElement('tr');
            if (rowClass) tr.className = rowClass;

            tr.innerHTML = `
                <td class="rank">${rankBadge}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <img src="${player.avatar_url || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + player.username}" 
                             style="width:30px; height:30px; border-radius:50%;">
                        ${player.username || 'Unknown'}
                    </div>
                </td>
                <td>${player.ggu_id || '-'}</td>
                <td>${getRankTitle(player.total_score)}</td>
                <td style="font-weight:bold; color:var(--primary);">${player.total_score || 0}</td>
                <td>${Math.floor((player.total_score || 0) / 100)}</td> <!-- Est. Tests -->
            `;
            tbody.appendChild(tr);
        });

    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger">Error loading leaderboard: ${err.message}</td></tr>`;
        console.error(err);
    }
}

function getRankTitle(score) {
    if (score >= 1000) return 'Grandmaster';
    if (score >= 500) return 'Diamond';
    if (score >= 200) return 'Platinum';
    if (score >= 100) return 'Gold';
    return 'Rookie';
}


function loadClanForm() {
    // Reset form or load existing clan data if editing
    console.log('Loading clan form...');
}

function loadClanDashboard() {
    console.log('Loading clan dashboard...');
}


function logout() {
    supabaseClient.auth.signOut().then(() => {
        currentUser = null;
        currentProfile = null;
        userClan = null;
        updateNavButton();
        updateHomePage();
        showPage('home');
        showAlert('loginAlert', 'Logged out successfully', 'success');
    });
}

// Admin Logic
async function handleAdminLogin(e) {
    if (e) e.preventDefault();

    const email = document.getElementById('adminEmail').value;
    const password = document.getElementById('adminPassword').value;
    // Simple Hardcoded Admin Check for Demo
    if (email === 'admin@ggu.com' && password === 'admin123') {
        closeModal('adminModal');
        showPage('adminDashboard');
        // loadAdminStats() will be called by showPage
        showAlert('loginAlert', 'Welcome Admin!', 'success');
        currentUser = { id: 'ADMIN', email: 'admin@ggu.com', role: 'admin' }; // Mock Admin User
    } else {
        alert('Invalid Admin Credentials');
    }
}

document.getElementById('adminLoginForm').addEventListener('submit', handleAdminLogin);

async function loadAdminStats() {
    // 1. Total Gamers (from DB)
    const { count: gamerCount } = await supabaseClient
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

    document.getElementById('totalGamersStat').innerText = gamerCount || 0;

    // 2. Videos & Tests (Static for now)
    document.getElementById('totalVideosStat').innerText = videos.length;
    document.getElementById('totalTestsStat').innerText = tests.length;

    // 3. Certificates (Placeholder or estimate based on scores)
    // For now, we'll just show a placeholder number or query if we had a table
    // Let's count Clans instead as it's a "Big" metric
    const { count: clanCount } = await supabaseClient
        .from('clans')
        .select('*', { count: 'exact', head: true });

    document.getElementById('totalCertificatesStat').innerText = clanCount || 0;
    // Rename label in HTML if needed, but for now we keep ID
    // Actually, let's update the label dynamically if we change the metric
    document.querySelector('#totalCertificatesStat + .stat-label').innerText = "Total Clans";
}

function showAdminLogin() {
    document.getElementById('adminModal').style.display = 'flex';
}

function closeAdminModal() {
    document.getElementById('adminModal').style.display = 'none';
}

async function manageUsers() {
    const modal = document.getElementById('userManagementModal');
    const tbody = document.getElementById('userListBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center">Loading users...</td></tr>';

    modal.style.display = 'block'; // Show immediately with loading state

    try {
        const { data: users, error } = await supabaseClient
            .from('user_profiles')
            .select('*')
            .order('joined_at', { ascending: false });

        if (error) throw error;

        tbody.innerHTML = '';

        if (!users || users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No users found.</td></tr>';
            return;
        }

        users.forEach(user => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${new Date(user.joined_at).toLocaleDateString()}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:8px">
                        <img src="${user.avatar_url || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + user.username}" 
                             style="width:24px; height:24px; border-radius:50%">
                        ${user.username}
                    </div>
                </td>
                <td>${user.ggu_id || '-'}</td>
                <td>${user.email}</td>
                <td>${user.total_score}</td>
            `;
            tbody.appendChild(tr);
        });

    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Error: ${err.message}</td></tr>`;
        console.error(err);
    }
}

function manageContent() {
    alert('Content Management Coming Soon!');
}

function viewAnalytics() {
    alert('Analytics Dashboard Coming Soon!');
}

function manageCertificates() {
    alert('Certificate Management Coming Soon!');
}

function resendVerificationEmail() {
    if (!currentUser || !currentUser.email) return;
    supabaseClient.auth.resend({
        type: 'signup',
        email: currentUser.email
    }).then(() => alert('Verification email sent!'));
}

// Mobile Menu Toggle
document.getElementById('mobileMenuBtn').addEventListener('click', function () {
    const navLinks = document.getElementById('navLinks');
    navLinks.classList.toggle('active');

    if (navLinks.classList.contains('active')) {
        this.innerHTML = '<i class="fas fa-times"></i>';
    } else {
        this.innerHTML = '<i class="fas fa-bars"></i>';
    }
});

// Initialize on load
window.addEventListener('load', async () => {
    await checkAuth();
});

