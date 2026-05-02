const AUTH_API = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjZGVpZ3p3ZHRzZHVienRja3dtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5MzE1NDYsImV4cCI6MjA1ODUwNzU0Nn0.QixgX2_e_T1cfKXKsxVNMx9isiE3Y-DBkU5NPziyZek';

const PROXY_URL = 'http://localhost:3001';

const words = [
    "nova", "pixel", "shadow", "flux", "orbit", "zen", "echo", "spark", "lunar", "quantum",
    "astro", "neon", "drift", "core", "byte", "vibe", "pulse", "matrix", "vector", "cipher",
    "node", "link", "mesh", "cloud", "data", "logic", "frame", "stack", "grid", "shift",
    "phase", "wave", "sync", "loop", "cache", "kernel", "signal", "circuit", "module", "script",
    "binary", "crypto", "hash", "index", "array", "thread", "socket", "packet", "stream", "buffer",
    "engine", "render", "compile", "deploy", "scale", "cluster", "system", "network", "server", "client",
    "router", "switch", "proxy", "firewall", "daemon", "process", "task", "queue", "event", "trigger",
    "input", "output", "debug", "trace", "monitor", "watch", "alert", "log", "config", "setup",
    "init", "boot", "runtime", "virtual", "container", "docker", "kube", "lambda", "api", "rest",
    "graphql", "json", "yaml", "xml", "token", "auth", "secure", "encrypt", "decrypt", "verify"
];

function generateEmail() {
    const w1 = words[Math.floor(Math.random() * words.length)];
    let w2;
    do {
        w2 = words[Math.floor(Math.random() * words.length)];
    } while (w1 === w2);
    const num = Math.floor(10 + Math.random() * 90);
    return `${w1}${w2}${num}@icmans.com`;
}

function generatePassword(length = 12) {
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const numbers = "0123456789";
    const symbols = "!@#$%^&*";
    const all = lower + upper + numbers + symbols;
    let password = [
        lower[Math.floor(Math.random() * lower.length)],
        upper[Math.floor(Math.random() * upper.length)],
        numbers[Math.floor(Math.random() * numbers.length)],
        symbols[Math.floor(Math.random() * symbols.length)]
    ];
    for (let i = password.length; i < length; i++) {
        password.push(all[Math.floor(Math.random() * all.length)]);
    }
    password = password.sort(() => Math.random() - 0.5);
    return password.join('');
}

async function createTempEmailAccount() {
    const email = generateEmail();
    const password = generatePassword();
    console.log('Creating temp email account:', email);

    try {
        const res = await fetch(`${PROXY_URL}/api/accounts`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "*/*",
                "Origin": "https://www.tempemail.cc",
                "Referer": "https://www.tempemail.cc/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36"
            },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        console.log('Temp email account created:', data);
        return { email, auth: data.token };
    } catch (error) {
        console.error('Failed to create temp email account:', error);
        return null;
    }
}

async function waitForOtp(auth, maxAttempts = 30) {
    console.log('Waiting for OTP email...');
    for (let i = 0; i < maxAttempts; i++) {
        try {
            const res = await fetch(`${PROXY_URL}/api/messages?limit=10`, {
                headers: {
                    "Authorization": `Bearer ${auth}`,
                    "Accept": "*/*",
                    "Referer": "https://www.tempemail.cc/",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
                }
            });
            const data = await res.json();
            const browserlessEmails = data.data.items.filter(e => e.from.name === 'Browserless').sort((a, b) => b.createdAt - a.createdAt);
            if (browserlessEmails.length > 0) {
                const latestEmail = browserlessEmails[0];
                const { summary } = latestEmail;
                const extractedOtp = summary.match(/\b\d{6}\b/)?.[0];
                console.log('OTP found:', extractedOtp);
                return extractedOtp;
            }
            console.log(`Attempt ${i + 1}: No OTP yet, waiting...`);
            await new Promise(r => setTimeout(r, 2000));
        } catch (error) {
            console.error('Error checking for OTP:', error);
            await new Promise(r => setTimeout(r, 2000));
        }
    }
    console.log('Timeout waiting for OTP');
    return null;
}

async function signup(email) {
    console.log('Signing up with email:', email);
    const url = "https://data.browserless.io/auth/v1/otp";
    const headers = {
        "Content-Type": "application/json;charset=UTF-8",
        "Apikey": AUTH_API,
        "X-Supabase-Api-Version": "2024-01-01",
        "X-Client-Info": "supabase-js-web/2.105.0",
        "Origin": "https://www.browserless.io",
        "Referer": "https://www.browserless.io/",
        "User-Agent": "Mozilla/5.0"
    };
    const data = {
        email: email,
        data: {},
        create_user: true,
        gotrue_meta_security: {},
        code_challenge: null,
        code_challenge_method: null
    };
    try {
        const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(data) });
        const resData = await res.json();
        console.log('Signup response:', resData);
        return resData;
    } catch (err) {
        console.error('Signup error:', err);
    }
}

async function verifyotp(email, otp) {
    console.log('Verifying OTP:', otp);
    const url = "https://data.browserless.io/auth/v1/verify";
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Apikey": AUTH_API,
                "X-Supabase-Api-Version": "2024-01-01",
                "X-Client-Info": "supabase-js-web/2.105.0",
                "Origin": "https://www.browserless.io",
                "Referer": "https://www.browserless.io/"
            },
            body: JSON.stringify({
                email: email,
                token: otp.toString(),
                type: "email",
                gotrue_meta_security: {}
            })
        });
        const resData = await res.json();
        console.log('Verify OTP response:', resData);
        return resData;
    } catch (err) {
        console.error('Verify OTP error:', err);
    }
}

async function onboarding(email, oauthUserId, authToken) {
    console.log('Running onboarding...');
    const url = "https://api.browserless.io/graphql";
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`,
                "Origin": "https://www.browserless.io",
                "Referer": "https://www.browserless.io/"
            },
            body: JSON.stringify({
                operationName: "signup",
                variables: {
                    user: {
                        fullName: "lol",
                        company: "",
                        attribution: "searchEngine",
                        email: email,
                        oauthUserId: oauthUserId,
                        plan: "free",
                        useCases: ["automation"],
                        address: { line1: "", line2: "", postalCode: "", country: "", state: "", city: "", taxId: "" }
                    },
                    frontendUrl: "https://www.browserless.io/signup/payment-completed"
                },
                query: `mutation signup($user: signUpSession, $completedActionId: String, $promoCode: String, $referralCode: String, $frontendUrl: String) {
                    signupCloudUnits(user: $user, completedActionId: $completedActionId, promoCode: $promoCode, referralCode: $referralCode, frontendUrl: $frontendUrl) {
                        authToken
                        paymentLink
                        __typename
                    }
                }`
            })
        });
        const resData = await res.json();
        console.log('Onboarding response:', resData);
        const setCookie = res.headers.get("set-cookie");
        let browserlessAuth = "";
        if (setCookie) {
            const cookies = setCookie.split(',');
            const authCookie = cookies.find(c => c.trim().startsWith("browserless-auth="));
            if (authCookie) {
                browserlessAuth = authCookie.split(";")[0].replace("browserless-auth=", "").trim();
            }
        }
        return {
            res: resData,
            browserlessAuth,
            authToken: resData?.data?.signupCloudUnits?.authToken
        };
    } catch (err) {
        console.error('Onboarding error:', err);
    }
}

async function extractApiKey(authToken, browserlessAuth) {
    console.log('Extracting API key...');
    const url = "https://api.browserless.io/graphql";
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`,
                "Cookie": `browserless-auth=${browserlessAuth};`,
                "Origin": "https://www.browserless.io",
                "Referer": "https://www.browserless.io/"
            },
            body: JSON.stringify({
                operationName: "getAccount",
                variables: {},
                query: `query getAccount($apiToken: String) {
                    account(apiToken: $apiToken) {
                        apiKey
                        __typename
                    }
                }`
            })
        });
        const resData = await res.json();
        console.log('Extract API key response:', resData);
        return resData;
    } catch (err) {
        console.error('Extract API key error:', err);
    }
}

async function generateApiKey() {
    const input = document.getElementById('api-key-input');
    const btn = document.getElementById('generate-btn');
    btn.disabled = true;
    btn.textContent = 'Generating...';

    try {
        console.log('=== Starting API Key Generation ===');

        const emailAccount = await createTempEmailAccount();
        if (!emailAccount) {
            throw new Error('Failed to create temp email account');
        }

        const { email, auth } = emailAccount;
        console.log('Using email:', email);

        await signup(email);

        const otp = await waitForOtp(auth);
        if (!otp) {
            throw new Error('Failed to receive OTP');
        }

        const verifyData = await verifyotp(email, otp);
        if (!verifyData || !verifyData.access_token) {
            throw new Error('Failed to verify OTP');
        }

        const { access_token, user: { id } } = verifyData;
        console.log('Verified, user ID:', id);

        const { authToken, browserlessAuth } = await onboarding(email, id, access_token);
        if (!authToken) {
            throw new Error('Failed onboarding');
        }

        const apiKeyData = await extractApiKey(authToken, browserlessAuth);
        const apiKey = apiKeyData?.data?.data?.account?.apiKey;

        if (apiKey) {
            console.log('=== API Key Generated Successfully ===');
            console.log('API Key:', apiKey);
            input.value = apiKey;
            btn.textContent = 'Generated!';
        } else {
            console.error('API key not found in response');
            btn.textContent = 'Failed - Check Console';
        }
    } catch (error) {
        console.error('Error:', error);
        btn.textContent = 'Error';
    } finally {
        btn.disabled = false;
    }
}

document.getElementById('generate-btn').addEventListener('click', generateApiKey);