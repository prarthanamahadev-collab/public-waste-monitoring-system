function getLocation() {
    const display = document.getElementById('gpsDisplay');
    if (!navigator.geolocation) {
        display.value = "Geolocation not supported by browser.";
        return;
    }

    display.value = "Fetching coordinates...";
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            document.getElementById('latitude').value = lat;
            document.getElementById('longitude').value = lng;
            display.value = `${lat}, ${lng}`;
        },
        (err) => {
            display.value = "Location access denied. Please enable GPS.";
        },
        { enableHighAccuracy: true }
    );
}

document.getElementById('reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const lat = document.getElementById('latitude').value;
    const lng = document.getElementById('longitude').value;
    const photo = document.getElementById('photo').files[0];

    if (!lat || !lng) {
        alert("Please click 'Get GPS' to attach your location before submitting.");
        return;
    }

    const formData = new FormData();
    formData.append('photo', photo);
    formData.append('latitude', lat);
    formData.append('longitude', lng);
    formData.append('wasteType', document.getElementById('wasteType').value);
    formData.append('description', document.getElementById('description').value);

    const res = await fetch('/api/complaints', { method: 'POST', body: formData });
    const data = await res.json();

    const resultBox = document.getElementById('submitResult');
    resultBox.classList.remove('hidden');
    if (res.ok) {
        resultBox.innerHTML = `
            <p class="font-bold">Report Submitted Successfully!</p>
            <p class="mt-1">Your Tracking Ticket ID: <span class="font-mono font-bold text-base bg-white px-2 py-0.5 rounded border">${data.complaint.ticketId}</span></p>
            <p class="text-xs mt-1 text-emerald-700">Save this ID to track cleanup progress.</p>
        `;
        document.getElementById('reportForm').reset();
    } else {
        resultBox.innerHTML = `<p class="text-red-600">${data.error}</p>`;
    }
});

async function trackComplaint() {
    const ticketId = document.getElementById('trackInput').value.trim();
    if (!ticketId) return;

    const res = await fetch(`/api/complaints/${ticketId}`);
    const data = await res.json();
    const resultDiv = document.getElementById('trackResult');
    resultDiv.classList.remove('hidden');

    if (!res.ok) {
        resultDiv.innerHTML = `<p class="text-sm text-red-600">${data.error}</p>`;
        return;
    }

    const badgeColor = data.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                       data.status === 'In Progress' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800';

    resultDiv.innerHTML = `
        <div class="p-4 border rounded-lg bg-slate-50 space-y-2 text-sm">
            <div class="flex justify-between items-center">
                <span class="font-bold">${data.ticketId} — ${data.wasteType}</span>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeColor}">${data.status}</span>
            </div>
            <p class="text-slate-600">Assigned Crew: <strong>${data.assignedTeam}</strong></p>
            <p class="text-xs text-slate-400">Last Updated: ${new Date(data.updatedAt).toLocaleString()}</p>
        </div>
    `;
}

