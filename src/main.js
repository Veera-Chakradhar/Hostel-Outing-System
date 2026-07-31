import './style.css';

// Initialize Supabase & EmailJS
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL; 
const SUPABASE_API_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID; 
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_API_KEY);
emailjs.init(EMAILJS_PUBLIC_KEY);

let globalTableData = []; 

const validStudents = {
    "24R21A66K1": { name: "V. Veera Chakradhar", parentEmail: "veerachakradhar443@gmail.com", year: "1st Year" },
    "24R21A66D5": { name: "A. Nagi Reddy", parentEmail: "24r21a66d5@mlrit.ac.in", year: "1st Year" },
    "24R21A66G5": { name: "M. Sushma Bhavani", parentEmail: "24r21a66g5@mlrit.ac.in", year: "2nd Year" },
    "24R21A66D0": { name: "A. Param Jyothi", parentEmail: "24r21a66d0@mlrit.ac.in", year: "2nd Year" },
    "24R21A66J1": { name: "B.Rajesh", parentEmail: "24r21a66j1@mlrit.ac.in", year: "3rd Year" },
    "24R21A66J4": { name: "S.Bharath", parentEmail: "24r21a66j4@mlrit.ac.in", year: "3rd Year" },
    "24R21A66H4": { name: "Deeksha", parentEmail: "24r21a66h4@mlrit.ac.in", year: "4th Year" },
    "24R21A66E8": { name: "Vivek Varma", parentEmail: "24r21a66e8@mlrit.ac.in", year: "4th Year" },
    "24R21A66J9": { name: "Srujan", parentEmail: "24r21a66j9@mlrit.ac.in", year: "1st Year" },
    "24R21A66K0": { name: "Sanjana", parentEmail: "24r21a66k0@mlrit.ac.in", year: "2nd Year" },
    "24R21A66H3": { name: "Sandeep", parentEmail: "24r21a66h3@mlrit.ac.in", year: "3rd Year" },
    "24R21A66G1": { name: "Charan", parentEmail: "24r21a66g1@mlrit.ac.in", year: "4th Year" },
    "24R21A66G7": { name: "Chaitanya", parentEmail: "24r21a66g7@mlrit.ac.in", year: "1st Year" },
    "24R21A66H7": { name: "Rushika", parentEmail: "24r21a66h7@mlrit.ac.in", year: "2nd Year" },
    "24R21A66K2": { name: "Vivek Gupta", parentEmail: "24r21a66k2@mlrit.ac.in", year: "1st Year" }
};

window.onload = async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const actionParam = urlParams.get('action');
    const reqId = urlParams.get('id');

    if (actionParam && reqId) {
        document.getElementById('app-content').innerHTML = `
            <div class="max-w-md mx-auto mt-20 text-center bg-white p-10 rounded-2xl shadow-xl border border-slate-100">
                <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                <h1 class="text-xl font-black text-indigo-900">Processing Decision...</h1>
            </div>
        `;
        
        let dbStatus = 'Rejected'; 
        let swalIcon = 'error'; 
        let swalTitle = 'Pass Rejected 🚫';
        let swalText = 'The outpass request has been rejected.';
        
        if (actionParam.toLowerCase().includes('approv')) {
            dbStatus = 'Parent Approved';
            swalIcon = 'success'; 
            swalTitle = 'Pass Approved ✅';
            swalText = 'Thank you. The status has been successfully updated to Approved.';
        }

        const { error } = await db.from('outpass_requests').update({ status: dbStatus }).eq('id', reqId);
        
        if(error) {
            Swal.fire('Error', 'Failed to update database. The link may be expired.', 'error');
        } else {
            Swal.fire({
                icon: swalIcon,
                title: swalTitle,
                text: swalText,
                confirmButtonText: 'Return to Portal'
            }).then(() => { window.location.href = window.location.href.split('?')[0]; });
        }
    }
};

function openTab(tabId) {
    document.querySelectorAll('.view-panel').forEach(panel => panel.classList.add('hidden-view'));
    document.getElementById(tabId).classList.remove('hidden-view');
}

function doStudentLogin() {
    let roll = document.getElementById('login-roll').value.toUpperCase().trim();
    let pass = document.getElementById('login-pass').value.trim();
    
    if (!roll || !pass) return Swal.fire('Oops!', 'Please enter credentials.', 'warning');

    if (validStudents[roll] && pass === 'pass') {
        document.getElementById('s-name').value = validStudents[roll].name;
        document.getElementById('s-roll').value = roll;
        document.getElementById('s-parent-email').value = validStudents[roll].parentEmail;
        
        document.getElementById('login-roll').value = '';
        document.getElementById('login-pass').value = '';
        
        openTab('student-dashboard');
    } else { 
        Swal.fire('Access Denied', 'Invalid Credentials.', 'error'); 
    }
}

async function submitWithComplianceCheck() {
    let roll = document.getElementById('s-roll').value;
    let btn = document.getElementById('submit-btn');

    if(!document.getElementById('req-room').value || !document.getElementById('req-dest').value || !document.getElementById('req-out').value || !document.getElementById('req-return').value) {
        return Swal.fire('Missing Information', 'Please complete all form fields.', 'warning');
    }

    btn.innerHTML = `<span class="animate-pulse">Checking Account Status...</span>`; 
    btn.disabled = true;

    try {
        const { data: pastPasses, error } = await db.from('outpass_requests').select('status').eq('roll_number', roll);
        if (error) throw error;

        let lateCount = pastPasses.filter(p => p.status === 'Returned Late').length;

        if (lateCount >= 3) {
            Swal.fire({
                icon: 'error',
                title: 'Account Locked 🛑',
                html: `You have returned late <b>${lateCount} times</b>.<br>Your account is temporarily frozen. Please meet the Warden to unlock your account.`,
                confirmButtonColor: '#dc2626'
            });
            btn.innerHTML = "SUBMIT REQUEST"; 
            btn.disabled = false;
            return; 
        } else if (lateCount > 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Warning ⚠️',
                text: `You have ${lateCount} strike(s) for returning late. At 3 strikes, your account locks.`,
                showCancelButton: true,
                confirmButtonText: 'I Understand, Submit',
                cancelButtonText: 'Cancel',
                confirmButtonColor: '#2563eb'
            }).then((result) => {
                if (result.isConfirmed) finalizeSubmission();
                else { btn.innerHTML = "SUBMIT REQUEST"; btn.disabled = false; }
            });
        } else {
            finalizeSubmission();
        }
    } catch (err) {
        Swal.fire('Error', 'Failed to connect to database.', 'error');
        btn.innerHTML = "SUBMIT REQUEST"; btn.disabled = false;
    }
}

async function finalizeSubmission() {
    let name = document.getElementById('s-name').value;
    let roll = document.getElementById('s-roll').value;
    let rawRoom = document.getElementById('req-room').value;
    let selectedYear = document.getElementById('req-year').value;
    let outTime = document.getElementById('req-out').value;
    let returnTime = document.getElementById('req-return').value;
    let dest = document.getElementById('req-dest').value;
    let purp = document.getElementById('req-purpose').value;
    let email = document.getElementById('s-parent-email').value;
    let btn = document.getElementById('submit-btn');

    let combinedRoomAndYear = `${rawRoom} (${selectedYear})`;
    btn.innerHTML = `<span class="animate-pulse">Saving...</span>`;

    try {
        let currentUrl = window.location.href.split('?')[0];
        
        const { data, error } = await db.from('outpass_requests').insert([{ 
            name, 
            roll_number: roll, 
            room_number: combinedRoomAndYear, 
            out_time: outTime, 
            return_time: returnTime, 
            destination: dest, 
            purpose: purp, 
            status: 'Pending' 
        }]).select();
        
        if(error) throw error;

        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { parent_email: email, name: name, roll_no: roll, destination: dest, purpose: purp, request_id: data[0].id, website_url: currentUrl });
        
        Swal.fire({
            icon: 'success',
            title: 'Request Submitted!',
            text: 'An email has been automatically sent to your parent for secure approval.',
            confirmButtonColor: '#4f46e5'
        }).then(() => {
            openTab('student-login'); 
            document.getElementById('req-room').value = '';
            document.getElementById('req-out').value = '';
            document.getElementById('req-return').value = '';
            document.getElementById('req-dest').value = '';
            document.getElementById('req-purpose').value = '';
        });
        
    } catch (err) { Swal.fire('Error', 'Could not process request.', 'error'); } 
    finally { btn.innerHTML = "SUBMIT REQUEST"; btn.disabled = false; }
}

async function trackPassStatus() {
    let roll = document.getElementById('track-roll').value.toUpperCase().trim();
    let resultDiv = document.getElementById('track-result');

    if(!roll) return Swal.fire('Wait!', 'Please enter a Roll Number.', 'warning');

    resultDiv.classList.remove('hidden');
    resultDiv.className = "mt-4 p-4 rounded-xl text-xs font-bold text-center border border-indigo-100 bg-indigo-50 text-indigo-600 animate-pulse";
    resultDiv.innerText = "Fetching live status...";

    try {
        const { data, error } = await db.from('outpass_requests').select('*').eq('roll_number', roll).order('id', { ascending: false }).limit(1);

        if(error || data.length === 0) {
            resultDiv.className = "mt-4 p-4 rounded-xl text-xs font-bold text-center border border-slate-200 bg-slate-50 text-slate-500";
            resultDiv.innerHTML = `No outpass requests found for <span class='text-slate-800 font-black'>${roll}</span>.`;
            return;
        }

        let req = data[0];
        let statusColor = "text-amber-600 bg-amber-50 border-amber-200";
        let statusIcon = "⏳";
        
        if(req.status === 'Fully Approved') {
            statusColor = "text-emerald-600 bg-emerald-50 border-emerald-200";
            statusIcon = "✅";
        }
        if(req.status.includes('Late') || req.status === 'Rejected') {
            statusColor = "text-red-600 bg-red-50 border-red-200";
            statusIcon = "🚨";
        }

        resultDiv.className = `mt-4 p-4 rounded-xl text-sm font-black text-center border shadow-sm ${statusColor}`;
        resultDiv.innerHTML = `
            <div class="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">Destination: ${req.destination}</div>
            ${statusIcon} STATUS: ${req.status.toUpperCase()}
        `;
    } catch (err) {
        resultDiv.className = "mt-4 p-4 rounded-xl text-xs font-bold text-center border border-red-200 bg-red-50 text-red-600";
        resultDiv.innerText = "Error connecting to server.";
    }
}

function doAdminLogin() {
    let id = document.getElementById('a-login-id').value.trim();
    let pass = document.getElementById('a-login-pass').value.trim();
    if(id === 'admin' && pass === 'admin123') {
        document.getElementById('a-login-id').value = '';
        document.getElementById('a-login-pass').value = '';
        openTab('admin-dashboard'); 
        loadAdminRequests();
    } else { Swal.fire('Access Denied', 'Invalid Admin Credentials.', 'error'); }
}

async function unfreezeStudent() {
    let roll = document.getElementById('unfreeze-roll').value.toUpperCase().trim();
    if(!roll) return Swal.fire('Wait', 'Enter Roll Number to unlock.', 'warning');
    
    Swal.fire({title: 'Unlocking Account...', didOpen: () => Swal.showLoading()});
    
    const { error } = await db.from('outpass_requests').update({ status: 'Late (Cleared)' }).eq('roll_number', roll).eq('status', 'Returned Late');
    
    Swal.close();
    
    if(error) return Swal.fire('Error', 'Could not update database.', 'error');
    
    Swal.fire('Account Unlocked', `All late strikes cleared for ${roll}.`, 'success');
    loadAdminRequests();
    document.getElementById('unfreeze-roll').value = '';
}

function showYearAnalytics() {
    if(globalTableData.length === 0) return Swal.fire('No Data', 'No outpass history to analyze.', 'info');
    
    let stats = {"1st Year": 0, "2nd Year": 0, "3rd Year": 0, "4th Year": 0};
    
    globalTableData.forEach(req => {
        if(req.status === 'Fully Approved' || req.status === 'Returned Safe' || req.status === 'Returned Late' || req.status === 'Late (Cleared)' || req.status === 'Completed') {
            
            let studentYear = "Unknown";
            if (req.room_number && req.room_number.includes("1st Year")) studentYear = "1st Year";
            else if (req.room_number && req.room_number.includes("2nd Year")) studentYear = "2nd Year";
            else if (req.room_number && req.room_number.includes("3rd Year")) studentYear = "3rd Year";
            else if (req.room_number && req.room_number.includes("4th Year")) studentYear = "4th Year";
            else if (validStudents[req.roll_number]) studentYear = validStudents[req.roll_number].year;

            if(stats[studentYear] !== undefined) stats[studentYear]++;
        }
    });

    Swal.fire({
        title: 'Total Outpass History',
        html: `
            <div class="text-left mt-4 border-t pt-4 space-y-3">
                <div class="text-[10px] text-slate-500 uppercase tracking-widest font-black mb-2 text-center">Total Approved Passes By Year</div>
                <div class="flex justify-between font-bold text-slate-700"><span>1st Year Passes:</span> <span>${stats["1st Year"]}</span></div>
                <div class="flex justify-between font-bold text-slate-700"><span>2nd Year Passes:</span> <span>${stats["2nd Year"]}</span></div>
                <div class="flex justify-between font-bold text-slate-700"><span>3rd Year Passes:</span> <span>${stats["3rd Year"]}</span></div>
                <div class="flex justify-between font-bold text-slate-700"><span>4th Year Passes:</span> <span>${stats["4th Year"]}</span></div>
            </div>
        `,
        icon: 'info',
        confirmButtonColor: '#4f46e5'
    });
}

async function loadAdminRequests() {
    const container = document.getElementById('admin-requests-container');
    container.innerHTML = `<tr><td colspan="6" class="text-center py-10"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div></td></tr>`;
    
    const { data } = await db.from('outpass_requests').select('*').order('id', { ascending: false });
    globalTableData = data; 
    
    let lateStudentsCount = data.filter(r => r.status === 'Returned Late').length;

    document.getElementById('stat-total').innerText = data.length;
    document.getElementById('stat-pending').innerText = data.filter(r => r.status === 'Parent Approved' || r.status === 'Pending').length;
    document.getElementById('stat-out').innerText = data.filter(r => r.status === 'Fully Approved').length;
    document.getElementById('stat-late').innerText = lateStudentsCount;
    document.getElementById('stat-rejected').innerText = data.filter(r => r.status === 'Rejected').length;

    if(data.length === 0) {
        container.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-slate-400 font-bold">No records in database.</td></tr>`;
        return;
    }

    container.innerHTML = data.map(req => {
        let badge = ""; let action = "";
        let outDateObj = new Date(req.out_time);
        let returnDateObj = new Date(req.return_time);
        
        let outDate = outDateObj.toLocaleString('en-IN', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
        let returnDate = returnDateObj.toLocaleString('en-IN', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});

        let studentYear = validStudents[req.roll_number] ? validStudents[req.roll_number].year : 'Unknown';

        if(req.status === 'Pending') {
            badge = `<span class="bg-amber-50 text-amber-600 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border border-amber-100">⏳ Pending</span>`;
            action = `<div class="flex gap-1 justify-center">
                        <button onclick="updateStatus(${req.id}, 'Fully Approved')" class="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded shadow text-[10px] font-bold">APPROVE</button>
                        <button onclick="updateStatus(${req.id}, 'Rejected')" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded shadow text-[10px] font-bold">REJECT</button>
                      </div>`;
        } else if(req.status === 'Parent Approved') {
            badge = `<span class="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border border-blue-100">👤 Parent Approved</span>`;
            action = `<div class="flex gap-1 justify-center">
                        <button onclick="updateStatus(${req.id}, 'Fully Approved')" class="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded shadow text-[10px] font-bold animate-pulse">FINAL APPROVE</button>
                        <button onclick="updateStatus(${req.id}, 'Rejected')" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded shadow text-[10px] font-bold">REJECT</button>
                      </div>`;
        } else if(req.status === 'Fully Approved') {
            badge = `<span class="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border border-emerald-100">✅ Fully Approved (Out)</span>`;
            action = `<button onclick="updateStatus(${req.id}, 'Returned Safe')" class="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-[10px] font-black w-full">MARK RETURNED SAFE</button>
                      <button onclick="updateStatus(${req.id}, 'Returned Late')" class="text-red-500 hover:text-red-700 underline text-[10px] font-bold w-full mt-2">Mark Returned Late</button>`;
        } else if(req.status === 'Returned Safe' || req.status === 'Late (Cleared)') {
            badge = `<span class="bg-slate-100 text-slate-500 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border border-slate-200">🏠 Returned Safe</span>`;
            action = `<span class="text-slate-300 font-bold text-[10px] uppercase">Closed</span>`;
        } else if(req.status === 'Returned Late') {
            badge = `<span class="bg-red-50 text-red-700 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border border-red-200">🚨 Returned Late</span>`;
            action = `<span class="text-slate-300 font-bold text-[10px] uppercase">Closed</span>`;
        } else {
            badge = `<span class="bg-red-50 text-red-600 px-3 py-1.5 rounded-full text-[10px] font-black uppercase border border-red-100">🚫 Rejected</span>`;
            action = `<span class="text-slate-300 font-bold text-[10px] uppercase">Closed</span>`;
        }
        
        return `<tr class="hover:bg-slate-50/80 border-b border-slate-50 student-row">
            <td class="px-6 py-4">
                <div class="font-black text-slate-800 student-name">${req.name}</div>
                <div class="text-[10px] text-slate-500 font-bold tracking-widest mt-0.5 student-roll">${req.roll_number}</div>
            </td>
            <td class="px-4 py-4">
                <div class="font-bold text-slate-600 text-xs">${req.room_number || '-'}</div>
                <div class="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">${studentYear}</div>
            </td>
            <td class="px-6 py-4 text-[10px] whitespace-nowrap"><span class="text-indigo-500 font-black">OUT:</span> <span class="text-slate-600 font-bold">${outDate}</span><br><span class="text-rose-500 font-black mt-1 inline-block">RET:</span> <span class="text-slate-600 font-bold">${returnDate}</span></td>
            <td class="px-6 py-4"><div class="font-bold text-slate-700 text-xs">${req.destination}</div><div class="text-[10px] text-slate-400 mt-1 line-clamp-1" title="${req.purpose}">${req.purpose}</div></td>
            <td class="px-6 py-4 text-center">${badge}</td>
            <td class="px-6 py-4 text-center">${action}</td>
        </tr>`;
    }).join('');
}

async function updateStatus(id, newStatus) {
    Swal.fire({ title: 'Updating...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); }});
    await db.from('outpass_requests').update({ status: newStatus }).eq('id', id);
    Swal.close(); loadAdminRequests();
}

function filterTable() {
    let input = document.getElementById("searchBar").value.toUpperCase();
    let tr = document.querySelectorAll(".student-row");
    tr.forEach(row => {
        let name = row.querySelector(".student-name").textContent.toUpperCase();
        let roll = row.querySelector(".student-roll").textContent.toUpperCase();
        row.style.display = (name.indexOf(input) > -1 || roll.indexOf(input) > -1) ? "" : "none";
    });
}

function downloadExcel() {
    if(globalTableData.length === 0) return Swal.fire('Empty', 'No data to export', 'info');

    let formattedData = globalTableData.map(row => {
        let studentYear = "Other";
        if (row.room_number && row.room_number.includes("1st Year")) studentYear = "1st Year";
        else if (row.room_number && row.room_number.includes("2nd Year")) studentYear = "2nd Year";
        else if (row.room_number && row.room_number.includes("3rd Year")) studentYear = "3rd Year";
        else if (row.room_number && row.room_number.includes("4th Year")) studentYear = "4th Year";
        else if (validStudents[row.roll_number]) studentYear = validStudents[row.roll_number].year;

        return {
            "ID": row.id,
            "Name": row.name,
            "Roll Number": row.roll_number,
            "Year": studentYear,
            "Room": row.room_number ? row.room_number.split(' (')[0] : '',
            "Out Time": row.out_time ? new Date(row.out_time).toLocaleString('en-IN') : '',
            "Return Time": row.return_time ? new Date(row.return_time).toLocaleString('en-IN') : '',
            "Destination": row.destination,
            "Purpose": row.purpose,
            "Status": row.status
        };
    });

    formattedData.sort((a, b) => a["Roll Number"].localeCompare(b["Roll Number"]));

    let groupedData = {
        "1st Year": formattedData.filter(d => d.Year === "1st Year"),
        "2nd Year": formattedData.filter(d => d.Year === "2nd Year"),
        "3rd Year": formattedData.filter(d => d.Year === "3rd Year"),
        "4th Year": formattedData.filter(d => d.Year === "4th Year"),
        "Other": formattedData.filter(d => !["1st Year", "2nd Year", "3rd Year", "4th Year"].includes(d.Year))
    };

    let wb = XLSX.utils.book_new();

    for (let year in groupedData) {
        if (groupedData[year].length > 0) {
            let ws = XLSX.utils.json_to_sheet(groupedData[year]);
            XLSX.utils.book_append_sheet(wb, ws, year);
        }
    }

    if(wb.SheetNames.length === 0) {
        let ws = XLSX.utils.json_to_sheet(formattedData);
        XLSX.utils.book_append_sheet(wb, ws, "All Data");
    }

    XLSX.writeFile(wb, "Hostel_Outpass_Yearwise_Report.xlsx");
}

// Connect functions to HTML buttons
window.openTab = openTab;
window.doStudentLogin = doStudentLogin;
window.trackPassStatus = trackPassStatus;
window.submitWithComplianceCheck = submitWithComplianceCheck;
window.doAdminLogin = doAdminLogin;
window.unfreezeStudent = unfreezeStudent;
window.showYearAnalytics = showYearAnalytics;
window.downloadExcel = downloadExcel;
window.filterTable = filterTable;
window.updateStatus = updateStatus;