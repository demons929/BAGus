const memberTable = document.getElementById("memberTable");
const totalMembers = document.getElementById("totalMembers");

async function loadMembers() {
    try {
        // Fetch member data from PHP
        const response = await fetch("../php/admin_members.php");
        const data = await response.json();

        // Check whether PHP successfully retrieved the data
        if (!data.success) {
            console.error(data.message);
            memberTable.innerHTML =
                `<tr><td colspan="3">Unable to load members.</td></tr>`;
            return;
        }

        // Update total member count
        totalMembers.textContent = data.total_members;

        // Clear existing table contents
        memberTable.innerHTML = "";

        // Check whether there are any members
        if (data.members.length === 0) {
            memberTable.innerHTML =
                `<tr><td colspan="3">No members found.</td></tr>`;
            return;
        }

        // Display each member in the table
        data.members.forEach(member => {
            const row = document.createElement("tr");

            const userID = document.createElement("td");
            userID.textContent = member.User_ID;

            const username = document.createElement("td");
            username.textContent = member.Username;

            const email = document.createElement("td");
            email.textContent = member.Email;

            row.appendChild(userID);
            row.appendChild(username);
            row.appendChild(email);

            memberTable.appendChild(row);
        });

    } catch (error) {
        console.error("Error loading members:", error);

        memberTable.innerHTML =
            `<tr><td colspan="3">Error loading members.</td></tr>`;
    }
}

// Load members when the page opens
loadMembers();