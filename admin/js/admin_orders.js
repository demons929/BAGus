const orderTable = document.getElementById("orderTable");
const totalOrders = document.getElementById("totalOrders");

let allOrders = [];
let selectedStatus = "all";


// Retrieve order data from PHP
async function loadOrders() {

    try {

        const response = await fetch("../php/admin_page.php");

        const data = await response.json();

        if (!response.ok) {
            throw new Error("Failed to retrieve orders.");
        }

        // Store all orders
        allOrders = data.orders;

        // Apply initial filter
        applyFilter();

    } catch(error) {

        console.error("Failed to load orders:", error);

    }

}


// Filter orders based on selected status
function applyFilter() {

    let filteredOrders;

    if (selectedStatus === "all") {

        filteredOrders = allOrders;

    } else {

        const statusMap = {
            "processing": "Processing",
            "shipped": "Shipped",
            "delivered": "Completed",
            "cancelled": "Cancelled"
        };

        filteredOrders = allOrders.filter(order =>
            order.Order_Status === statusMap[selectedStatus]
        );

    }

    // Update total orders count
    totalOrders.textContent = filteredOrders.length;

    // Display filtered orders
    displayOrders(filteredOrders);

}


// Generate table rows
function displayOrders(orders) {

    orderTable.innerHTML = "";

    if (orders.length === 0) {

        orderTable.innerHTML = `
            <tr>
                <td colspan="4">No orders found.</td>
            </tr>
        `;

        return;
    }

    orders.forEach(order => {

        const row = document.createElement("tr");

        const displayStatus = order.Order_Status === "Completed"
            ? "Delivered"
            : order.Order_Status;

        const statusClass = order.Order_Status === "Completed"
            ? "delivered"
            : order.Order_Status.toLowerCase();

        row.innerHTML = `
            <td>#${order.Order_ID}</td>

            <td>${Number(order.Total_Amount).toFixed(2)}</td>

            <td>
                <span class="status-text ${statusClass}">
                    ${displayStatus}
                </span>
            </td>

            <td>View</td>
        `;

        orderTable.appendChild(row);

    });

}


// Status filter buttons
const filterButtons = document.querySelectorAll(
    ".button-rows button"
);

filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        // Remove active class from previous button
        filterButtons.forEach(btn =>
            btn.classList.remove("active-button")
        );

        // Highlight selected button
        button.classList.add("active-button");

        // Get selected status
        selectedStatus = button.textContent.trim().toLowerCase();

        // Apply filter
        applyFilter();

    });

});


// Load orders when page opens
loadOrders();