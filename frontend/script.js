const API_BASE_URL = 'http://localhost:8000';

// Helper function to get location
const getLocation = (latId, lngId, statusId) => {
    const statusEl = document.getElementById(statusId);
    statusEl.textContent = "Detecting location...";
    statusEl.className = "text-xs text-blue-500 font-medium ml-2 animate-pulse";

    if (!navigator.geolocation) {
        statusEl.textContent = "Geolocation is not supported by your browser";
        statusEl.className = "text-xs text-red-500 ml-2";
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            document.getElementById(latId).value = position.coords.latitude;
            document.getElementById(lngId).value = position.coords.longitude;
            statusEl.textContent = "Location detected ✓";
            statusEl.className = "text-xs text-green-600 font-bold ml-2";
        },
        (error) => {
            if (error.code === 1) {
                statusEl.textContent = "Location access denied. Please allow in browser settings.";
            } else {
                statusEl.textContent = "Failed to detect location.";
            }
            statusEl.className = "text-xs text-red-500 ml-2 font-medium";
            console.error(error);
        },
        { timeout: 10000, maximumAge: 0, enableHighAccuracy: true } // Better options
    );
};

// Event listeners for location buttons
document.getElementById('getDonorLocationBtn').addEventListener('click', () => {
    getLocation('donorLat', 'donorLng', 'donorLocationStatus');
});

document.getElementById('getReqLocationBtn').addEventListener('click', () => {
    getLocation('reqLat', 'reqLng', 'reqLocationStatus');
});

// Helper function to safely read inputs
const val = (id) => document.getElementById(id).value;

// Register form submit
document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    let lat = val('donorLat');
    let lng = val('donorLng');

    if (!lat || !lng) {
        // Fallback testing coordinates
        lat = 40.7128 + (Math.random() * 0.1 - 0.05);
        lng = -74.0060 + (Math.random() * 0.1 - 0.05);
        document.getElementById('donorLocationStatus').textContent = "Using mock location for testing";
        document.getElementById('donorLocationStatus').className = "text-xs text-orange-500 ml-2 font-medium";
    }

    const payload = {
        name: val('donorName'),
        blood_group: val('donorBloodGroup'),
        phone: val('donorPhone'),
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        available: true
    };

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Registering...';
    submitBtn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/register-donor`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        const msgEl = document.getElementById('registerMsg');
        msgEl.style.display = 'block';
        if (response.ok) {
            msgEl.textContent = 'Successfully registered as a donor!';
            msgEl.className = 'mt-4 text-sm font-medium text-green-700 p-3 bg-green-50 rounded-lg border border-green-200';
            e.target.reset();
            document.getElementById('donorLocationStatus').textContent = '';
        } else {
            msgEl.textContent = 'Error: ' + JSON.stringify(data);
            msgEl.className = 'mt-4 text-sm font-medium text-red-700 p-3 bg-red-50 rounded-lg border border-red-200';
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred. Make sure the backend server (FastAPI) is running properly.');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

// Request form submit
document.getElementById('requestForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    let lat = val('reqLat');
    let lng = val('reqLng');
    const urgency = val('reqUrgency');

    if (!lat || !lng) {
        // Fallback testing coordinates (center of mock radius)
        lat = 40.7128;
        lng = -74.0060;
        document.getElementById('reqLocationStatus').textContent = "Using mock location for testing";
        document.getElementById('reqLocationStatus').className = "text-xs text-orange-500 ml-2 font-medium";
    }

    const payload = {
        blood_group: val('reqBloodGroup'),
        hospital: val('reqHospital'),
        urgency: urgency,
        latitude: parseFloat(lat),
        longitude: parseFloat(lng)
    };

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.innerHTML = `
        <span class="relative z-10 flex items-center justify-center gap-2">
            <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Searching network...
        </span>
    `;
    submitBtn.disabled = true;

    try {
        // Create request
        const reqResponse = await fetch(`${API_BASE_URL}/request-blood`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!reqResponse.ok) {
            throw new Error('Failed to create request');
        }

        const reqData = await reqResponse.json();
        const requestId = reqData.request_id;

        // Fetch matches
        const matchResponse = await fetch(`${API_BASE_URL}/match/${requestId}`);
        const matchData = await matchResponse.json();

        // Add fake delay to show searching animation
        setTimeout(() => {
            renderMatches(matchData.matched_donors, urgency);
            submitBtn.innerHTML = originalContent;
            submitBtn.disabled = false;
        }, 800);

    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while finding donors. Make sure the backend server (FastAPI) is running properly.');
        submitBtn.innerHTML = originalContent;
        submitBtn.disabled = false;
    }
});

function renderMatches(donors, urgency) {
    const resultsArea = document.getElementById('resultsArea');
    const donorsList = document.getElementById('donorsList');

    resultsArea.classList.remove('hidden');
    resultsArea.classList.add('animate-fade-in');

    donorsList.innerHTML = '';

    if (!donors || donors.length === 0) {
        donorsList.innerHTML = `
            <div class="col-span-full bg-white p-8 rounded-xl border border-gray-200 text-center">
                <div class="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg>
                </div>
                <h4 class="text-gray-900 font-bold text-lg">No donors found nearby</h4>
                <p class="text-gray-500 text-sm mt-2 max-w-sm mx-auto">We couldn't find any exact matches within 10 km. Try expanding search radius or sharing your request on social media.</p>
            </div>
        `;
        return;
    }

    const urgencyColor = urgency === 'Critical' ? 'border-red-200 text-red-700 bg-red-50' : 'border-brand-200 text-brand-700 bg-brand-50';
    const urgencyBadge = `<span class="px-2 py-0.5 rounded text-xs font-bold border uppercase tracking-wider ${urgencyColor}">${urgency}</span>`;

    donors.forEach((donor, index) => {
        const div = document.createElement('div');
        div.className = 'donor-card bg-white rounded-xl p-6 border border-gray-200 shadow-sm relative overflow-hidden hidden';
        div.style.animationDelay = `${index * 0.1}s`;

        div.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div>
                    <h4 class="font-bold text-gray-900 text-lg flex items-center gap-2">
                        ${donor.name}
                        <span class="w-2 h-2 rounded-full bg-green-500"></span>
                    </h4>
                    <p class="text-gray-500 text-sm flex items-center gap-1 mt-1 font-medium">
                        <svg class="w-4 h-4 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                        ${donor.distance_km} km away
                    </p>
                </div>
                ${urgencyBadge}
            </div>
            
            <div class="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                <a href="tel:${donor.phone}" class="flex-1 bg-brand-50 text-brand-700 hover:bg-brand-100 font-bold text-sm py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                    Call
                </a>
                <button onclick="startSecureChat('${donor.name.replace("'", "\\'")}')" class="flex-1 bg-gray-900 text-white hover:bg-gray-800 font-bold text-sm py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-all">
                     <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                     <span class="btn-text">Secure Chat</span>
                </button>
            </div>
        `;
        donorsList.appendChild(div);

        // Remove hidden and add animate-slide-up class for smooth rendering
        setTimeout(() => {
            div.classList.remove('hidden');
            div.classList.add('animate-slide-up');
        }, 50);
    });
}

// --- E2EE CHAT LOGIC ---

let currentChatKey = null;
let currentRoomId = null;
let chatSocket = null;
let chatIdentity = "Seeker";

// Generate a random ID (UUIDv4 roughly)
function generateId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// ArrayBuffer to Base64
function bufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
}

// Base64 to ArrayBuffer
function base64ToBuffer(base64) {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

// Generate AES-GCM Key
async function generateKey() {
    return await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );
}

// Export Key to Base64 (to put in URL hash)
async function exportKey(key) {
    const exported = await window.crypto.subtle.exportKey("raw", key);
    return bufferToBase64(exported);
}

// Import Key from Base64
async function importKey(base64Key) {
    const buffer = base64ToBuffer(base64Key);
    return await window.crypto.subtle.importKey(
        "raw",
        buffer,
        "AES-GCM",
        true,
        ["encrypt", "decrypt"]
    );
}

// Encrypt Message
async function encryptMessage(key, text) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encodedText = new TextEncoder().encode(text);
    const encryptedContent = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        encodedText
    );
    return {
        iv: bufferToBase64(iv),
        content: bufferToBase64(encryptedContent)
    };
}

// Decrypt Message
async function decryptMessage(key, encryptedData) {
    const iv = base64ToBuffer(encryptedData.iv);
    const content = base64ToBuffer(encryptedData.content);
    const decryptedContent = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(iv) },
        key,
        content
    );
    return new TextDecoder().decode(decryptedContent);
}

// Initiated by Seeker clicking "Secure Chat" on a Matched Donor card
async function startSecureChat(donorName) {
    chatIdentity = "Seeker";
    currentRoomId = generateId();
    currentChatKey = await generateKey();

    const keyStr = encodeURIComponent(await exportKey(currentChatKey));
    // Create link that will simulate SMS/URL sharing
    const chatLink = `${window.location.origin}${window.location.pathname}?chat=${currentRoomId}#key=${keyStr}`;

    openChatModal(`Chatting securely with ${donorName}`);
    addSystemMessage("Secure channel established. Backend cannot read these messages.");
    addSystemMessage(`Share this link with ${donorName}: <a href="${chatLink}" target="_blank" class="text-brand-500 underline text-xs break-all">${chatLink}</a>`);

    connectWebSocket(currentRoomId);
}

// Initiated by Donor opening link with ?chat=...#key=...
async function joinChatFromUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('chat');

    if (roomId) {
        chatIdentity = "Donor";
        const hash = window.location.hash.substring(1);
        if (hash.startsWith('key=')) {
            currentRoomId = roomId;
            try {
                // Get the raw key string, bypassing URLSearchParams which can mangle base64 '+' and padding '='
                const keyEncoded = hash.substring(4);
                const keyBase64 = decodeURIComponent(keyEncoded);

                currentChatKey = await importKey(keyBase64);
                window.location.hash = ''; // Hide key from URL bar after import for safety
                openChatModal(`Secure Emergency Chat`);
                addSystemMessage("Connected to secure channel via shared key.");
                connectWebSocket(currentRoomId);
            } catch (e) {
                console.error("Key import error:", e);
                alert("Chat link is invalid or corrupted.");
            }
        }
    }
}

function connectWebSocket(roomId) {
    const wsUrl = API_BASE_URL.replace('http', 'ws') + `/ws/chat/${roomId}`;
    chatSocket = new WebSocket(wsUrl);

    chatSocket.onmessage = async (event) => {
        try {
            const data = JSON.parse(event.data);
            const decryptedObjStr = await decryptMessage(currentChatKey, data);
            const msgObj = JSON.parse(decryptedObjStr);
            renderChatBubble(msgObj.sender, msgObj.text, false);
        } catch (e) {
            console.error("Failed to decrypt incoming message", e);
        }
    };

    chatSocket.onclose = () => {
        addSystemMessage("WebSocket closed.");
    };
}

async function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text || !chatSocket || chatSocket.readyState !== WebSocket.OPEN) return;

    input.value = '';

    const msgObj = {
        sender: chatIdentity,
        text: text,
        timestamp: new Date().toISOString()
    };

    renderChatBubble("You", text, true);

    // Encrypt the JSON payload
    const encryptedData = await encryptMessage(currentChatKey, JSON.stringify(msgObj));

    // Send encrypted strings
    chatSocket.send(JSON.stringify(encryptedData));
}

// --- UI CHAT HELPER FUNCTIONS ---

function openChatModal(title) {
    document.getElementById('chatModal').classList.remove('hidden');
    document.getElementById('chatTitle').textContent = title;
    document.getElementById('chatMessages').innerHTML = '';
}

function closeChatModal() {
    document.getElementById('chatModal').classList.add('hidden');
    if (chatSocket) chatSocket.close();
}

function addSystemMessage(text) {
    const msgArea = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'text-center text-xs text-gray-500 my-2';
    div.innerHTML = `<span class="bg-gray-100 px-2 py-1 rounded border border-gray-200">${text}</span>`;
    msgArea.appendChild(div);
    msgArea.scrollTop = msgArea.scrollHeight;
}

function renderChatBubble(sender, text, isSelf) {
    const msgArea = document.getElementById('chatMessages');
    const outerDiv = document.createElement('div');
    outerDiv.className = `flex w-full mb-4 ${isSelf ? 'justify-end' : 'justify-start'}`;

    const bubbleCol = isSelf ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-800';
    const borderRadius = isSelf ? 'rounded-l-xl rounded-tr-xl' : 'rounded-r-xl rounded-tl-xl';

    outerDiv.innerHTML = `
        <div class="max-w-[70%] flex flex-col items-${isSelf ? 'end' : 'start'}">
            <span class="text-xs font-medium text-gray-500 mb-1 ml-1">${sender}</span>
            <div class="${bubbleCol} ${borderRadius} px-4 py-2 shadow-sm text-sm">
                ${text}
            </div>
        </div>
    `;
    msgArea.appendChild(outerDiv);
    msgArea.scrollTop = msgArea.scrollHeight;
}

// Allow Enter key to send
document.addEventListener('DOMContentLoaded', () => {
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                sendChatMessage();
            }
        });
    }
    // Form logic initialization is already covered above.
    joinChatFromUrl();
});

